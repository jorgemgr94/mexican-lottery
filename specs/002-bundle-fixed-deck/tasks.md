# Tasks: Bundled Fixed Lotería Deck

## Setup and foundation

- [X] T001 Bundle and verify 54 numbered illustrations under `public/cards/` per [the data model](data-model.md) (`Artwork.path`, `Card.number`).

## User Story 1 — Fixed illustrations

- [X] T002 [US1] Use the number-to-artwork mapping in `src/components/CardFace.tsx` and `src/components/TableGrid.tsx`, including fallback identification and marks.

## User Story 2 — Existing browser support

- [X] T003 [US2] Restrict name editing to `Card.name` in `src/features/cards/CardEditor.tsx` and `src/storage/cards.ts`. Preserve the [data model](data-model.md) (`Card.picture`, `SavedLayout.cells`).
- [X] T004 [US2] Verify fresh and upgraded profiles, local image loading, renaming, and saved layouts in `tests/e2e/collection.spec.ts` and `tests/integration/collection.test.ts`.

## Validation

- [X] T005 Run the [quickstart checks](quickstart.md) and provide a local review URL.

## Dependencies

Approved artwork and shared rendering are required for the complete visual
check. Name editing and the legacy-profile fixture can be verified independently.
