# Photo prefill validation

December 17, 2026. Phase T057–T066 uses synthetic images and mocked recognition.
Open [Tables](http://localhost:3000/tables) or go directly to
[Photo prefill](http://localhost:3000/tables/new/photo).

## Laptop and tablet screen checks

| Browser profile | Viewport | Screen states and interactions |
| --- | --- | --- |
| Chromium laptop | 1366 × 768 | Manual and photo entry, local preview and disclosure, keyboard navigation and analysis, synthetic camera capture and stream release, and English-to-Spanish switching during analysis |
| WebKit laptop | 1366 × 768 | Editable suggestions and explicit save, localized errors, confirmation and cancellation of draft replacement, and recovery from an unavailable camera |
| WebKit emulated tablet, landscape | 1024 × 768 | Photo entry from an empty collection, preview and disclosure, progress and language switch, and editing marked cells before saving |
| WebKit emulated tablet, portrait | 768 × 1024 | Spanish preview and touch activation of Analyze, review of the full 4×4 grid, correction and save, and manual fallback |

The production build was checked with keyboard interaction on Chromium and touch
emulation on WebKit. The selected grid stayed local until Analyze was activated.
An intercepted response returned a blank and a repeated number. Both duplicate
cells and the blank were flagged in place, and the grid fit within each viewport.
The browser suite checked that a second tab had no saved table until the operator
corrected the suggestions and selected Save. Both entry points were also available
after a table was saved.

## Request and recovery checks

- An EXIF-rotated 2500 × 1250 fixture became a 1024 × 2048 JPEG with its source
  metadata removed. The browser sent only the prepared file under a generic
  filename. The server separately decoded, checked, and re-encoded the image.
- Switching language during a held request preserved the current draft and
  issued one upload. The pending status and replacement confirmation used the
  selected language. Declining replacement kept the original cells.
- Invalid images, camera denial, a non-JSON platform error, provider timeout,
  a size rejection, throttling with a retry delay, and an unavailable provider
  all preserved manual editing. Selecting a new photo or editing the draft
  during analysis made the old response obsolete.
- Route tests covered origin checks, multipart limits, corrupt and oversized
  images, strict output validation, refusal, status mapping, and sanitized
  non-cacheable responses. The production endpoint also returned a non-cacheable
  503 with the provider disabled on both `localhost` and `127.0.0.1`.
- Request tests verified instructions to prioritize legible printed numbers,
  use familiar artwork when a number is unreadable, retain duplicates, and
  return gaps for uncertain cells. They also verified a single foreground request,
  no upstream retries, a 20-second abort, and `store: false`.
  [OpenAI images and vision](https://developers.openai.com/api/docs/guides/images-vision),
  [Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs).

Live recognition accuracy and physical-tablet validation remain part of the
configured HTTPS preview evaluation in T072. The mock suite uses synthetic
responses to check workflow behavior and output handling.
[Five-photo evaluation protocol](../../specs/001-validate-loteria-tables/quickstart.md#5-test-prefill-persistence-and-deployment).

## Automated results

- Typecheck, lint, and the production build passed.
- Vitest passed all 65 tests across 15 files.
- The Playwright photo prefill and collection suites passed all 29 applicable
  cases. Three WebKit instances of the synthetic Chromium camera capture test
  were skipped. Camera denial, upload, and manual recovery passed on WebKit.

## Release candidate follow-up

T072 remains open. The five-photo sample requires an authorized HTTPS preview
with the route limit verified, a physical tablet, and five consented, independently
labeled photos. No live cell-accuracy counts are available. The local regression
suite continues to use synthetic fixtures and controlled responses.
