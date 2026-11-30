# BerkasBeres

Document readiness check and visit booking for kelurahan services.
Team Lembah Gurame, STACK 2026 (GDGoC ITB), Case 2: Stronger Communities and Everyday Services.

A resident opens the app from an office QR poster or a WhatsApp link (no install, no login), picks a situation, photographs each required document, and gets an instant check. When every item passes, they book an arrival slot and receive a signed QR ticket. At the counter, the officer scans the ticket, checks the originals, and makes the final decision.

## Features

| Feature | Where | Status |
|---|---|---|
| PWA, no install, no login, EN/ID language toggle | `app/layout.tsx`, `app/manifest.ts`, `public/sw.js` | Working |
| 12 services in 4 categories (family, ID cards, moving, letters), search and category filter, stacked-folder list | `app/page.tsx`, `lib/services.ts` | Working. **Sample lists**, must be confirmed by kelurahan staff |
| Nearest office: browser location (rounded to ~100 m), real offices from OpenStreetMap via Photon, map (Leaflet + OpenStreetMap tiles), office order per errand (e.g. police first for a lost card), Google Maps directions | `app/nearby/page.tsx`, `app/api/places/route.ts`, `components/NearbyMap.tsx` | Working, tested around Bandung. OSM coverage varies by area; falls back to a Google Maps search link |
| Chat assistant: describe your situation, get matching services with buttons to check documents or find the nearest office | `app/chat/page.tsx`, `app/api/chat/route.ts`, `lib/assistant.ts` | Basic mode (keyword matching) working. Gemini mode code complete, **not tested against the live API yet**. The UI labels basic mode |
| Live camera: document frame guide, real-time sharpness / light / cut-off hints, auto-capture after ~1 s of steady good frames, torch toggle, gallery fallback; falls back to the phone's own camera app when live camera is unavailable (needs HTTPS or localhost) | `components/CameraCapture.tsx`, `lib/quality.ts` | Working. Tested only with injected synthetic video streams in desktop Chrome. **Thresholds are not tuned on real phone cameras yet** (needs an HTTPS deploy and a real-device test) |
| Display settings: text size (normal / large / extra large) and **Easy mode** (one document per screen, bigger buttons, shorter home) | `components/Settings.tsx`, `lib/prefs.tsx`, `components/CheckFlow.tsx` | Working. Stored on the phone only |
| Home: time-based greeting, quick actions (ask / nearby / ticket), resume card for unfinished documents, search + categories | `app/page.tsx` | Working |
| On-device blur check (Laplacian variance on HTML5 canvas) | `lib/quality.ts` | Working, tested with synthetic photos |
| On-device cut-off edge check and lighting check | `lib/quality.ts` | Working (heuristic), tested with synthetic photos |
| On-device document reader: document type, issue date and "valid until" read with Tesseract (Indonesian model, served from `/ocr`), a letter older than its limit (RT letter: 6 months) is flagged | `lib/ocr.ts`, `lib/docread.ts`, `components/CheckFlow.tsx` | Working. Photos never leave the phone. Accuracy on **synthetic** documents in `scripts/ocr-eval/RESULTS.md`; **not yet tested on real phone photos**. Stamps are not read (officer checks) |
| "Not checked automatically" label when the reader cannot recognise the page or read a required date | `lib/docread.ts`, `components/CheckFlow.tsx` | Working |
| Slot booking, capacity 4 per slot | `app/api/slots`, `app/api/book`, `lib/store.ts` | Working in demo mode (in-memory). Supabase when configured, capacity enforced by a database trigger; in-memory demo mode otherwise |
| Signed QR ticket (HMAC-SHA256), random code, no name or NIK | `lib/ticket.ts`, `app/ticket/page.tsx` | Working. Tampered tickets are rejected |
| Officer scan page: camera QR scan (jsQR) or paste link, signature check, items to check by hand, accept/return | `app/staff/page.tsx` | Signature check and result screen working. Live camera scanning **not tested on a phone yet** |
| Printable office QR poster | `app/poster/page.tsx` | Working |

## Privacy

- Photos stay in React memory (object URLs). Nothing is written to localStorage, IndexedDB, or a server. Reloading the page clears them.
- Document photos are read on the phone (Tesseract in WebAssembly). Nothing is uploaded: there is no upload route, and the reader files are served from our own origin, so no third party sees a photo. Only the chat assistant can optionally send your typed text to Gemini when `GEMINI_API_KEY` is set (it is off by default).
- A booking row holds a random code, service, office, and slot time. No name, no NIK, no photo.
- Location for the nearest-office search is rounded to 3 decimals (~100 m) in the browser, sent to our server and on to Photon, and never stored.
- Saved on the phone only: the ticket (code + signed token), checklist statuses with the dates read from letters, route and packing ticks, and display settings. No photos, names or ID numbers.
- Use synthetic documents for testing and demos, never real KK or KTP.

## Run locally

```bash
npm install
cp .env.example .env.local   # all values optional for local dev
npm run dev                  # http://localhost:3000
```

Pages: `/` (resident), `/check/<service>`, `/book/<service>`, `/ticket`, `/staff` (officer), `/poster` (print).

Production (`npm run build && npm start`, or Vercel) **requires `TICKET_SECRET`**. Without it, booking and verification return `server_misconfigured` on purpose.

Camera access on a phone needs HTTPS (deploy to Vercel, or use a tunnel). `localhost` works on the same computer.

### Environment

| Variable | Purpose |
|---|---|
| `TICKET_SECRET` | HMAC key for QR tickets. Required in production |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Optional, chat assistant only (text). Not used for document photos |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Bookings and requirement lists in Supabase. Run `supabase/schema.sql`, then `supabase/seed.sql`. Server-only key, never expose it to the browser |

## Stack

Next.js 16 (App Router), React 19, Tailwind CSS 4, Supabase, Gemini API, Leaflet / react-leaflet, Photon geocoder (OpenStreetMap data), `qrcode`, `jsqr`, `lucide-react`. Deploy target: Vercel.

## Known limitations

- Requirement lists are samples based on Perpres 96/2018. Each pilot office must confirm its list (the abstract's plan).
- Cut-off detection is a heuristic: a busy background or a very dark document can confuse it.
- Demo mode bookings reset when the server restarts and are not shared between serverless instances. Use Supabase for anything beyond a demo.
- The officer's accept/return decision is not stored (by design for now). No officer login yet.
- Slot times and capacity are fixed in `lib/store.ts`.

## Third-party resources and AI assistance

- Libraries listed in `package.json`, Plus Jakarta Sans (Google Fonts, OFL), Lucide icons (ISC).
- Map data © OpenStreetMap contributors (ODbL), searched through Photon by Komoot (fair use); map tiles from tile.openstreetmap.org (OSM tile usage policy: fine for a prototype; switch to a hosted tile provider with a key before real traffic).
- Tesseract.js (Apache-2.0) and the `tessdata_fast` Indonesian model (Apache-2.0) read documents on the phone. Gemini API (Google) is optional and only used for chat text.
- **AI illustration:** the mascot artwork (Mas Beres) was generated with Gemini (Google).
- **AI coding assistance:** this prototype was scaffolded and written with Claude Code (Anthropic) as a coding assistant, directed and reviewed by the team. The team is responsible for understanding, testing, and correcting the code (STACK 2026 handbook, Technology and AI Usage, rule 4).
