import { NextResponse } from "next/server";
import { basicAnswer, catalogForPrompt, type ChatAnswer, type ChatTurn } from "@/lib/assistant";
import { SERVICES, type Lang } from "@/lib/services";

// Chat assistant. With GEMINI_API_KEY it asks Gemini for a short answer plus
// up to two service ids from our catalog (ids are validated). Without a key,
// or if the call fails, it falls back to keyword matching. Nothing is stored.

const RATE_LIMIT = 40; // per IP per 10 minutes
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 600_000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > RATE_LIMIT;
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { messages?: ChatTurn[]; lang?: string } | null;
  const lang: Lang = body?.lang === "en" ? "en" : "id";
  const history = (body?.messages ?? [])
    .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.text === "string")
    .slice(-8)
    .map((m) => ({ role: m.role, text: m.text.slice(0, 600) }));
  if (!history.length || history[history.length - 1].role !== "user") {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }

  const key = process.env.GEMINI_API_KEY;
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!key || limited(ip)) return NextResponse.json(basicAnswer(history, lang));

  const ids = SERVICES.map((s) => s.id);
  const system = [
    "You are BerkasBeres, a helper for Indonesian residents preparing civil-registration paperwork at a kelurahan.",
    `Answer in ${lang === "id" ? "Indonesian (casual, polite)" : "English"}, in at most 90 words, plain text, no markdown.`,
    "Pick the matching services ONLY from this catalog and name the documents to prepare and where to go. If none fits or the request is unclear, ask one short clarifying question and return no service ids.",
    "Never invent requirements, fees, or office hours. Say the kelurahan confirms the final list. Do not ask for names, NIK, or addresses.",
    "End by suggesting the resident photographs their documents in the app for a check before going.",
    "Catalog:",
    catalogForPrompt(),
  ].join("\n");

  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: history.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.text }] })),
        generationConfig: {
          temperature: 0.3,
          responseMimeType: "application/json",
          responseSchema: {
            type: "OBJECT",
            properties: {
              reply: { type: "STRING" },
              service_ids: { type: "ARRAY", items: { type: "STRING", enum: ids } },
            },
            required: ["reply", "service_ids"],
          },
        },
      }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) return NextResponse.json(basicAnswer(history, lang));
    const data = await res.json();
    const out = JSON.parse(data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}") as { reply?: string; service_ids?: string[] };
    if (!out.reply) return NextResponse.json(basicAnswer(history, lang));
    const answer: ChatAnswer = {
      mode: "ai",
      reply: out.reply.slice(0, 1200),
      services: (out.service_ids ?? []).filter((id) => ids.includes(id)).slice(0, 2),
    };
    return NextResponse.json(answer);
  } catch {
    return NextResponse.json(basicAnswer(history, lang));
  }
}
