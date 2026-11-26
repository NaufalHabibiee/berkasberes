// Writes supabase/seed.sql from the sample lists in lib/services.ts.
// confirmed_at stays empty until kelurahan staff confirm a list.
import { writeFileSync } from "node:fs";
import { OFFICE, SERVICES } from "../lib/services.ts";

const q = (s) => `'${s.replaceAll("'", "''")}'`;
const rows = SERVICES.map((s) => `(${q(OFFICE.id)}, ${q(s.id)}, ${q(JSON.stringify(s.requirements))}::jsonb)`);
writeFileSync(
  new URL("../supabase/seed.sql", import.meta.url),
  `-- Sample requirement lists (Perpres 96/2018 basis). Not yet confirmed by an office.\n` +
    `insert into public.requirement_lists (office_id, service_id, requirements) values\n${rows.join(",\n")}\n` +
    `on conflict (office_id, service_id) do nothing;\n`,
);
console.log(`seed.sql: ${rows.length} lists`);
