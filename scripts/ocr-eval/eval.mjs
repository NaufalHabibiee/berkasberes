// Runs the on-device reader (Tesseract, Indonesian fast model) over the synthetic
// photos and scores lib/docread.ts. Synthetic documents only: this measures the
// method, not performance on real counter files.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createWorker, PSM } from "tesseract.js";
import { interpret, verdictFor } from "../../lib/docread.ts";
import { SERVICES } from "../../lib/services.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "..", "..");
const { today, items } = JSON.parse(readFileSync(path.join(here, "out", "truth.json"), "utf8"));
const psm = process.argv[2] === "6" ? PSM.SINGLE_BLOCK : PSM.AUTO;

const reqByType = {};
for (const s of SERVICES) for (const r of s.requirements) reqByType[r.type] ??= r;

const worker = await createWorker("ind", 1, { langPath: path.join(root, "public", "ocr"), gzip: false, cachePath: path.join(here, ".cache") });
await worker.setParameters({ tessedit_pageseg_mode: psm });

const rows = [];
for (const it of items) {
  const t0 = Date.now();
  const { data } = await worker.recognize(path.join(here, "out", it.file));
  const ms = Date.now() - t0;
  const read = interpret(data.text, today);
  rows.push({ ...it, ms, read, text: data.text });
  process.stdout.write(`${it.file.padEnd(58)} ${String(read.detected).padEnd(26)} issued=${read.issued} ${ms}ms\n`);
}
await worker.terminate();

const pct = (n, d) => (d ? `${((100 * n) / d).toFixed(0)}% (${n}/${d})` : "n/a");
const out = [];
const p = (s) => { out.push(s); console.log(s); };
const byCond = (c) => rows.filter((r) => c === "all" || r.cond === c);

p(`\n=== RESULTS (psm ${process.argv[2] === "6" ? 6 : 3}, today=${today}) ===`);
for (const c of ["clean", "phone", "hard", "all"]) {
  const rs = byCond(c);
  const typeOk = rs.filter((r) => r.read.detected === r.type).length;
  // right requirement, right document: should not come back "mismatch"
  const verdicts = rs.map((r) => ({ r, v: verdictFor(reqByType[r.type], r.read, today) }));
  const ready = verdicts.filter(({ r, v }) => v.verdict === "ready" || (r.old && v.verdict === "expired")).length;
  const manual = verdicts.filter(({ v }) => v.verdict === "manual").length;
  p(`${c.padEnd(6)} type accuracy ${pct(typeOk, rs.length)} | correct outcome on own requirement ${pct(ready, rs.length)} | sent to manual ${pct(manual, rs.length)} | mean ${Math.round(rs.reduce((a, r) => a + r.ms, 0) / rs.length)} ms`);
}

// RT letters: issue date and outdated/fresh call.
const rtRows = rows.filter((r) => r.type === "surat_pengantar_rt_rw" && r.issued);
for (const c of ["clean", "phone", "hard", "all"]) {
  const rs = rtRows.filter((r) => c === "all" || r.cond === c);
  const dateOk = rs.filter((r) => r.read.issued === r.issued).length;
  const callOk = rs.filter((r) => {
    const v = verdictFor(reqByType.surat_pengantar_rt_rw, r.read, today).verdict;
    return r.old ? v === "expired" : v === "ready";
  }).length;
  const wrongPass = rs.filter((r) => r.old && verdictFor(reqByType.surat_pengantar_rt_rw, r.read, today).verdict === "ready").length;
  p(`RT letter ${c.padEnd(6)} issue date read ${pct(dateOk, rs.length)} | fresh/outdated call ${pct(callOk, rs.length)} | outdated letter passed as ready ${wrongPass}`);
}

// False pass: every photo offered for every other requirement.
let pairs = 0, falsePass = 0;
for (const r of rows) {
  for (const [type, req] of Object.entries(reqByType)) {
    if (type === r.type || type === "pas_foto") continue;
    pairs++;
    if (verdictFor(req, r.read, today).verdict === "ready") falsePass++;
  }
}
p(`False pass (wrong document accepted as ready): ${pct(falsePass, pairs)} over all wrong pairings`);

writeFileSync(path.join(here, "results.json"), JSON.stringify(rows.map(({ text, ...r }) => ({ ...r, textHead: text.slice(0, 160) })), null, 2));
writeFileSync(path.join(here, "results.txt"), out.join("\n"));
