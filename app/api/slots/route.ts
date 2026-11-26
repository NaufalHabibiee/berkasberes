import { NextResponse, connection } from "next/server";
import { listDays } from "@/lib/store";
import { OFFICE } from "@/lib/services";

export async function GET() {
  await connection();
  try {
    return NextResponse.json({ days: await listDays(OFFICE.id) });
  } catch {
    return NextResponse.json({ error: "slots_unavailable" }, { status: 503 });
  }
}
