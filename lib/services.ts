// Sample requirement lists. Requirements differ between offices, so each
// kelurahan confirms its own list before a pilot (see README).
// Basis: Peraturan Presiden No. 96 Tahun 2018 on Population Registration
// and Civil Registration.

export type Lang = "en" | "id";
export type Text = Record<Lang, string>;

export type DocType =
  | "surat_pengantar_rt_rw"
  | "buku_nikah"
  | "kartu_keluarga"
  | "ktp_el"
  | "surat_keterangan_lahir"
  | "akta_kelahiran"
  | "surat_keterangan_kematian"
  | "surat_pindah"
  | "surat_kehilangan_polisi"
  | "ijazah"
  | "pas_foto";

export const DOC_TYPE_LABEL: Record<DocType, Text> = {
  surat_pengantar_rt_rw: { en: "RT/RW cover letter", id: "Surat pengantar RT/RW" },
  buku_nikah: { en: "Marriage book or certificate", id: "Buku nikah / akta perkawinan" },
  kartu_keluarga: { en: "Family Card (KK)", id: "Kartu Keluarga (KK)" },
  ktp_el: { en: "Electronic ID card (KTP-el)", id: "KTP elektronik" },
  surat_keterangan_lahir: { en: "Birth letter from hospital or midwife", id: "Surat keterangan lahir" },
  akta_kelahiran: { en: "Birth certificate", id: "Akta kelahiran" },
  surat_keterangan_kematian: { en: "Death letter from hospital or kelurahan", id: "Surat keterangan kematian" },
  surat_pindah: { en: "Transfer letter (SKPWNI)", id: "Surat pindah (SKPWNI)" },
  surat_kehilangan_polisi: { en: "Police loss report", id: "Surat keterangan kehilangan" },
  ijazah: { en: "Diploma or supporting document", id: "Ijazah / dokumen pendukung" },
  pas_foto: { en: "Passport photo", id: "Pas foto" },
};

export type PlaceKind = "kelurahan" | "kecamatan" | "dukcapil" | "police" | "kua";

export const PLACE_LABEL: Record<PlaceKind, Text> = {
  kelurahan: { en: "Kelurahan / village office", id: "Kantor kelurahan / desa" },
  kecamatan: { en: "Kecamatan office", id: "Kantor kecamatan" },
  dukcapil: { en: "Dukcapil / public service mall", id: "Dukcapil / Mal Pelayanan Publik" },
  police: { en: "Police station", id: "Kantor polisi" },
  kua: { en: "Religious affairs office (KUA)", id: "Kantor Urusan Agama (KUA)" },
};

export type Category = "family" | "identity" | "moving" | "letters";

export const CATEGORY_LABEL: Record<Category, Text> = {
  family: { en: "Family", id: "Keluarga" },
  identity: { en: "ID cards", id: "Identitas" },
  moving: { en: "Moving", id: "Pindah" },
  letters: { en: "Letters", id: "Surat keterangan" },
};

export type Requirement = {
  id: string;
  type: DocType;
  name: Text;
  hint: Text;
  needsStamp: boolean;
  hasExpiry: boolean;
  /** A letter older than this many days is treated as outdated (e.g. an RT letter, ~6 months). */
  maxAgeDays?: number;
};

export type Service = {
  id: string;
  category: Category;
  title: Text;
  output: Text;
  minutes: number;
  places: PlaceKind[]; // in visiting order
  firstStep?: Text;
  keywords: string[]; // lowercase, ID + EN, used by the basic assistant
  requirements: Requirement[];
};

const rtrw = (id = "pengantar"): Requirement => ({
  id,
  type: "surat_pengantar_rt_rw",
  name: { en: "RT/RW cover letter", id: "Surat pengantar RT/RW" },
  hint: {
    en: "Signed and stamped by your RT and RW. Check the date is still valid.",
    id: "Ditandatangani dan distempel RT dan RW. Pastikan tanggalnya masih berlaku.",
  },
  needsStamp: true,
  hasExpiry: true,
  maxAgeDays: 180,
});

