"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect } from "react";
import { MapContainer, Marker, TileLayer, Tooltip, useMap } from "react-leaflet";
import type { PlaceKind } from "@/lib/services";

export type MapPlace = { id: string; name: string; kind: PlaceKind; lat: number; lon: number };

const userIcon = L.divIcon({
  className: "",
  html: '<span class="bb-user-dot"></span>',
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});

function pin(active: boolean) {
  return L.divIcon({
    className: "",
    html: `<span class="bb-pin${active ? " bb-pin-active" : ""}"><span></span></span>`,
    iconSize: [30, 38],
    iconAnchor: [15, 36],
  });
}

function Fit({ points }: { points: [number, number][] }) {
  const map = useMap();
  useEffect(() => {
    if (points.length === 1) map.setView(points[0], 15);
    else if (points.length > 1) map.fitBounds(L.latLngBounds(points), { padding: [36, 36], maxZoom: 16 });
  }, [map, points]);
  return null;
}

function FlyTo({ target }: { target: [number, number] | null }) {
  const map = useMap();
  useEffect(() => {
    if (target) map.flyTo(target, Math.max(map.getZoom(), 15), { duration: 0.6 });
  }, [map, target]);
  return null;
}

export default function NearbyMap({
  user,
  places,
  activeId,
  onSelect,
}: {
  user: [number, number];
  places: MapPlace[];
  activeId: string | null;
  onSelect: (id: string) => void;
}) {
  const points: [number, number][] = [user, ...places.slice(0, 8).map((p) => [p.lat, p.lon] as [number, number])];
  const active = places.find((p) => p.id === activeId);
  return (
    <MapContainer center={user} zoom={14} scrollWheelZoom={false} className="h-full w-full" attributionControl>
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        maxZoom={19}
      />
      <Fit points={points} />
      <FlyTo target={active ? [active.lat, active.lon] : null} />
      <Marker position={user} icon={userIcon} />
      {places.map((p) => (
        <Marker key={p.id} position={[p.lat, p.lon]} icon={pin(p.id === activeId)} eventHandlers={{ click: () => onSelect(p.id) }}>
          <Tooltip direction="top" offset={[0, -30]}>
            {p.name}
          </Tooltip>
        </Marker>
      ))}
    </MapContainer>
  );
}
