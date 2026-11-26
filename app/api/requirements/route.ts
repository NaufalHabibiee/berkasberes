import { NextResponse, connection } from "next/server";
import { listRequirements } from "@/lib/store";
import { OFFICE } from "@/lib/services";

export async function GET() {
  await connection();
  const lists = await listRequirements(OFFICE.id);
  return NextResponse.json({ source: Object.keys(lists).length ? "database" : "sample", lists });
}
