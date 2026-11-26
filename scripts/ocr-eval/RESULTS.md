# On-device reader: accuracy test (synthetic documents)

What was tested: `lib/docread.ts` on text read by Tesseract (Indonesian "fast" model,
WebAssembly), the same engine the app runs on the phone. 36 synthetic photos
of 8 document types, each at three quality levels (clean, phone, poor), plus RT
cover letters dated both fresh (30 days) and outdated (240 days), written as
"28 Maret 2026" and "28-03-2026". Every name and number is invented.

Reproduce: `node scripts/ocr-eval/gen.mjs && node scripts/ocr-eval/eval.mjs`
(needs Chrome and macOS `sips` for image generation).

| Measure | clean | phone | poor | all |
|---|---|---|---|---|
| Document type recognised | 100% | 100% | 83% | 94% (34/36) |
| Right outcome on its own requirement | 100% | 100% | 83% | 94% |
| Sent to manual check | 0% | 0% | 17% | 6% (2/36) |
| RT letter: issue date read | 100% | 100% | 75% | 92% (11/12) |
| RT letter: fresh vs outdated called correctly | 100% | 100% | 100% | 100% (12/12) |

False pass (a wrong document accepted as "ready"): 0 of 324 wrong pairings.
No outdated letter was passed as ready. Reading takes about 0.6 s per photo on a
laptop (Node); a mid-range phone will be several times slower, not yet measured.

## Read this before quoting the numbers

- **The test set is optimistic.** The templates and the keyword lists were written by the same
  people. Real KTP, KK and letters have other fonts, security backgrounds, laminate glare and
  folds. Treat these numbers as "the method works on clean-ish pages", not as accuracy on real files.
- **Real photos are not tested.** Next step is photographs of synthetic printouts taken on real
  phones, then documents shared with written consent.
- **The reader does not look at stamps or signatures.** Stamp is always left to the officer.
- **Passport photos are never read** (no text); they always go to manual check.
- An outdated letter is only caught if its date is readable. If the date cannot be read the
  item goes to manual check, never to "ready".
- Phone speed, battery and the ~5 MB first download (cached afterwards) are not yet measured.
