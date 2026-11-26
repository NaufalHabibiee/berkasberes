// Builds synthetic Indonesian document photos for the OCR accuracy test.
// Every name, number and address below is invented. No real document is used.
// Output: scripts/ocr-eval/out/*.jpg plus truth.json.
import { writeFileSync, mkdirSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(here, "out");
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

const MONTHS = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
const today = process.argv[2] || new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const addDays = (iso, n) => { const d = new Date(iso + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const longDate = (iso) => { const [y, m, d] = iso.split("-").map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; };
const numDate = (iso) => { const [y, m, d] = iso.split("-"); return `${d}-${m}-${y}`; };

const css = `
body{margin:0;background:#2b2b2b;}
.stage{width:1240px;height:1754px;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 30% 20%,#5a5148,#2b2622);}
.wrap{transform:rotate(var(--rot));filter:blur(var(--blur)) brightness(var(--br)) contrast(var(--ct));}
.paper{width:1000px;min-height:1300px;background:#fbfaf6;padding:70px 80px;box-sizing:border-box;font-family:"Times New Roman",serif;color:#1a1a1a;box-shadow:0 20px 60px rgba(0,0,0,.5);position:relative;}
h1{text-align:center;font-size:44px;margin:0 0 8px;letter-spacing:2px}
h2{text-align:center;font-size:28px;margin:0 0 4px}
p,td{font-size:30px;line-height:1.45;margin:10px 0}
table{width:100%;border-collapse:collapse}td{border:1px solid #444;padding:6px 10px;font-size:26px}
.sig{display:flex;justify-content:space-between;margin-top:90px;font-size:28px}
.stamp{position:absolute;right:140px;bottom:200px;width:190px;height:190px;border:6px solid #3b4fa8;border-radius:50%;opacity:.55;color:#3b4fa8;font:bold 22px sans-serif;display:flex;align-items:center;justify-content:center;text-align:center;transform:rotate(-14deg)}
`;
const wrap = (inner, c) => `<!doctype html><meta charset="utf-8"><style>${css}</style>
<div class="stage" style="--rot:${c.rot}deg;--blur:${c.blur}px;--br:${c.br};--ct:${c.ct}"><div class="wrap"><div class="paper">${inner}</div></div></div>`;

const rt = (iso, fmt) => `
<h2>RUKUN TETANGGA 05 / RUKUN WARGA 03</h2><h2>KELURAHAN CONTOH SARI, KECAMATAN CONTOH BARU</h2><hr>
<h1>SURAT PENGANTAR</h1><p style="text-align:center">Nomor: 012/RT05-RW03/${iso.slice(5, 7)}/${iso.slice(0, 4)}</p>
<p>Yang bertanda tangan di bawah ini Ketua RT 05 RW 03 menerangkan bahwa:</p>
<p>Nama : Budi Contoh<br>NIK : 3273000000000001<br>Alamat : Jl. Melati No. 12, Bandung</p>
<p>adalah benar warga kami dan surat ini dibuat untuk keperluan pengurusan Kartu Keluarga baru.</p>
<p>Demikian surat pengantar ini dibuat untuk dipergunakan sebagaimana mestinya.</p>
<div class="sig"><div>Mengetahui,<br>Ketua RW 03<br><br><br>Sari Wulan</div><div>Bandung, ${fmt === "long" ? longDate(iso) : numDate(iso)}<br>Ketua RT 05<br><br><br>Andi Pratama</div></div><div class="stamp">RT 05<br>RW 03</div>`;

const docs = {
  kartu_keluarga: `<h1>KARTU KELUARGA</h1><p style="text-align:center">No. 3273000000000002</p>
<p>Nama Kepala Keluarga : Budi Contoh<br>Alamat : Jl. Melati No. 12 RT 005 RW 003</p>
<table><tr><td>No</td><td>Nama Lengkap</td><td>NIK</td><td>Jenis Kelamin</td><td>Status Hubungan Dalam Keluarga</td></tr>
<tr><td>1</td><td>Budi Contoh</td><td>3273000000000001</td><td>Laki-laki</td><td>Kepala Keluarga</td></tr>
<tr><td>2</td><td>Siti Contoh</td><td>3273000000000003</td><td>Perempuan</td><td>Istri</td></tr></table>`,
  ktp_el: `<h2>PROVINSI JAWA BARAT</h2><h2>KOTA BANDUNG</h2><p>NIK : 3273000000000001<br>Nama : BUDI CONTOH<br>Tempat/Tgl Lahir : BANDUNG, 01-01-1995<br>Jenis Kelamin : LAKI-LAKI Gol. Darah : O<br>Alamat : JL. MELATI NO 12<br>Agama : ISLAM<br>Status Perkawinan : BELUM KAWIN<br>Pekerjaan : PELAJAR/MAHASISWA<br>Kewarganegaraan : WNI<br>Berlaku Hingga : SEUMUR HIDUP</p>`,
  buku_nikah: `<h1>KUTIPAN AKTA NIKAH</h1><h2>KANTOR URUSAN AGAMA KECAMATAN CONTOH BARU</h2><p style="text-align:center">Nomor: 0123/001/III/2026</p>
<p>Suami : Budi Contoh<br>Istri : Siti Contoh<br>Telah dicatat pernikahannya pada hari Sabtu, 14 Maret 2026</p><p>Perkawinan ini telah dilangsungkan menurut hukum Islam.</p>`,
  akta_kelahiran: `<h1>KUTIPAN AKTA KELAHIRAN</h1><h2>DINAS KEPENDUDUKAN DAN PENCATATAN SIPIL</h2><p style="text-align:center">Register Nomor: 3273-LU-12032026-0001</p>
<p>Nama Anak : Ayu Contoh<br>Lahir di Bandung pada tanggal 10 Maret 2026<br>Nama Ibu : Siti Contoh<br>Nama Ayah : Budi Contoh</p>`,
  surat_keterangan_lahir: `<h1>SURAT KETERANGAN LAHIR</h1><h2>BIDAN PRAKTIK MANDIRI CONTOH</h2>
<p>Yang bertanda tangan di bawah ini, bidan, menerangkan bahwa telah lahir seorang bayi perempuan pada tanggal 10 Maret 2026 pukul 09.30 WIB dari ibu Siti Contoh.</p>`,
  surat_keterangan_kematian: `<h1>SURAT KETERANGAN KEMATIAN</h1><h2>KELURAHAN CONTOH SARI</h2>
<p>Menerangkan bahwa Tuan Joko Contoh telah meninggal dunia pada tanggal 02 Februari 2026 di Bandung.</p>`,
  surat_pindah: `<h1>SURAT KETERANGAN PINDAH</h1><h2>(SKPWNI)</h2><p>Daerah Asal : Kota Bandung<br>Daerah Tujuan : Kota Surabaya<br>Alasan Pindah : Pekerjaan<br>Nomor KK : 3273000000000002</p>`,
  surat_kehilangan_polisi: `<h1>KEPOLISIAN NEGARA REPUBLIK INDONESIA</h1><h2>SURAT TANDA TERIMA LAPORAN KEHILANGAN</h2>
<p>Telah melapor seseorang atas nama Budi Contoh bahwa telah kehilangan 1 (satu) lembar KTP elektronik pada hari Senin tanggal 06 April 2026.</p>`,
};

// Sizes follow what the app feeds the reader: phone photos are shrunk or enlarged
// to a ~1500-2000 px long side before reading. "hard" is a poor photo (far,
// dark, tilted, heavily compressed) that the app then enlarges.
const conds = {
  clean: { rot: 0, blur: 0, br: 1, ct: 1, jpeg: 90, size: 1800 },
  phone: { rot: 2, blur: 0.9, br: 0.92, ct: 1, jpeg: 60, size: 1600 },
  hard: { rot: -4, blur: 1.6, br: 0.78, ct: 0.9, jpeg: 45, size: 900, up: 1500 },
};

const truth = [];
async function render(name, html, c) {
  const f = path.join(out, `${name}.html`);
  writeFileSync(f, html);
  const png = path.join(out, `${name}.png`);
  execFileSync(CHROME, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1.5", "--window-size=1240,1754", `--screenshot=${png}`, `file://${f}`], { stdio: "ignore" });
  const jpg = path.join(out, `${name}.jpg`);
  execFileSync("sips", ["-s", "format", "jpeg", "-s", "formatOptions", String(c.jpeg), "-Z", String(c.size), png, "--out", jpg], { stdio: "ignore" });
  if (c.up) execFileSync("sips", ["-Z", String(c.up), jpg], { stdio: "ignore" });
  rmSync(f); rmSync(png);
}

const jobs = [];
for (const [type, inner] of Object.entries(docs)) for (const [cn, c] of Object.entries(conds)) jobs.push({ name: `${type}__${cn}`, type, html: wrap(inner, c), c, cn });
// RT letters: fresh and outdated, written both ways.
for (const [label, offset] of [["fresh", -30], ["old", -240]]) {
  for (const fmt of ["long", "num"]) {
    const iso = addDays(today, offset);
    for (const [cn, c] of Object.entries(conds)) {
      jobs.push({ name: `surat_pengantar_rt_rw__${label}_${fmt}__${cn}`, type: "surat_pengantar_rt_rw", issued: iso, old: label === "old", html: wrap(rt(iso, fmt), c), c, cn });
    }
  }
}
for (const j of jobs) {
  await render(j.name, j.html, j.c);
  truth.push({ file: `${j.name}.jpg`, type: j.type, cond: j.cn, issued: j.issued ?? null, old: j.old ?? false });
}
writeFileSync(path.join(out, "truth.json"), JSON.stringify({ today, items: truth }, null, 2));
console.log(`generated ${truth.length} images, today=${today}`);
