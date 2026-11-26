// Basic assistant: keyword matching over the service catalog. Used when no
// GEMINI_API_KEY is set, and as a fallback when the AI call fails.

import { DOC_TYPE_LABEL, PLACE_LABEL, SERVICES, type Lang, type Service } from "./services";

export type ChatTurn = { role: "user" | "assistant"; text: string };
export type ChatAnswer = { reply: string; services: string[]; mode: "ai" | "basic" };

export function matchServices(text: string, limit = 2): Service[] {
  const msg = ` ${text.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ")} `;
  const scored = SERVICES.map((s) => {
    let score = 0;
    for (const k of s.keywords) if (msg.includes(` ${k} `) || msg.includes(` ${k}`)) score += k.length + (k.includes(" ") ? 6 : 0);
    return { s, score };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
  if (!scored.length) return [];
  const best = scored[0].score;
  return scored.filter((x) => x.score >= best * 0.6).slice(0, limit).map((x) => x.s);
}

export function describe(s: Service, lang: Lang): string {
  const docs = s.requirements.map((r) => r.name[lang]).join(", ");
  const where = s.places.map((p) => PLACE_LABEL[p][lang]).join(lang === "id" ? ", lalu " : ", then ");
  return lang === "id"
    ? `Untuk ${s.output.id}, siapkan ${s.requirements.length} dokumen: ${docs}. Tujuan: ${where}.${s.firstStep ? ` ${s.firstStep.id}` : ""}`
    : `For: ${s.output.en}, prepare ${s.requirements.length} documents: ${docs}. Where to go: ${where}.${s.firstStep ? ` ${s.firstStep.en}` : ""}`;
}

export function basicAnswer(history: ChatTurn[], lang: Lang): ChatAnswer {
  const last = [...history].reverse().find((m) => m.role === "user")?.text ?? "";
  const found = matchServices(last);
  if (found.length === 0) {
    const greet = /^\s*(halo|hai|hi|hello|pagi|siang|sore|malam|assalam)/i.test(last);
    return {
      mode: "basic",
      services: [],
      reply:
        lang === "id"
          ? `${greet ? "Halo! " : ""}Aku belum menangkap keperluanmu. Ceritakan kejadiannya, misalnya "baru menikah", "KTP hilang", "anak baru lahir", atau "mau pindah rumah".`
          : `${greet ? "Hi! " : ""}I couldn't tell what you need yet. Describe what happened, for example "just got married", "lost my KTP", "my baby was born", or "moving house".`,
    };
  }
  const intro =
    found.length > 1
      ? lang === "id"
        ? "Ada dua kemungkinan yang cocok:"
        : "Two services could fit:"
      : "";
  const body = found.map((s) => describe(s, lang)).join("\n\n");
  const outro =
    lang === "id"
      ? "Foto dokumennya di sini supaya dicek dulu sebelum berangkat, atau lihat kantor terdekat."
      : "Photograph your documents here so they are checked before you go, or see the nearest office.";
  return { mode: "basic", services: found.map((s) => s.id), reply: [intro, body, outro].filter(Boolean).join("\n\n") };
}

// Compact catalog for the AI system prompt.
export function catalogForPrompt(): string {
  return SERVICES.map(
    (s) =>
      `- id=${s.id}: ${s.title.en} -> ${s.output.en} / ${s.output.id}. Documents: ${s.requirements
        .map((r) => DOC_TYPE_LABEL[r.type].en)
        .join("; ")}. Offices: ${s.places.join(" then ")}.${s.firstStep ? ` First: ${s.firstStep.en}` : ""}`,
  ).join("\n");
}
