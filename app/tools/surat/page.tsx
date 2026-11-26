"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Download, RotateCcw, Share2, ShieldCheck } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { SERVICES, getService } from "@/lib/services";
import {
  DEFAULT_LETTER_FORM,
  buildWhatsappRtMessage,
  renderLetterCanvas,
  type LetterFormData,
  type LetterKind,
} from "@/lib/letter-templates";
import { downloadCanvasAsPdf, downloadCanvasAsJpg } from "@/lib/pdf";
import { TopBar, BottomNav, CARD } from "@/components/ui";

const LETTER_KINDS: { id: LetterKind; idLabel: string; enLabel: string }[] = [
  { id: "pengantar_rtrw", idLabel: "Pengantar RT/RW", enLabel: "RT/RW Cover" },
  { id: "domisili", idLabel: "Domisili", enLabel: "Domicile" },
  { id: "pernyataan_status", idLabel: "Pernyataan", enLabel: "Statement" },
  { id: "surat_kuasa", idLabel: "Surat Kuasa", enLabel: "Proxy Letter" },
];

export default function DraftSuratPage() {
  const { lang } = useLang();
  const isId = lang === "id";
  const [form, setForm] = useState<LetterFormData>(DEFAULT_LETTER_FORM);
  const [copied, setCopied] = useState(false);
  const previewRef = useRef<HTMLCanvasElement>(null);

  // Pre-fill purpose if arrived with ?service=<id>
  useEffect(() => {
    const svcId = new URLSearchParams(window.location.search).get("service");
    if (!svcId) return;
    const svc = getService(svcId);
    if (!svc) return;
    const id = setTimeout(() => {
      setForm((prev) => ({
        ...prev,
        purpose: `Pengurusan ${svc.output.id} (${svc.title.id})`,
      }));
    }, 0);
    return () => clearTimeout(id);
  }, []);

  // Re-render crisp A4 live preview whenever form changes
  useEffect(() => {
    const out = previewRef.current;
    if (!out) return;
    const rendered = renderLetterCanvas(form);
    out.width = rendered.width;
    out.height = rendered.height;
    const ctx = out.getContext("2d");
    if (ctx) ctx.drawImage(rendered, 0, 0);
  }, [form]);

  const setField = <K extends keyof LetterFormData>(key: K, value: LetterFormData[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const onDownloadPdf = () => {
    const canvas = renderLetterCanvas(form);
    downloadCanvasAsPdf([{ canvas }], `berkasberes-${form.kind}.pdf`);
  };

  const onDownloadJpg = () => {
    const canvas = renderLetterCanvas(form);
    downloadCanvasAsJpg(canvas, `berkasberes-${form.kind}.jpg`);
  };

  const waText = buildWhatsappRtMessage(form);

  const onSendWa = () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(waText)}`, "_blank", "noopener,noreferrer");
  };

  const onCopyWa = async () => {
    try {
      await navigator.clipboard.writeText(waText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const inputCls =
    "mt-1 h-11 w-full rounded-xl bg-[#f7f6f4] px-3.5 text-[0.88rem] text-ink outline-none ring-1 ring-ink/[0.08] transition-shadow focus:bg-white focus:ring-2 focus:ring-brand/50";
  const labelCls = "block text-[0.76rem] font-bold text-ink-soft";

  return (
    <div className="flex flex-1 flex-col bg-paper">
      <TopBar back="/berkas" title={isId ? "Draft Surat" : "Draft Letters"} />

      <main className="flex flex-1 flex-col px-4 pb-8 pt-2">
        <div className="px-1 pb-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#edf5f0] px-2.5 py-1 text-[0.72rem] font-bold text-[#1f5c3e] ring-1 ring-[#1f5c3e]/12">
            <ShieldCheck size={13} aria-hidden />
            {isId ? "100% lokal di HP · Tidak disimpan" : "100% on-device · Never stored"}
          </span>
          <p className="mt-2 text-[0.84rem] leading-relaxed text-ink-soft">
            {isId
              ? "Isi data singkat di bawah, lalu ekspor PDF A4 siap cetak atau kirim ke WhatsApp Pak RT/RW."
              : "Fill in quick details below, then export an A4 print PDF or send to your RT/RW."}
          </p>
        </div>

        {/* Template selector pills */}
        <div className="mt-4 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="tablist">
          {LETTER_KINDS.map((k) => {
            const active = form.kind === k.id;
            return (
              <button
                key={k.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setField("kind", k.id)}
                className={`min-h-[38px] shrink-0 rounded-full px-3.5 text-[0.8rem] font-bold transition-colors ${
                  active ? "bg-ink text-white" : "bg-white text-ink-soft ring-1 ring-ink/[0.08] hover:text-ink"
                }`}
              >
                {isId ? k.idLabel : k.enLabel}
              </button>
            );
          })}
        </div>

        {/* Form Card */}
        <section className={`${CARD} mt-3 space-y-3.5 p-4`}>
          <div className="flex items-center justify-between">
            <h2 className="text-[0.96rem] font-bold text-ink">
              {isId ? "Isi data surat" : "Letter details"}
            </h2>
            <button
              type="button"
              onClick={() => setForm(DEFAULT_LETTER_FORM)}
              className="inline-flex items-center gap-1 rounded-full bg-[#f5f4f1] px-2.5 py-1 text-[0.74rem] font-semibold text-ink-soft hover:text-ink"
            >
              <RotateCcw size={12} aria-hidden />
              {isId ? "Bersihkan" : "Reset"}
            </button>
          </div>

          {form.kind === "pernyataan_status" && (
            <div>
              <span className={labelCls}>{isId ? "Jenis pernyataan" : "Statement type"}</span>
              <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: "belum_menikah", label: isId ? "Belum Menikah" : "Unmarried" },
                    { id: "beda_nama", label: isId ? "Beda Nama" : "Name Diff" },
                    { id: "kehilangan", label: isId ? "Kehilangan" : "Lost Doc" },
                  ] as const
                ).map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setField("statementVariant", v.id)}
                    className={`min-h-[36px] rounded-xl px-2 text-[0.76rem] font-bold transition-colors ${
                      form.statementVariant === v.id
                        ? "bg-brand text-white"
                        : "bg-[#f5f4f1] text-ink-soft hover:text-ink"
                    }`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
              {form.statementVariant !== "belum_menikah" && (
                <label className="mt-2.5 block">
                  <span className={labelCls}>
                    {form.statementVariant === "beda_nama"
                      ? isId
                        ? "Detail perbedaan nama/dokumen"
                        : "Name difference details"
                      : isId
                        ? "Dokumen yang hilang/rusak"
                        : "Lost/damaged document"}
                  </span>
                  <input
                    type="text"
                    value={form.statementDetail}
                    onChange={(e) => setField("statementDetail", e.target.value)}
                    placeholder={
                      form.statementVariant === "beda_nama"
                        ? "mis. Budi Santoso di KTP & Budi S. di Ijazah"
                        : "mis. Kartu Keluarga No. 3174..."
                    }
                    className={inputCls}
                  />
                </label>
              )}
            </div>
          )}

          {/* Quick-pick purpose from services */}
          <div>
            <label className="block">
              <span className={labelCls}>{isId ? "Keperluan surat" : "Purpose"}</span>
              <input
                type="text"
                value={form.purpose}
                onChange={(e) => setField("purpose", e.target.value)}
                placeholder="mis. Pembuatan Kartu Keluarga Baru"
                className={inputCls}
              />
            </label>
            <div className="mt-1.5 flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {SERVICES.slice(0, 6).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setField("purpose", `Pengurusan ${s.output.id}`)}
                  className="shrink-0 rounded-full bg-[#f5f4f1] px-2.5 py-1 text-[0.7rem] font-semibold text-ink-soft hover:bg-[#fff1ea] hover:text-brand-deep"
                >
                  {s.output.id}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className={labelCls}>{isId ? "Nama lengkap (sesuai KTP)" : "Full name"}</span>
              <input
                type="text"
                value={form.fullName}
                onChange={(e) => setField("fullName", e.target.value)}
                placeholder="mis. Ahmad Pratama"
                className={inputCls}
              />
            </label>
            <label className="block">
              <span className={labelCls}>NIK (16 digit)</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={16}
                value={form.nik}
                onChange={(e) => setField("nik", e.target.value.replace(/\D/g, ""))}
                placeholder="3174xxxxxxxxxxxx"
                className={`${inputCls} tabular`}
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="block">
              <span className={labelCls}>{isId ? "Tempat, Tgl Lahir" : "Birth place & date"}</span>
              <input
                type="text"
                value={form.birthPlaceDate}
                onChange={(e) => setField("birthPlaceDate", e.target.value)}
                placeholder="Jakarta, 12 Mei 1996"
                className={inputCls}
              />
            </label>
            <label className="block">
              <span className={labelCls}>{isId ? "Jenis kelamin" : "Gender"}</span>
              <select
                value={form.gender}
                onChange={(e) => setField("gender", e.target.value as "Laki-laki" | "Perempuan")}
                className={inputCls}
              >
                <option value="Laki-laki">Laki-laki</option>
                <option value="Perempuan">Perempuan</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="block">
              <span className={labelCls}>{isId ? "Agama" : "Religion"}</span>
              <input
                type="text"
                value={form.religion}
                onChange={(e) => setField("religion", e.target.value)}
                placeholder="Islam"
                className={inputCls}
              />
            </label>
            <label className="block">
              <span className={labelCls}>{isId ? "Pekerjaan" : "Occupation"}</span>
              <input
                type="text"
                value={form.occupation}
                onChange={(e) => setField("occupation", e.target.value)}
                placeholder="Karyawan Swasta"
                className={inputCls}
              />
            </label>
          </div>

          <label className="block">
            <span className={labelCls}>{isId ? "Alamat jalan / nomor rumah" : "Street address"}</span>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setField("address", e.target.value)}
              placeholder="Jl. Melati No. 14"
              className={inputCls}
            />
          </label>

          <div className="grid grid-cols-4 gap-2">
            <label className="block">
              <span className={labelCls}>RT</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={3}
                value={form.rt}
                onChange={(e) => setField("rt", e.target.value)}
                placeholder="001"
                className={`${inputCls} text-center tabular`}
              />
            </label>
            <label className="block">
              <span className={labelCls}>RW</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={3}
                value={form.rw}
                onChange={(e) => setField("rw", e.target.value)}
                placeholder="002"
                className={`${inputCls} text-center tabular`}
              />
            </label>
            <label className="col-span-2 block">
              <span className={labelCls}>{isId ? "Kelurahan / Desa" : "Kelurahan"}</span>
              <input
                type="text"
                value={form.kelurahan}
                onChange={(e) => setField("kelurahan", e.target.value)}
                placeholder="Tebet Timur"
                className={inputCls}
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="block">
              <span className={labelCls}>Kecamatan</span>
              <input
                type="text"
                value={form.kecamatan}
                onChange={(e) => setField("kecamatan", e.target.value)}
                placeholder="Tebet"
                className={inputCls}
              />
            </label>
            <label className="block">
              <span className={labelCls}>{isId ? "Kota / Kabupaten" : "City"}</span>
              <input
                type="text"
                value={form.city}
                onChange={(e) => setField("city", e.target.value)}
                placeholder="Jakarta Selatan"
                className={inputCls}
              />
            </label>
          </div>

          {form.kind === "surat_kuasa" && (
            <div className="space-y-2.5 rounded-2xl bg-[#f7f6f4] p-3.5 ring-1 ring-ink/[0.06]">
              <p className="text-[0.8rem] font-extrabold text-ink">
                {isId ? "Data penerima kuasa (yang mewakili)" : "Proxy recipient details"}
              </p>
              <label className="block">
                <span className={labelCls}>{isId ? "Nama penerima kuasa" : "Proxy full name"}</span>
                <input
                  type="text"
                  value={form.proxyName}
                  onChange={(e) => setField("proxyName", e.target.value)}
                  placeholder="mis. Siti Rahmawati"
                  className="mt-1 h-10 w-full rounded-xl bg-white px-3 text-[0.86rem] text-ink outline-none ring-1 ring-ink/[0.08]"
                />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className={labelCls}>{isId ? "NIK penerima" : "Proxy NIK"}</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={16}
                    value={form.proxyNik}
                    onChange={(e) => setField("proxyNik", e.target.value.replace(/\D/g, ""))}
                    placeholder="3174..."
                    className="mt-1 h-10 w-full rounded-xl bg-white px-3 text-[0.86rem] text-ink outline-none ring-1 ring-ink/[0.08] tabular"
                  />
                </label>
                <label className="block">
                  <span className={labelCls}>{isId ? "Hubungan" : "Relation"}</span>
                  <input
                    type="text"
                    value={form.proxyRelation}
                    onChange={(e) => setField("proxyRelation", e.target.value)}
                    placeholder="Istri / Anak / Kakak"
                    className="mt-1 h-10 w-full rounded-xl bg-white px-3 text-[0.86rem] text-ink outline-none ring-1 ring-ink/[0.08]"
                  />
                </label>
              </div>
            </div>
          )}
        </section>

        {/* Live A4 Preview */}
        <section className={`${CARD} mt-4 p-4`}>
          <div className="flex items-center justify-between">
            <h2 className="text-[0.94rem] font-bold text-ink">
              {isId ? "Pratinjau surat (A4)" : "Live A4 preview"}
            </h2>
            <span className="rounded-full bg-[#f5f4f1] px-2.5 py-0.5 text-[0.72rem] font-semibold text-ink-soft">
              A4 · Siap Cetak
            </span>
          </div>
          <div className="mt-3 overflow-hidden rounded-xl border border-line bg-white shadow-sm">
            <canvas ref={previewRef} className="block h-auto w-full" />
          </div>

          {/* Refined editorial export & share dock */}
          <div className="mt-4 space-y-2.5 border-t border-line pt-4">
            <button
              type="button"
              onClick={onDownloadPdf}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-[14px] bg-ink px-4 text-[0.9rem] font-bold text-white shadow-[0_8px_18px_-10px_rgba(28,31,38,0.55)] transition-all hover:bg-[#2a2f3a] active:scale-[0.99]"
            >
              <Download size={17} className="text-[#ffd5bf]" aria-hidden />
              {isId ? "Unduh PDF A4 Siap Cetak" : "Download Print-Ready A4 PDF"}
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onDownloadJpg}
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-[13px] bg-[#eef2f7] px-3 text-[0.82rem] font-bold text-[#2c4366] ring-1 ring-[#2c4366]/14 transition-colors hover:bg-[#e3eaf3]"
              >
                <Download size={15} aria-hidden />
                {isId ? "Simpan JPG" : "Save JPG"}
              </button>
              <button
                type="button"
                onClick={onSendWa}
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-[13px] bg-[#edf5f0] px-3 text-[0.82rem] font-bold text-[#1f5c3e] ring-1 ring-[#1f5c3e]/16 transition-colors hover:bg-[#e1efe6]"
              >
                <Share2 size={15} aria-hidden />
                {isId ? "Chat WA Pak RT" : "WhatsApp RT"}
              </button>
            </div>

            <button
              type="button"
              onClick={onCopyWa}
              className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-[12px] bg-transparent px-3 text-[0.79rem] font-semibold text-ink-soft ring-1 ring-ink/[0.08] transition-colors hover:bg-[#f7f6f4] hover:text-ink"
            >
              {copied ? <Check size={14} className="text-[#1f5c3e]" aria-hidden /> : <Copy size={14} aria-hidden />}
              {copied
                ? isId
                  ? "Teks pengantar WA tersalin!"
                  : "WhatsApp message copied!"
                : isId
                  ? "Salin teks pesan sopan ke Pak RT/RW"
                  : "Copy polite WhatsApp message to RT/RW"}
            </button>
          </div>
        </section>
      </main>

      <BottomNav />
    </div>
  );
}
