# Card library and table collection validation

Reviewed December 16, 2026 against [quickstart §2](../../specs/001-validate-loteria-tables/quickstart.md#2-build-a-collection-from-scratch)
and the [screen contract](../../specs/001-validate-loteria-tables/contracts/screens.md).
Run `npm run dev` and open the [table collection](http://localhost:3000/tables)
or [card library](http://localhost:3000/cards).

## Screenshots

| Layout | Evidence |
| --- | --- |
| Chromium laptop, 1366 × 768 | [Fresh empty collection](collection-screenshots/laptop-empty-en-US.webp), [card 7 after reload](collection-screenshots/laptop-cards-en-US.webp), [saved A and B after reload](collection-screenshots/laptop-reopened-tables-en-US.webp) |
| WebKit landscape tablet, 1024 × 768 touch emulation | [Spanish picker with used-card cues](collection-screenshots/tablet-picker-es-MX.webp), [Spanish editor after touch entry](collection-screenshots/tablet-editor-es-MX.webp) |

## Checks

- A fresh browser contained 54 generic cards and zero tables. Renaming card 7 to
  Blue Moon, adding a synthetic PNG, and replacing the picture preserved its
  number. The gallery and saved grids showed the picture after reload from a
  browser-local Blob URL. Image decoding and URL cleanup ran on the browser.
  WebKit picture checks used an isolated persistent profile because the bundled
  WebKit test browser rejected IndexedDB Blob writes in its temporary contexts.
- Card 8's default label followed English → Spanish → reload → English in the
  gallery and picker. The custom name, number, and picture for card 7 persisted.
  A separate in-progress table edit survived switching languages.
- Keyboard entry and touch-emulated entry returned focus to the invoking cell.
  Empty positions and both instances of a repeated card showed validation
  feedback. Unit tests rejected 55 and the picker offered the 54 deck numbers.
- The A, B, and C layouts used the quickstart's card numbers. The same table
  accepted a reordered grid. A separate table with those numbers in another
  order was rejected with the matching ID and kept its draft.
- Cancelling discard retained the table draft. Confirming discard reopened an
  empty editor. A quota failure retained the grid, and retry saved it. A stale
  revision exposed the latest saved layout for comparison while preserving
  the draft, then accepted an explicit save using the updated revision.
- Cancelling deletion preserved the table. Confirmed deletion removed the
  selected table and a missing ID offered a return link. IDs continued
  increasing after deletion, and deleting the final table restored the
  empty collection.

## Verification

All 25 Vitest tests and 56 Playwright checks passed, along with typecheck, lint,
and the production build. A production browser smoke test reordered Table 1,
restored its original order, and confirmed all 16 positions on reload. The
editor fit a 320 CSS px viewport without horizontal page overflow.
