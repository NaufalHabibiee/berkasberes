"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ArrowUp, ArrowUpRight, MapPin, FileCheck2, Sparkles } from "lucide-react";
import { getService } from "@/lib/services";
import { useLang } from "@/lib/i18n";
import { TopBar, BottomNav, HERO, CARD, ServiceIcon } from "@/components/ui";

function AssistantAvatar() {
  return (
    <Image
      src="/mascot/mas-beres-avatar.png"
      alt=""
      width={36}
      height={36}
      unoptimized
      className="size-9 shrink-0 rounded-full ring-1 ring-ink/[0.08] shadow-sm"
    />
  );
}

type Msg = { role: "user" | "assistant"; text: string; services?: string[]; mode?: "ai" | "basic" };

export default function ChatPage() {
  const { t, pick, lang } = useLang();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, busy]);

  async function send(text: string) {
    const clean = text.trim();
    if (!clean || busy) return;
    const next: Msg[] = [...messages, { role: "user", text: clean }];
    setMessages(next);
    setInput("");
    setBusy(true);
    setError(false);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ lang, messages: next.map(({ role, text }) => ({ role, text })) }),
      });
      if (!res.ok) throw new Error("chat");
      const data = (await res.json()) as { reply: string; services: string[]; mode: "ai" | "basic" };
      setMessages((m) => [...m, { role: "assistant", text: data.reply, services: data.services, mode: data.mode }]);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  const basic = messages.some((m) => m.mode === "basic");

  return (
    <div className="flex h-dvh flex-col bg-paper">
      <div className={`${HERO} shrink-0 rounded-b-[26px] pb-4`}>
        <TopBar back="/" onDark />
        <div className="flex items-center gap-3 px-5 pt-1">
          <div className="relative shrink-0">
            <Image
              src="/mascot/mas-beres-avatar.png"
              alt=""
              width={42}
              height={42}
              unoptimized
              className="size-[42px] rounded-full ring-2 ring-white/25"
            />
            <span className="absolute bottom-0 right-0 size-2.5 rounded-full bg-[#4ade80] ring-2 ring-[#1c0d07]" aria-hidden />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-[1.18rem] font-extrabold leading-tight tracking-[-0.015em] text-white">{t("chatTitle")}</h1>
            <p className="text-[0.78rem] font-medium text-[#ffd5bf]">{t("chatSub")}</p>
          </div>
        </div>
      </div>

      <main className="flex flex-1 flex-col overflow-y-auto px-4 pb-3 pt-4">
        {messages.length === 0 ? (
          <section className={`${CARD} overflow-hidden`}>
            <div className="flex items-end gap-3.5 bg-[#f6f2eb] px-4 pt-4">
              <div className="relative h-[108px] w-[114px] shrink-0 overflow-hidden">
                <Image
                  src="/mascot/mas-beres-chat.png"
                  alt=""
                  fill
                  priority
                  unoptimized
                  className="object-contain object-bottom"
                />
              </div>
              <div className="min-w-0 flex-1 pb-4">
                <p className="text-[0.74rem] font-bold uppercase tracking-wider text-brand-deep">Mas Beres</p>
                <p className="mt-0.5 text-[1rem] font-bold leading-snug text-ink">{t("chatSub")}</p>
              </div>
            </div>
            <p className="px-4 py-3.5 text-[0.92rem] leading-relaxed text-ink-soft">{t("chatHello")}</p>
          </section>
        ) : (
          <div className="flex gap-2.5">
            <AssistantAvatar />
            <div className="min-w-0 max-w-[85%]">
              <p className="mb-1 ml-1 text-[0.75rem] font-bold text-ink-soft">Mas Beres · {t("chatSub")}</p>
              <p className={`${CARD} rounded-tl-md px-4 py-3 text-[0.94rem] leading-relaxed text-ink`}>{t("chatHello")}</p>
            </div>
          </div>
        )}

        {messages.length === 0 && (
          <div className="mt-3.5 flex flex-col gap-2">
            {(["chatS1", "chatS2", "chatS3", "chatS4"] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => send(t(k))}
                className="group inline-flex min-h-[44px] w-fit max-w-full items-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-left text-[0.86rem] font-semibold text-ink shadow-[0_2px_10px_-4px_rgba(24,18,12,0.07)] ring-1 ring-ink/[0.06] transition-all hover:ring-brand/35 active:scale-[0.98]"
              >
                <Sparkles size={14} className="shrink-0 text-brand-deep" aria-hidden />
                <span>{t(k)}</span>
                <ArrowUpRight size={14} className="shrink-0 text-ink-soft transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden />
              </button>
            ))}
          </div>
        )}

        <ol className="mt-4 space-y-4" aria-live="polite">
          {messages.map((m, i) =>
            m.role === "user" ? (
              <li key={i} className="flex justify-end">
                <p className="max-w-[80%] whitespace-pre-line rounded-[20px] rounded-tr-md bg-ink px-4 py-3 text-[0.94rem] leading-relaxed text-white shadow-[0_6px_16px_-8px_rgba(28,31,38,0.45)]">
                  {m.text}
                </p>
              </li>
            ) : (
              <li key={i} className="flex gap-2.5">
                <AssistantAvatar />
                <div className="min-w-0 max-w-[88%] space-y-2.5">
                  <p className={`${CARD} whitespace-pre-line rounded-tl-md px-4 py-3 text-[0.94rem] leading-relaxed text-ink`}>{m.text}</p>
                  {m.services?.map((id) => {
                    const s = getService(id);
                    if (!s) return null;
                    return (
                      <div key={id} className={`${CARD} overflow-hidden`}>
                        <div className="flex items-center gap-3 px-4 pb-3 pt-3.5">
                          <ServiceIcon id={s.id} size={42} />
                          <span className="min-w-0">
                            <span className="block text-[0.96rem] font-bold leading-tight text-ink">{pick(s.output)}</span>
                            <span className="block text-[0.78rem] text-ink-soft">
                              {pick(s.title)} · {t("docsCount", { n: s.requirements.length })}
                            </span>
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 border-t border-line p-2.5">
                          <Link href={`/check/${s.id}`} className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-brand text-[0.84rem] font-bold text-white hover:bg-brand-deep">
                            <FileCheck2 size={15} aria-hidden /> {t("chatStart")}
                          </Link>
                          <Link href={`/nearby?service=${s.id}`} className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#f5f4f1] text-[0.84rem] font-semibold text-ink hover:bg-line">
                            <MapPin size={15} className="text-brand-deep" aria-hidden /> {t("chatNearby")}
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </li>
            ),
          )}
          {busy && (
            <li className="flex gap-2.5">
              <AssistantAvatar />
              <p className={`${CARD} flex items-center gap-1 rounded-tl-md px-4 py-3.5`} aria-label={t("chatTyping")}>
                {[0, 1, 2].map((d) => (
                  <span key={d} className="size-2 animate-bounce rounded-full bg-ink-soft/60" style={{ animationDelay: `${d * 120}ms` }} />
                ))}
              </p>
            </li>
          )}
        </ol>
        {error && (
          <p className="mt-3 rounded-xl bg-warn-soft px-4 py-2.5 text-[0.86rem] font-medium text-warn" role="alert">
            {t("chatError")}
          </p>
        )}
        {basic && <p className="mt-4 text-center text-[0.76rem] text-ink-soft">{t("chatBasic")}</p>}
        <div ref={endRef} />
      </main>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="shrink-0 bg-paper px-4 pb-3 pt-2"
      >
        <div className="flex items-center gap-2 rounded-full bg-white p-1.5 pl-4 shadow-[0_3px_14px_-6px_rgba(24,18,12,0.1)] ring-1 ring-ink/[0.08] transition-shadow focus-within:ring-2 focus-within:ring-brand/45">
          <label htmlFor="chat-input" className="sr-only">
            {t("chatPlaceholder")}
          </label>
          <input
            id="chat-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t("chatPlaceholder")}
            maxLength={600}
            autoComplete="off"
            className="h-10 min-w-0 flex-1 bg-transparent text-[0.94rem] outline-none placeholder:text-ink-soft"
          />
          <button
            type="submit"
            disabled={!input.trim() || busy}
            aria-label={t("chatSend")}
            className="grid size-10 shrink-0 place-items-center rounded-full bg-brand text-white transition-colors hover:bg-brand-deep disabled:bg-[#ebe9e4] disabled:text-ink-soft"
          >
            <ArrowUp size={18} aria-hidden />
          </button>
        </div>
      </form>
      <BottomNav staticLayout />
    </div>
  );
}
