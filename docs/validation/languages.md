# Browser foundation language checks

Reviewed December 16, 2026 against [quickstart §7](../../specs/001-validate-loteria-tables/quickstart.md#7-verify-both-languages).
This record covers the shared interface and IndexedDB checks for T012–T017.
The tablet projects used WebKit touch emulation.

| Browser and viewport | Languages | Observed |
| --- | --- | --- |
| Chromium laptop, 1366 × 768 | English and Mexican Spanish | Keyboard selection, translated titles and document language, focus, reload, draft preservation, and the multi-tab save and retry sequence passed. |
| WebKit laptop, 1366 × 768 | English and Mexican Spanish | The same keyboard, navigation, reload, focus, draft, and multi-tab checks passed. |
| WebKit tablet, 1024 × 768 landscape | English and Mexican Spanish | The same checks passed, including opening the native selector with a tap, selecting English, and verifying the committed preference. |
| WebKit tablet, 768 × 1024 portrait | English and Mexican Spanish | The same touch and language checks passed. |

## Persistence and recovery

- An empty browser origin opened in English. Hydration created seven stores with
  54 generic cards, an empty table collection and a round counter starting at one.
  Reopening preserved existing records. The initial screen explained where the
  browser stores records and how they can be lost.
- Tab A saved Spanish while Tab B remained in English across focus and navigation.
  Tab B reloaded in Spanish, then saved English. Tab A remained in Spanish until
  reload. An aborted Spanish write in Tab B left English as the preference in a
  fresh tab and on reload. Retrying Tab B's write persisted Spanish.
- The language selector retained focus. Switching inside an open round
  confirmation translated its scope and preserved a typed draft. A stored
  unsupported language resolved to English and the stored record stayed intact.
- A simulated failed database open left the language control usable. Retrying
  storage and then the language save recovered persistence. In a browser version
  change, the old connection closed, the new version retained its records, and
  the tab showed reload guidance. The integration tests also exercise blocked
  upgrades, open failure, abort, and quota rollback.
- Catalog checks passed for matching keys, placeholders, nonempty strings,
  plural forms, and date, number, and percentage formatting. The server-rendered
  shell displayed the opening state and deferred IndexedDB work until hydration.

All 17 Vitest checks and 44 Playwright checks passed. Typecheck, lint, and the
production build passed. Run `npm test` and `npm run test:e2e` after installing
the Playwright browsers to reproduce the automated checks.

## Release candidate language matrix

The release suite used English and Mexican Spanish on Chromium and WebKit
laptop layouts (1366 × 768) and WebKit touch emulation at 1024 × 768 and
768 × 1024. Physical-device sign-off remains part of T073.

| Quickstart check | Local evidence on all four profiles |
| --- | --- |
| Preference and recovery | Fresh English, keyboard switch to Spanish, translated title and document language, reload and new-tab persistence, touch-assisted return on tablet profiles, unsupported locale fallback, and rollback and retry of a failed write |
| Screen and state language | Localized landmarks, page titles and named controls across the implemented routes, card and table validation, round announcements, simulation progress and results, and both history dialogs |
| Card and draft continuity | A custom card name and image survived reload and a language switch. Generic cards followed the current language. Card and table drafts survived switching, and late photo success or error stayed localized without a second upload. |
| Round and worker continuity | Draw state, marks and the next card survived switching and reload. A held worker kept its run and progress while changing language. Both histories kept their saved outcomes. |
| Scoped deletion | In both histories, dismissing confirmation kept records. Changing language left the captured scope intact while a second tab deleted an original and added a late record. Confirmation kept the late record and the other history intact. |

The formatting checks verify key parity, English translation keys, placeholders,
plural forms, and localized numbers, percentages, and dates. See the
[build results](build.md) and [device evidence](devices.md).
