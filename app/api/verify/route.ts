import { NextResponse } from "next/server";
import { secretReady, verifyTicket } from "@/lib/ticket";

export async function POST(req: Request) {
  if (!secretReady()) {
    return NextResponse.json({ ok: false, reason: "server_misconfigured" }, { status: 500 });
  }
  const body = (await req.json().catch(() => null)) as { token?: string } | null;
  if (!body?.token || body.token.length > 4000) {
    return NextResponse.json({ ok: false, reason: "format" }, { status: 400 });
  }
  return NextResponse.json(verifyTicket(body.token));
}