const ktp = (id: string, who: Text): Requirement => ({
  id,
  type: "ktp_el",
  name: { en: `KTP-el, ${who.en}`, id: `KTP-el ${who.id}` },
  hint: { en: "Front side, all four corners visible.", id: "Sisi depan, keempat sudut terlihat." },
  needsStamp: false,
  hasExpiry: false,
});

const kk = (id: string, who: Text): Requirement => ({
  id,
  type: "kartu_keluarga",
  name: who.en ? { en: `Family Card, ${who.en}`, id: `Kartu Keluarga ${who.id}` } : { en: "Family Card", id: "Kartu Keluarga" },
  hint: { en: "The whole sheet, including the barcode at the top.", id: "Satu lembar penuh, termasuk barcode di atas." },
  needsStamp: false,
  hasExpiry: false,
});

const nikah = (id: string, who: Text): Requirement => ({
  id,
  type: "buku_nikah",
  name: { en: `Marriage book, ${who.en}`, id: `Buku nikah ${who.id}` },
  hint: { en: "The page with both names and the registration number.", id: "Halaman berisi kedua nama dan nomor akta." },
  needsStamp: true,
  hasExpiry: false,
});

const polisi = (what: Text): Requirement => ({
  id: "lapor-polisi",
  type: "surat_kehilangan_polisi",
  name: { en: "Police loss report", id: "Surat keterangan kehilangan" },
  hint: { en: `From the police, stating the lost ${what.en}. Signed and stamped.`, id: `Dari kepolisian, menyebut ${what.id} yang hilang. Bertanda tangan dan berstempel.` },
  needsStamp: true,
  hasExpiry: false,
});

const LOST_FIRST: Text = {
  en: "Report the loss at the nearest police station first.",
  id: "Laporkan kehilangan ke kantor polisi terdekat lebih dulu.",
};

