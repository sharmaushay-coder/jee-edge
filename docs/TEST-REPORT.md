# JEE Edge — Test Report

Date: 27 November 2026

## Automated

| Check | Command | Result |
|---|---|---|
| TypeScript | `bun x tsc --noEmit` | Passed, 0 errors |
| Production build | `bun x vite build` | Passed (PWA service worker generated) |
| Unit/integration tests | `bun x vitest run` | 11/11 passed |
| Bank validation | `bun run validate` | Passed, 0 errors, 7 warnings |
| Extraction | `bun run extract` | 2,340 questions, 36 sets, 0 structural issues |

### Test coverage

- Single-correct answer matching (case-insensitive).
- Numerical answers: exact, decimal-equivalent, out-of-tolerance, leading-dot.
- Empty answer handling.
- Mock scoring with +4 / −1 / 0, accuracy, max score, time, subject breakdown.
- Percentage helper and multi-day streak.
- Bank integrity: 2,340 unique IDs, 36 sets, answers present, PDF segments present, every
  chapter has questions, per-set counts match the source (Physics 790, Chemistry 775, Maths 775).

### Validation warnings

Seven questions are the final question of their set and continue onto an overflow page before the
answer-key page. Their options are not captured in the crop (answer is still correct):
`PHY-S05-Q060`, `PHY-S10-Q060`, `CHE-S04-Q060`, `CHE-S08-Q080`, `CHE-S10-Q050`, `CHE-S11-Q075`,
`MAT-S01-Q050`. All other 2,333 questions have detected option sets where applicable.

## Manual / browser

- Dashboard renders real counts (2,340 questions, 36 sets, 30/26/28 chapters).
- Physics → Current Electricity session loads and renders two PDF page-crop canvases at 1072 px
  width (question spans a page break); formulas are visible in the rendered page.
- Selecting an option and pressing **Check answer** records an attempt; Analytics then shows
  1 attempted question and the measured time.
- Theme toggle, chapter navigation, palette and PDF viewer mount without console errors.
- Production build serves from `dist/` with the PWA manifest and icons.

## Not verified

- No end-to-end timer-expiry test was run in the browser (logic is unit-covered for scoring;
  auto-submit is a simple countdown guard).
- Gemini calls were not executed (no API key was provided); the fallback loop and error paths are
  implemented but untested against the live API.
- Import/export round-trip was not exercised with a real downloaded file.
