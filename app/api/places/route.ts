import { NextResponse } from "next/server";
import type { PlaceKind } from "@/lib/services";

// Finds real offices near a point using OpenStreetMap data through the Photon
// geocoder (photon.komoot.io). The client sends a location rounded to
// 3 decimals (~100 m). We forward only that rounded point, cache results for
// 10 minutes in memory, and store nothing else.

const PHOTON = "https://photon.komoot.io/api/";
const ALL_KINDS: PlaceKind[] = ["kelurahan", "kecamatan", "dukcapil", "police", "kua"];
const cache = new Map<string, { at: number; data: unknown }>();
const CACHE_MS = 10 * 60_000;

// Search terms per office kind, and the farthest result worth showing.
const QUERIES: Record<PlaceKind, { q: string; tag?: string }[]> = {
  kelurahan: [{ q: "kantor kelurahan" }, { q: "kantor desa" }],
  kecamatan: [{ q: "kantor kecamatan" }],
  dukcapil: [{ q: "dinas kependudukan pencatatan sipil" }, { q: "mal pelayanan publik" }],
  police: [{ q: "polsek", tag: "amenity:police" }, { q: "polres", tag: "amenity:police" }],
  kua: [{ q: "kantor urusan agama" }],
};
const MAX_KM: Record<PlaceKind, number> = { kelurahan: 12, kecamatan: 15, dukcapil: 40, police: 15, kua: 15 };

export type Place = {
  id: string;
  name: string;
  kind: PlaceKind;
  lat: number;
  lon: number;
  distance: number; // metres
  address?: string;
};

type Feature = {
  geometry: { coordinates: [number, number] };
  properties: {
    osm_type?: string;
    osm_id?: number;
    osm_key?: string;
    osm_value?: string;
    name?: string;
    street?: string;
    housenumber?: string;
    district?: string;
    city?: string;
    county?: string;
  };
};

function haversine(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

// Photon returns any feature with a matching name (bus stops, parking...).
// Keep buildings, offices and town halls; police must be tagged as police.
function acceptable(kind: PlaceKind, p: Feature["properties"]) {
  const key = p.osm_key ?? "";
  const value = p.osm_value ?? "";
  if (kind === "police") return key === "amenity" && value === "police";
  if (key === "office" || key === "building") return true;
  if (key === "amenity" && ["townhall", "public_building", "community_centre"].includes(value)) return true;
  return false;
}

async function photon(q: string, lat: number, lon: number, tag?: string): Promise<Feature[]> {
  const params = new URLSearchParams({ q, lat: String(lat), lon: String(lon), limit: "12", zoom: "12", location_bias_scale: "0.1" });
  if (tag) params.set("osm_tag", tag);
  const res = await fetch(`${PHOTON}?${params}`, {
    headers: { "user-agent": "BerkasBeres/0.1 (student prototype)" },
    signal: AbortSignal.timeout(12_000),
  });
  if (!res.ok) throw new Error(`photon ${res.status}`);
  return ((await res.json()) as { features: Feature[] }).features ?? [];
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const lat = Number(url.searchParams.get("lat"));
  const lon = Number(url.searchParams.get("lon"));
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    return NextResponse.json({ error: "bad_location" }, { status: 400 });
  }
  const kinds = (url.searchParams.get("kinds") ?? "")
    .split(",")
    .filter((k): k is PlaceKind => (ALL_KINDS as string[]).includes(k));
  const wanted = kinds.length ? kinds : ALL_KINDS;
  const rlat = Math.round(lat * 1000) / 1000;
  const rlon = Math.round(lon * 1000) / 1000;
  const key = `${rlat},${rlon},${wanted.join("|")}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return NextResponse.json(hit.data);

  const jobs = wanted.flatMap((kind) => QUERIES[kind].map((qq) => ({ kind, ...qq })));
  const results = await Promise.allSettled(jobs.map((j) => photon(j.q, rlat, rlon, j.tag)));
  if (results.every((r) => r.status === "rejected")) {
    return NextResponse.json({ error: "places_unavailable" }, { status: 502 });
  }

  const seen = new Set<string>();
  const places: Place[] = [];
  results.forEach((r, i) => {
    if (r.status !== "fulfilled") return;
    const kind = jobs[i].kind;
    for (const f of r.value) {
      const p = f.properties;
      if (!p.name || !acceptable(kind, p)) continue;
      const [plon, plat] = f.geometry.coordinates;
      const distance = Math.round(haversine(rlat, rlon, plat, plon));
      if (distance > MAX_KM[kind] * 1000) continue;
      const dedupe = `${kind}:${p.name.toLowerCase()}:${plat.toFixed(3)},${plon.toFixed(3)}`;
      if (seen.has(dedupe)) continue;
      seen.add(dedupe);
      const address = [p.street && `${p.street}${p.housenumber ? ` ${p.housenumber}` : ""}`, p.district, p.city ?? p.county]
        .filter(Boolean)
        .join(", ");
      places.push({ id: `${p.osm_type ?? "x"}${p.osm_id ?? places.length}`, name: p.name, kind, lat: plat, lon: plon, distance, address: address || undefined });
    }
  });
  places.sort((a, b) => a.distance - b.distance);

  // Keep the closest few of each kind so one kind cannot crowd out the rest.
  const perKind = new Map<PlaceKind, number>();
  const trimmed = places.filter((p) => {
    const n = perKind.get(p.kind) ?? 0;
    perKind.set(p.kind, n + 1);
    return n < 5;
  });
  const data = { places: trimmed, radiusKm: Math.max(...wanted.map((k) => MAX_KM[k])) };
  cache.set(key, { at: Date.now(), data });
  return NextResponse.json(data);
}
