// Server only: imports node:crypto and reads TICKET_SECRET.
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

// Statuses a resident's item can carry onto the ticket.
// ready  = passed on-device checks and the AI reader confirmed it
// manual = passed on-device checks; AI reader unsure or unavailable,
//          shown to the officer as "not checked automatically"
export type ItemStatus = "ready" | "manual";

export type TicketPayload = {
  v: 1;
  c: string; // random booking code
  s: string; // service id
  t: string; // slot start, ISO
  o: string; // office id
  i: [string, ItemStatus][]; // requirement id + status
  x: number; // issued at, ms
};

const DEV_SECRET = "berkasberes-dev-secret-change-me";

function secret() {
  const s = process.env.TICKET_SECRET;
  if (!s && process.env.NODE_ENV === "production") {
    throw new Error("TICKET_SECRET is not set");
  }
  return s || DEV_SECRET;
}

export const usingDevSecret = () => !process.env.TICKET_SECRET;

// False in production when TICKET_SECRET is missing: refuse to issue or check tickets.
export const secretReady = () => Boolean(process.env.TICKET_SECRET) || process.env.NODE_ENV !== "production";

const b64u = (buf: Buffer) => buf.toString("base64url");

export function newCode(): string {
  // 8 chars from an alphabet without look-alikes (no 0/O, 1/I/L).
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(8);
  let out = "";
  for (const b of bytes) out += alphabet[b % alphabet.length];
  return `${out.slice(0, 4)}-${out.slice(4)}`;
}

export function signTicket(payload: TicketPayload): string {
  const body = b64u(Buffer.from(JSON.stringify(payload)));
  const sig = b64u(createHmac("sha256", secret()).update(body).digest());
  return `${body}.${sig}`;
}

export function verifyTicket(token: string): { ok: true; payload: TicketPayload } | { ok: false; reason: string } {
  const [body, sig] = token.trim().split(".");
  if (!body || !sig) return { ok: false, reason: "format" };
  const expected = createHmac("sha256", secret()).update(body).digest();
  let given: Buffer;
  try {
    given = Buffer.from(sig, "base64url");
  } catch {
    return { ok: false, reason: "format" };
  }
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return { ok: false, reason: "signature" };
  }
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as TicketPayload;
    if (payload.v !== 1) return { ok: false, reason: "version" };
    return { ok: true, payload };
  } catch {
    return { ok: false, reason: "format" };
  }
}
