# Implementation Plan: Bundled Fixed Lotería Deck

[Feature specification](spec.md)

## Summary

Render a release-assigned local illustration everywhere a card face appears.
Resolve artwork by card number, independently of stored user names and pictures.

## Technical Context

Keep the existing TypeScript, Next.js, and IndexedDB setup. Place 54 numbered
WebP files in `public/cards`. Use the shared card components for full and compact
faces. Keep the existing card records readable and constrain edits to the name.
Use Vitest for record compatibility and Playwright for image loading and
preservation of saved work.

## Constitution Check

The design uses typed cards and preserves the shared game rules. Both locales
keep their existing accessible card names and marks. The local-storage model and
photo-recognition boundary do not require changes. Verify the gallery, editor,
current draw, and saved layout at laptop and tablet sizes.

## Project Structure

- `public/cards/` holds the deck.
- `src/components/` renders full and compact faces.
- `src/features/cards/` and `src/storage/cards.ts` handle name editing.
- `tests/e2e/collection.spec.ts` covers new and upgraded profiles.

[Decisions](research.md) · [Data model](data-model.md) · [Display contract](contracts/card-display.md) · [Quickstart](quickstart.md)
