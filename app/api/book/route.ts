import { NextResponse } from "next/server";
import { OFFICE } from "@/lib/services";
import { withLists } from "@/lib/requirements";
import { createBooking, isValidSlot, listRequirements } from "@/lib/store";
import { newCode, secretReady, signTicket, type ItemStatus, type TicketPayload } from "@/lib/ticket";

export async function POST(req: Request) {
  if (!secretReady()) {
    return NextResponse.json({ error: "server_misconfigured" }, { status: 500 });
  }
  const body = (await req.json().catch(() => null)) as
    | { service?: string; slot?: string; items?: Record<string, string> }
    | null;
  const service = body?.service ? withLists(body.service, await listRequirements(OFFICE.id)) : undefined;
  if (!service || !body?.slot || !body.items) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  if (!isValidSlot(body.slot)) {
    return NextResponse.json({ error: "slot_invalid" }, { status: 400 });
  }
  // Every requirement must be present and either confirmed or flagged for the officer.
  const items: [string, ItemStatus][] = [];
  for (const r of service.requirements) {
    const st = body.items[r.id];
    if (st !== "ready" && st !== "manual") {
      return NextResponse.json({ error: "items_incomplete" }, { status: 400 });
    }
    items.push([r.id, st]);
  }

  const code = newCode();
  const saved = await createBooking({ code, service: service.id, office: OFFICE.id, slot: body.slot });
  if (!saved.ok) {
    return NextResponse.json({ error: saved.reason === "full" ? "slot_full" : "booking_failed" }, { status: 409 });
  }
  const payload: TicketPayload = { v: 1, c: code, s: service.id, t: body.slot, o: OFFICE.id, i: items, x: Date.now() };
  return NextResponse.json({ code, token: signTicket(payload), payload });
}