export const SERVICES: Service[] = [
  {
    id: "kk-menikah",
    category: "family",
    title: { en: "Just married", id: "Baru menikah" },
    output: { en: "New Family Card", id: "Kartu Keluarga baru" },
    minutes: 6,
    places: ["kelurahan", "dukcapil"],
    keywords: ["menikah", "nikah", "kawin", "married", "marriage", "wedding", "pasangan", "suami", "istri", "kk baru", "pisah kk"],
    requirements: [
      rtrw(),
      nikah("buku-nikah", { en: "both spouses", id: "suami istri" }),
      kk("kk-suami", { en: "husband's old card", id: "lama suami" }),
      kk("kk-istri", { en: "wife's old card", id: "lama istri" }),
      ktp("ktp-suami", { en: "husband", id: "suami" }),
      ktp("ktp-istri", { en: "wife", id: "istri" }),
    ],
  },
  {
    id: "akta-lahir",
    category: "family",
    title: { en: "New baby", id: "Bayi baru lahir" },
    output: { en: "Birth certificate", id: "Akta kelahiran" },
    minutes: 5,
    places: ["kelurahan", "dukcapil"],
    keywords: ["bayi", "lahir", "kelahiran", "anak", "akta lahir", "akte", "baby", "birth", "newborn"],
    requirements: [
      {
        id: "surat-lahir",
        type: "surat_keterangan_lahir",
        name: { en: "Birth letter", id: "Surat keterangan lahir" },
        hint: { en: "From the hospital, clinic, or midwife, with their stamp.", id: "Dari rumah sakit, klinik, atau bidan, lengkap dengan stempel." },
        needsStamp: true,
        hasExpiry: false,
      },
      kk("kk-ortu", { en: "parents", id: "orang tua" }),
      ktp("ktp-ayah", { en: "father", id: "ayah" }),
      ktp("ktp-ibu", { en: "mother", id: "ibu" }),
      nikah("buku-nikah-ortu", { en: "parents", id: "orang tua" }),
    ],
  },
  {
    id: "kia",
    category: "family",
    title: { en: "Child ID card", id: "Kartu Identitas Anak" },
    output: { en: "KIA for under 17", id: "KIA untuk anak di bawah 17" },
    minutes: 4,
    places: ["kelurahan", "dukcapil"],
    keywords: ["kia", "kartu anak", "identitas anak", "child id", "kartu identitas anak"],
    requirements: [
      {
        id: "akta-anak",
        type: "akta_kelahiran",
        name: { en: "Child's birth certificate", id: "Akta kelahiran anak" },
        hint: { en: "The full page with the registration number.", id: "Satu halaman penuh dengan nomor akta." },
        needsStamp: false,
        hasExpiry: false,
      },
      kk("kk", { en: "parents", id: "orang tua" }),
      ktp("ktp-ortu", { en: "parent", id: "orang tua" }),
      {
        id: "foto-anak",
        type: "pas_foto",
        name: { en: "Child's photo (age 5 and up)", id: "Pas foto anak (usia 5 tahun ke atas)" },
        hint: { en: "Plain background, face clearly visible.", id: "Latar polos, wajah terlihat jelas." },
        needsStamp: false,
        hasExpiry: false,
      },
    ],
  },
  {
    id: "akta-kematian",
    category: "family",
    title: { en: "Death in the family", id: "Anggota keluarga meninggal" },
    output: { en: "Death certificate", id: "Akta kematian" },
    minutes: 4,
    places: ["kelurahan", "dukcapil"],
    keywords: ["meninggal", "wafat", "kematian", "akta kematian", "death", "passed away", "almarhum"],
    requirements: [
      {
        id: "surat-kematian",
        type: "surat_keterangan_kematian",
        name: { en: "Death letter", id: "Surat keterangan kematian" },
        hint: { en: "From the hospital or the kelurahan, signed and stamped.", id: "Dari rumah sakit atau kelurahan, bertanda tangan dan berstempel." },
        needsStamp: true,
        hasExpiry: false,
      },
      kk("kk", { en: "", id: "" }),
      ktp("ktp-almarhum", { en: "the deceased", id: "almarhum" }),
      ktp("ktp-pelapor", { en: "person reporting", id: "pelapor" }),
    ],
  },
  {
    id: "kk-ubah",
    category: "family",
    title: { en: "Update family data", id: "Ubah data keluarga" },
    output: { en: "Corrected Family Card", id: "Kartu Keluarga perubahan" },
    minutes: 3,
    places: ["kelurahan", "dukcapil"],
    keywords: ["ubah", "ganti", "salah", "perubahan", "update", "pekerjaan", "pendidikan", "data kk", "correct"],
    requirements: [
      rtrw(),
      kk("kk", { en: "current card", id: "saat ini" }),
      {
        id: "dok-pendukung",
        type: "ijazah",
        name: { en: "Supporting document", id: "Dokumen pendukung" },
        hint: { en: "For example a diploma for education, or a work letter for occupation.", id: "Misalnya ijazah untuk pendidikan, atau surat kerja untuk pekerjaan." },
        needsStamp: true,
        hasExpiry: false,
      },
    ],
  },
  {
    id: "ktp-baru",
    category: "identity",
    title: { en: "Turning 17", id: "Baru 17 tahun" },
    output: { en: "First KTP-el", id: "KTP-el pertama" },
    minutes: 2,
    places: ["kecamatan", "dukcapil"],
    keywords: ["17", "ktp baru", "bikin ktp", "rekam ktp", "perekaman", "first id", "ktp pertama"],
    requirements: [kk("kk", { en: "", id: "" }), rtrw()],
  },
  {
    id: "ktp-hilang",
    category: "identity",
    title: { en: "Lost or damaged KTP", id: "KTP hilang atau rusak" },
    output: { en: "Replacement KTP-el", id: "KTP-el pengganti" },
    minutes: 3,
    places: ["police", "kecamatan", "dukcapil"],
    firstStep: LOST_FIRST,
    keywords: ["ktp hilang", "ktp rusak", "kehilangan ktp", "lost id", "damaged id", "ktp patah", "ktp"],
    requirements: [polisi({ en: "KTP", id: "KTP" }), kk("kk", { en: "", id: "" })],
  },
  {
    id: "kk-hilang",
    category: "identity",
    title: { en: "Lost Family Card", id: "Kartu Keluarga hilang" },
    output: { en: "Replacement card", id: "Kartu Keluarga pengganti" },
    minutes: 3,
    places: ["police", "kelurahan", "dukcapil"],
    firstStep: LOST_FIRST,
    keywords: ["kk hilang", "kehilangan kk", "kartu keluarga hilang", "lost family card", "kk rusak"],
    requirements: [polisi({ en: "Family Card", id: "Kartu Keluarga" }), rtrw(), ktp("ktp", { en: "head of family", id: "kepala keluarga" })],
  },
  {
    id: "pindah",
    category: "moving",
    title: { en: "Moving out", id: "Pindah keluar" },
    output: { en: "Transfer letter", id: "Surat pindah" },
    minutes: 3,
    places: ["kelurahan", "dukcapil"],
    keywords: ["pindah", "pindahan", "keluar", "moving", "move out", "surat pindah", "skpwni", "domisili baru"],
    requirements: [rtrw(), kk("kk", { en: "current card", id: "saat ini" }), ktp("ktp", { en: "applicant", id: "pemohon" })],
  },
  {
    id: "pindah-datang",
    category: "moving",
    title: { en: "Just moved in", id: "Baru pindah datang" },
    output: { en: "New address on your KK", id: "Alamat baru di KK" },
    minutes: 3,
    places: ["kelurahan", "dukcapil"],
    keywords: ["pindah datang", "baru pindah", "pendatang", "moved in", "new address", "alamat baru"],
    requirements: [
      {
        id: "skpwni",
        type: "surat_pindah",
        name: { en: "Transfer letter from your old area", id: "Surat pindah dari daerah asal" },
        hint: { en: "The SKPWNI issued by your previous Dukcapil.", id: "SKPWNI dari Dukcapil daerah asal." },
        needsStamp: true,
        hasExpiry: true,
      },
      ktp("ktp", { en: "applicant", id: "pemohon" }),
    ],
  },
  {
    id: "domisili",
    category: "letters",
    title: { en: "Proof of address", id: "Keterangan domisili" },
    output: { en: "Domicile letter", id: "Surat keterangan domisili" },
    minutes: 2,
    places: ["kelurahan"],
    keywords: ["domisili", "keterangan tinggal", "alamat", "proof of address", "domicile", "kos", "ngekos"],
    requirements: [rtrw(), ktp("ktp", { en: "applicant", id: "pemohon" }), kk("kk", { en: "applicant", id: "pemohon" })],
  },
  {
    id: "sktm",
    category: "letters",
    title: { en: "Low-income letter", id: "Keterangan tidak mampu" },
    output: { en: "SKTM for school or health aid", id: "SKTM untuk bantuan sekolah atau kesehatan" },
    minutes: 2,
    places: ["kelurahan"],
    keywords: ["sktm", "tidak mampu", "miskin", "bantuan", "beasiswa", "keringanan", "low income", "aid", "scholarship"],
    requirements: [rtrw(), kk("kk", { en: "", id: "" }), ktp("ktp", { en: "applicant", id: "pemohon" })],
  },
];

export function getService(id: string): Service | undefined {
  return SERVICES.find((s) => s.id === id);
}

export const OFFICE = {
  id: "kel-demo",
  name: { en: "Kelurahan office (pilot)", id: "Kantor kelurahan (pilot)" } as Text,
};
