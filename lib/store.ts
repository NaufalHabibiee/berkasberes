// Server only. Slots and bookings.
// With SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY set, bookings go to Supabase
// (see supabase/schema.sql). Without them the app runs in demo mode with an
// in-memory store that resets when the server restarts.
// A booking holds only a random code, a service, an office and a time.
// No name, no NIK, no photo.

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { parseRequirements, type RequirementLists } from "./requirements";

export const SLOT_CAPACITY = 4;
const SLOT_TIMES = ["08:00", "08:30", "09:00", "09:30", "10:00", "10:30", "11:00", "13:00", "13:30", "14:00"];
const DAYS_AHEAD = 5;

export type Slot = { start: string; booked: number; capacity: number };
export type Day = { date: string; slots: Slot[] };

let client: SupabaseClient | null | undefined;
function supabase(): SupabaseClient | null {
  if (client !== undefined) return client;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  client = url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;
  return client;
}

export const storeMode = () => (supabase() ? "supabase" : "demo");

// In-memory fallback (demo mode).
const memory = globalThis as unknown as { __bbBookings?: Map<string, { code: string; service: string; office: string; slot: string }> };
memory.__bbBookings ??= new Map();
const mem = memory.__bbBookings;

// Working days in WIB (UTC+7), starting tomorrow.
function upcomingDays(now = new Date()): string[] {
  const wib = new Date(now.getTime() + 7 * 3600_000);
  const days: string[] = [];
  const d = new Date(Date.UTC(wib.getUTCFullYear(), wib.getUTCMonth(), wib.getUTCDate()));
  while (days.length < DAYS_AHEAD) {
    d.setUTCDate(d.getUTCDate() + 1);
    const dow = d.getUTCDay();
    if (dow !== 0 && dow !== 6) days.push(d.toISOString().slice(0, 10));
  }
  return days;
}

const slotIso = (date: string, time: string) => `${date}T${time}:00+07:00`;

async function countsFor(office: string, starts: string[]): Promise<Map<string, number>> {
  const counts = new Map<string, number>();
  const sb = supabase();
  if (sb) {
    const { data, error } = await sb
      .from("bookings")
      .select("slot_start")
      .eq("office_id", office)
      .gte("slot_start", starts[0])
      .lte("slot_start", starts[starts.length - 1]);
    if (error) throw new Error(error.message);
    for (const row of data ?? []) {
      const key = new Date(row.slot_start as string).toISOString();
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  } else {
    for (const b of mem.values()) {
      if (b.office !== office) continue;
      const key = new Date(b.slot).toISOString();
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  return counts;
}

export async function listDays(office: string): Promise<Day[]> {
  const days = upcomingDays();
  const starts = days.flatMap((d) => SLOT_TIMES.map((t) => slotIso(d, t)));
  const counts = await countsFor(office, starts);
  return days.map((date) => ({
    date,
    slots: SLOT_TIMES.map((t) => {
      const start = slotIso(date, t);
      return { start, booked: counts.get(new Date(start).toISOString()) ?? 0, capacity: SLOT_CAPACITY };
    }),
  }));
}

export function isValidSlot(start: string): boolean {
  const days = upcomingDays();
  return days.some((d) => SLOT_TIMES.some((t) => slotIso(d, t) === start));
}

export async function createBooking(b: { code: string; service: string; office: string; slot: string }) {
  const counts = await countsFor(b.office, [b.slot]);
  if ((counts.get(new Date(b.slot).toISOString()) ?? 0) >= SLOT_CAPACITY) {
    return { ok: false as const, reason: "full" };
  }
  const sb = supabase();
  if (sb) {
    const { error } = await sb.from("bookings").insert({
      code: b.code,
      service_id: b.service,
      office_id: b.office,
      slot_start: b.slot,
    });
    if (error) return { ok: false as const, reason: error.message.includes("slot_full") ? "full" : "db" };
  } else {
    mem.set(b.code, b);
  }
  return { ok: true as const };
}

// Lists confirmed or entered for this office. Empty in demo mode or when the
// database cannot be reached: the app then uses the sample lists in the code.
export async function listRequirements(office: string): Promise<RequirementLists> {
  const sb = supabase();
  if (!sb) return {};
  const { data, error } = await sb.from("requirement_lists").select("service_id, requirements").eq("office_id", office);
  if (error) {
    console.error("requirement_lists:", error.message);
    return {};
  }
  const lists: RequirementLists = {};
  for (const row of data ?? []) {
    const parsed = parseRequirements(row.requirements);
    if (parsed) lists[row.service_id as string] = parsed;
  }
  return lists;
}
