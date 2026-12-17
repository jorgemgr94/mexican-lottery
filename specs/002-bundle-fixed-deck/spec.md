# Feature Specification: Bundled Fixed Lotería Deck

**Feature directory** — `specs/002-bundle-fixed-deck`

**Created** — 2026-12-17

**Status** — Draft

**Input** — Bundle 54 fixed, redistribution-approved illustrations and preserve existing card names, tables, and history.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Recognize cards by their fixed illustrations (Priority: P1)

An operator can recognize every card on first use and see the same illustration
wherever that card appears.

**Why this priority** — Familiar images help operators match physical cards to
their numbered counterparts while building tables and playing rounds.

**Independent Test** — Open the card library in a fresh browser profile, review
all 54 cards, and compare a card in the picker, on a table, and during a draw.

**Acceptance Scenarios**

1. **Given** a fresh browser profile, **when** the operator opens the card
   library, **then** all 54 cards already show their illustrations and traditional names
   in numerical order without any setup or upload.
2. **Given** a card in the library, **when** the operator views that number in
   the table picker, an occupied grid cell, an active round, or a saved result
   that shows the card face, **then** the same illustration identifies it.
3. **Given** a loaded table in either supported language, **when** the operator
   switches languages or marks a card, **then** the illustration stays the
   same, the localized number and name remain accessible, and the mark is
   recognizable without relying on color.

---

### User Story 2 - Keep existing work when the deck is updated (Priority: P1)

A returning operator sees the fixed illustrations with their own card names
and can resume using their tables, rounds, and history.

**Why this priority** — The new deck should become available to existing
operators without making them recreate their collection or results.

**Independent Test** — Open the updated app with a profile that already has
custom pictures and names, saved tables, an unfinished round, a finished round,
and a saved simulation. Rename a card, reload, and compare those records with
their values before the update.

**Acceptance Scenarios**

1. **Given** a profile with a previously uploaded picture for a card,
   **when** the operator opens the updated app, **then** that card displays its
   bundled illustration, including after reload and in saved table layouts.
2. **Given** an existing custom card name, **when** the operator renames the
   card and reloads, **then** its new name persists, its number and illustration
   stay the same, and the card editor has no picture replacement control.
3. **Given** existing tables, an active round, and saved round and simulation
   results, **when** the operator opens them after the update, **then** their
   numbers, layouts, recorded progress, outcomes, and totals match the
   pre-update records.

### Edge Cases

- A returning profile may mix old custom pictures with cards that still have
  generic pictures. Every number uses its fixed illustration in both cases.
- If an illustration fails to load, the card remains identifiable by its
  number and name. A missing, duplicate, or mismatched illustration fails
  deck acceptance.
- An older saved layout may reference a card with a custom name. The updated
  view preserves the card's number and existing name behavior while displaying
  the fixed illustration.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001** The app MUST ship one approved, redistributable illustration for
  each of the 54 fixed card numbers, with a unique, correct number-to-image
  mapping from 1 through 54.
- **FR-002** The app MUST load the entire deck automatically from its own
  origin, including on first use and in profiles upgraded from the previous
  release.
- **FR-003** The app MUST consistently display the bundled illustration
  wherever a card face appears in the card library, table picker and editor,
  round screens, and saved round and simulation results.
- **FR-004** Previously uploaded custom pictures MUST have no effect on card
  rendering after the update. The app MUST remove card-picture replacement
  controls.
- **FR-005** Operators MUST be able to edit card names. Existing and newly
  saved names MUST persist, with their original card numbers and fixed
  illustrations.
- **FR-006** Updating the deck MUST preserve existing card numbers, table
  layouts, active round state, finished round records, and saved simulation
  results. Reopening a saved result MUST preserve its original outcome and
  metrics.
- **FR-007** Card identification, accessible names, and non-color marking cues
  MUST remain usable in English and Mexican Spanish on laptop and tablet
  layouts. If an illustration fails to load, its card MUST remain identifiable
  by number and name.

### Key Entities

- **Deck card** — A fixed number from 1 through 54, a default or custom
  display name, and its assigned fixed illustration.
- **Saved layout** — An ordered set of card numbers used by tables and existing
  round or simulation records. The card presentation follows the current deck.
- **Legacy picture** — An operator-uploaded picture from a previous release
  that no longer affects the appearance of its card.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001** In both a fresh profile and an upgraded profile with existing
  custom pictures, all 54 cards show the correct illustrations from the app's
  own origin without an upload. The same illustration appears for the same
  card number across each in-scope screen.
- **SC-002** After update and reload, zero previously uploaded card pictures
  appear and zero card-picture replacement controls are present. A test rename
  persists with the same card number and illustration.
- **SC-003** All checked pre-update table layouts, active round progress, round
  outcomes, and simulation totals match after update and reload.
- **SC-004** In both languages and at both laptop and tablet layouts, the
  operator can identify a card by number and name and distinguish marked
  cards with color removed. A forced image failure leaves the number and
  name readable.

## Assumptions

- Availability of a verified set of 54 illustrations approved for
  redistribution is a dependency for shipping this feature.
- Existing names remain editable. Each card defaults to its traditional Spanish
  title in both interface languages when it has no custom name.
- This feature replaces the generic-picture and picture-replacement behavior
  defined in the previous card requirement. Table-photo prefill and gameplay
  rules remain outside this change. [Previous card and table requirements](../001-validate-loteria-tables/spec.md#cards-and-tables).
- Existing custom pictures may remain in browser storage as legacy data.
  Upgrading does not require users to clear their collection or browser data.
