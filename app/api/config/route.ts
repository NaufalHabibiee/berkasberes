import { NextResponse, connection } from "next/server";
import { storeMode } from "@/lib/store";
import { usingDevSecret } from "@/lib/ticket";

// Tells the UI which parts are live, so demo mode is always labelled.
export async function GET() {
  await connection();
  return NextResponse.json({
    ai: Boolean(process.env.GEMINI_API_KEY),
    store: storeMode(),
    devSecret: usingDevSecret(),
  });
}
