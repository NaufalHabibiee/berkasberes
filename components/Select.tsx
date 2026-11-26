"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Check, ChevronDown } from "lucide-react";

export type SelectOption = { value: string; label: string; hint?: string };

// Custom listbox so the menu matches the app instead of the OS popup.
export function Select({
  id,
  value,
  options,
  onChange,
}: {
  id?: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const listId = useId();
  const selectedIndex = Math.max(0, options.findIndex((o) => o.value === value));
  const selected = options[selectedIndex];

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    list.current?.querySelector<HTMLElement>(`[data-i="${cursor}"]`)?.scrollIntoView({ block: "nearest" });
  }, [open, cursor]);

  function show() {
    setCursor(selectedIndex);
    setOpen(true);
  }

  function choose(i: number) {
    onChange(options[i].value);
    setOpen(false);
  }

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    if (e.key === "Escape") {
      if (open) {
        e.preventDefault();
        setOpen(false);
      }
      return;
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) return show();
      const d = e.key === "ArrowDown" ? 1 : -1;
      setCursor((c) => Math.min(options.length - 1, Math.max(0, c + d)));
    } else if (e.key === "Home" && open) {
      e.preventDefault();
      setCursor(0);
    } else if (e.key === "End" && open) {
      e.preventDefault();
      setCursor(options.length - 1);
    } else if ((e.key === "Enter" || e.key === " ") && open) {
      e.preventDefault();
      choose(cursor);
    }
  }

  return (
    <div ref={root} className="relative">
      <button
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? `${listId}-${cursor}` : undefined}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
        className="flex h-12 w-full items-center justify-between gap-3 rounded-2xl bg-white px-4 text-left text-[0.95rem] font-semibold text-ink shadow-sm"
      >
        <span className="min-w-0 truncate">{selected?.label}</span>
        <ChevronDown size={18} aria-hidden className={`shrink-0 text-ink-soft transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <ul
          ref={list}
          id={listId}
          role="listbox"
          className="fade-in absolute inset-x-0 top-full z-[1100] mt-2 max-h-[min(58vh,340px)] overflow-y-auto overscroll-contain rounded-2xl bg-white p-1.5 text-ink shadow-[0_28px_64px_-18px_rgba(16,24,40,0.5)] ring-1 ring-black/5"
        >
          {options.map((o, i) => {
            const isSelected = o.value === value;
            return (
              <li
                key={o.value || "__any"}
                id={`${listId}-${i}`}
                data-i={i}
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setCursor(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(i)}
                className={`flex min-h-[48px] cursor-pointer items-center gap-3 rounded-xl px-3 py-2 transition-colors ${
                  i === cursor ? "bg-paper" : ""
                }`}
              >
                <span className="min-w-0 flex-1">
                  <span className={`block truncate text-[0.93rem] ${isSelected ? "font-bold" : "font-semibold"}`}>{o.label}</span>
                  {o.hint && <span className="block truncate text-[0.8rem] text-ink-soft">{o.hint}</span>}
                </span>
                {isSelected && <Check size={17} aria-hidden className="shrink-0 text-ink" />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
