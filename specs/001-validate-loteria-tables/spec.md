# Feature Specification: Lotería 4x4 Table Validation

**Feature Branch**: `main` (current branch)

**Created**: 2026-12-16

**Status**: Draft

**Input**: [Lotería 4x4 table validation](../../docs/spec.md)

An operator wants to know which physical tables often finish together and whether
some win unusually often. They can play a round, reproduce a physical layout and
compare results across many simulated rounds before revising their table designs.

## Clarifications

### Session 2026-12-16

- Q: Which layouts should the starter tables use when someone first opens the app? → A: Start with no tables. The operator enters their physical tables.
- Q: What happens if a new or edited table contains the same 16 cards as another table in any order? → A: Block saving the duplicate set.
- Q: How should photo prefill identify a card when its printed number is missing or unreadable? → A: Attempt a suggestion from familiar Lotería artwork without requiring uploaded card pictures.
- Q: What is the maximum number of rounds per simulation? → A: 100,000 rounds.
- Q: What detail should a saved simulation retain? → A: Settings, original table layouts and summary statistics only.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Run a round and verify the winner (Priority: P1)

An operator selects tables, draws cards one at a time and checks the result against
the draw history without marking each table by hand.

**Why this priority** — A trustworthy round establishes the rules for every comparison.

**Independent Test** — Use table A with cards 1–16 and table B with cards 1–14,
16 and 17. Draw cards 1–15, then 17, then 16.
Both finish on draw 17. Tiebreak cards 8 and 42 award the second table the win.

**Acceptance Scenarios**

1. **Given** one selected table, **when** the operator taps a second table and then
   deselects it, **then** starting becomes available and then unavailable again.
2. **Given** an active round, **when** the operator double taps Draw card, **then**
   exactly one card appears in the history and all matching cells receive a mark.
3. **Given** four draws, **when** the page reloads, **then** the same tables, marks,
   current card, last three draws, ordered history and 50 remaining cards appear.
4. **Given** a draw completes one table, **when** the summary opens, **then** that
   table wins immediately, no tiebreak occurs and no further draws are possible.
5. **Given** the tied example above, **when** the operator reopens the finished round,
   **then** both tied tables, their tiebreak cards, the winner and the original 17 draws
   match the summary shown at completion.
6. **Given** a cancellation request, **when** the operator declines, **then** play
   resumes unchanged. Confirming instead ends play without recording a completed round.
7. **Given** a round history deletion prompt, **when** another tab finishes a
   round before confirmation, **then** the new round survives. Declining the
   prompt removes nothing.

---

### User Story 2 - Compare table designs over many rounds (Priority: P1)

An operator runs a fixed group repeatedly or samples a group anew each round
to find frequent ties, overlapping cards and unusually high win rates.

**Why this priority** — A single win cannot show whether a design repeatedly wins
or ties. Comparable results are the main reason to run simulations.

**Independent Test** — Use tables A and B from Story 1 and table C with cards 1–13,
16, 18 and 19 in three known rounds.
A finishes alone, A and B tie with B winning, then all three tie with C winning.
With 40, 44 and 48 draws respectively, verify the results below.

**Acceptance Scenarios**

1. **Given** this fixed group, **when** the simulation finishes, **then** each
   completion category accounts for one third of rounds. The minimum, mean and
   maximum draw counts are 40, 44 and 48.
2. **Given** these results, **when** the operator compares tables, **then** all three
   have one win in three appearances. A and B each tied twice and C tied once.
   The A–B pair leads with two ties and shared cards 1–14 and 16.
3. **Given** random selection of two from three tables, **when** ten rounds finish,
   **then** there are 20 table appearances, no table appears twice in one round
   and the final win counts total ten.
4. **Given** a saved simulation, **when** the operator reopens it after a table
   changes, **then** its settings, original layouts and summary statistics remain
   unchanged. Individual simulated rounds do not appear in round history.
5. **Given** valid table selections in either mode, **when** the operator enters
   1 or 100,000 rounds, **then** the simulation can start. Zero, negative numbers,
   fractions and 100,001 rounds are rejected with the allowed range.
6. **Given** an ongoing simulation, **when** the operator scrolls or changes
   keyboard focus, **then** the screen responds while the completed round
   count advances toward the requested total.
7. **Given** a simulation history deletion prompt, **when** another tab saves
   a comparison before confirmation, **then** the new comparison survives.
   Declining the prompt removes nothing.

---

### User Story 3 - Maintain the deck and physical table layouts (Priority: P1)

An operator updates card pictures and names, copies a physical table into a grid
and corrects its layout for future rounds.

**Why this priority** — Operators need to enter their physical layouts before
playing or simulating a round. Editing lets them compare designs over time.

**Independent Test** — Start with an empty collection. Create a table using cards
1–16, replace 16 with 17, reopen it and confirm the arrangement.

**Acceptance Scenarios**

1. **Given** card 7, **when** its name and picture change, **then** its number stays
   7 and the new name and picture are visible after reopening the card.
2. **Given** an empty cell or repeated number, **when** the operator tries to save,
   **then** the editor identifies the problem and keeps the draft available.
3. **Given** a valid table, **when** the operator saves, edits or deletes it,
   **then** the current collection reflects the change after reload.
4. **Given** a saved table, **when** the operator declines deletion, **then**
   the table remains available. Confirming removes only that table.
5. **Given** a first visit, **when** the operator opens the table manager, **then**
   the collection is empty and offers manual entry. After saving two tables,
   both appear in the collection.
6. **Given** a saved table with cards 1–16, **when** another table contains cards
   16–1 in reverse order, **then** saving is blocked and the matching table ID is
   shown. Rearranging the original table itself is allowed.

---

### User Story 4 - Prefill a table from a photo (Priority: P3)

An operator photographs a physical table or uploads a photo, checks suggested cards
in the table editor and fills any gaps manually.

**Why this priority** — This saves entry time while keeping the operator in control
of which layout is used for play.

**Independent Test** — Start with an empty collection and generic deck pictures.
Open photo prefill, review a partial suggestion, correct a wrong number and fill
a blank. Verify that only an explicit save creates the table.

**Acceptance Scenarios**

1. **Given** a clear photo, **when** recognition finishes, **then** the suggested
   cards appear in their grid positions and no saved table changes automatically.
2. **Given** uncertain or duplicate suggestions, **when** the operator corrects
   them, **then** the same validation rules apply as for a manually entered table.
3. **Given** unavailable recognition, **when** the operator opens the editor,
   **then** manual entry and saving a valid layout remain possible.
4. **Given** no custom pictures and an unreadable number, **when** recognition
   runs, **then** it attempts a suggestion from familiar artwork and leaves
   uncertain positions empty for manual entry.
5. **Given** a first visit, **when** the operator opens the empty table manager,
   **then** photo prefill offers capture or upload alongside manual entry.

### Shared acceptance scenarios — Switch interface language (P1, all stories)

Operators can work in English or Spanish from their first visit. Switching
language changes the presentation of the current screen without restarting it.

1. **Given** no saved preference, **when** the app opens, **then** it displays
   English and offers both languages by name in the header.
2. **Given** an unfinished table or photo suggestion, **when** the operator
   switches to Spanish, **then** the editor, validation and actions update
   immediately with the same draft, selection and custom card names.
3. **Given** an active round or simulation, **when** the language changes,
   **then** play continues with the same draw order or running comparison.
   Switching triggers no draw, restart, extra request or save of game data.
4. **Given** an open confirmation, **when** the operator changes language,
   **then** the prompt stays open with its original scope. No action is confirmed.
5. **Given** a saved Spanish preference, **when** the operator returns, **then**
   Spanish is restored. Switching back to English also survives a reload.
6. **Given** two tabs open in English, **when** tab A saves Spanish, **then**
   tab B stays in English while navigating. Reloading B restores Spanish.
   If B then saves English, A stays in Spanish until reloaded.
7. **Given** an untouched card and a renamed card, **when** the operator
   switches languages and back, **then** the default label follows the
   selected language and the custom name stays exactly as entered.

### Edge Cases

- An unsupported saved language falls back to English. If saving the preference
  fails, keep the selected language for the session and offer a localized retry.
- With fewer than two saved tables, disable starting rounds and simulations,
  show how many more tables are needed and offer a link to the table editor.
- Before the first draw, show zero drawn and 54 remaining. With fewer than three
  draws, show only existing cards in the recent list.
- A tiebreak can reuse a card from regular play. It cannot change the draw history
  or count. A three-way tie contributes once to each of three distinct pairs.
- If no pair tied, show that explicitly. For tables with zero appearances, display
  rates as unavailable to distinguish them from a measured zero.
- If local saving fails, identify the unsaved work and offer a retry without
  claiming success. If camera access fails, keep upload and manual entry available.

## Requirements *(mandatory)*

### Functional Requirements

#### Rounds and records

- **FR-001** The operator MUST be able to tap tables in a scrollable list to select
  or deselect them. Starting a round MUST require between two and 54 distinct tables.
- **FR-002** The play screen MUST place tables on the left and the deck on the
  right on laptop and landscape tablet layouts. It MUST emphasize the current card
  and Draw card control and show drawn and remaining counts, the last three draws
  and access to the complete ordered sequence.
- **FR-003** Each accepted draw MUST reveal one previously undrawn card from a shuffled
  54-card deck and mark every matching cell automatically. A double tap MUST
  advance the deck only once.
- **FR-004** Play MUST stop on the first draw that completes all 16 cells of any
  table. All tables completed by that draw MUST be counted before naming a winner.
- **FR-005** A sole finisher MUST win. For a tie, shuffle the full deck afresh,
  deal one distinct card to each tied table and award the win to the highest
  number. Tiebreak cards MUST be reported separately.
- **FR-006** Reloading MUST restore the active round, including its remaining
  deck order. Confirmed cancellation MUST discard it without recording a winner.
- **FR-007** Completion MUST open a summary drawer with the round number, playing
  tables, tied tables and their tiebreak cards if applicable, winner and ordered draws.
  The operator MUST be able to list finished rounds and reopen each summary.

#### Cards and tables

- **FR-008** The deck MUST start with a generic picture for each fixed number
  from 1 through 54. Operators MUST be able to view, upload and replace pictures
  and edit names without changing numbers.
- **FR-009** The table collection MUST start empty and stay empty after the last
  table is deleted. Operators MUST be able to create, view, edit and delete tables
  with sequential IDs.
- **FR-010** The editor MUST support picking a card for each cell and allow saving
  only a complete 4×4 grid of 16 distinct deck numbers. It MUST identify any
  missing, duplicate or invalid entries. On creation or edit, the editor MUST
  block saving if another saved table contains the same 16 card numbers in any
  order, identify the matching table by ID and preserve the draft for correction.
- **FR-011** Operators MUST be able to take or upload a photo for optional
  suggestions in the manual editor. Prefer legible printed numbers. For absent
  or unreadable numbers, attempt recognition from familiar Lotería artwork
  without requiring custom pictures. Leave uncertain cells empty. Operators
  MUST be able to review and correct every suggestion before explicitly saving.
  Recognition failure MUST preserve manual entry.

#### Simulation results

- **FR-012** Operators MUST choose a whole number of rounds from 1 through
  100,000 inclusive, tables per round and either a fixed group of that size or
  a fresh random selection of distinct tables each round. The same table limits
  as in FR-001 MUST apply. Reject impossible counts and explain how to fix them.
- **FR-013** Simulations MUST follow the same draw, completion and tiebreak rules
  as interactive play. Each simulated round MUST yield exactly one final winner.
  During a run, show completed and total rounds, update progress as work
  completes and keep scrolling and keyboard navigation responsive.
- **FR-014** Results MUST show percentages of all rounds with one, two or at least
  three finishers before tiebreaks, plus minimum, mean and maximum regular draws
  through the completing card.
- **FR-015** For each table, results MUST show appearances, final wins divided by
  appearances and tied finishes divided by appearances. A tiebreak winner counts
  toward both rates.
- **FR-016** Results MUST rank unordered table pairs by the number of rounds they
  finished together, showing each pair's count and shared card numbers.
- **FR-017** Operators MUST be able to save, list and reopen completed simulations
  without rerunning them. Save only the settings, original table layouts and all
  summary results from FR-014 through FR-016. Individual simulated round outcomes
  and draw histories MUST NOT be saved or added to interactive round history.

#### Data and usability

- **FR-018** Finished interactive rounds and saved simulations MUST be read-only and retain
  the table IDs and cell arrangements used at play time, even after edits or
  deletions. Each history MUST support deleting one or all of its records.
- **FR-019** Destructive actions, including cancellation and deletion, MUST name
  what will be lost and require confirmation. For either history, fix the
  selected record IDs and count when the prompt opens. Confirming MUST delete
  only those records still present, even for Delete all. Later additions and the
  other history MUST remain intact. Declining MUST preserve existing data.
- **FR-020** Operators MUST be able to use the app without an account. Saved
  data MUST remain local to the browser and persist across visits while local
  data is retained.
- **FR-021** All screens MUST use consistent controls, readable contrast and
  responsive layouts in both languages. Touch targets MUST measure at least
  44 by 44 pixels. Marks MUST remain distinguishable without color.
- **FR-022** Each screen MUST explain empty, loading and error states when they
  occur and offer a next action for empty or recoverable error states.
- **FR-023** Operators MUST be able to switch between English and Spanish
  from every screen, including open dialogs, by touch or keyboard. Apply the
  change immediately without reloading, navigating or losing work. Remember
  the selection in this browser across visits. Each open tab MUST retain
  its own language during navigation. New or reloaded tabs MUST use the last
  successfully saved choice across tabs. Default to English if none is available.
- **FR-024** All app-provided text MUST support both languages, including
  titles, navigation, forms, status updates, progress, histories, confirmations,
  accessible labels, announcements, validation, errors and photo disclosures.
  Format dates, numbers, percentages and plurals for the selected language.
  Localize default card labels and preserve operator-entered names verbatim,
  along with images, card numbers, IDs and game results.

### Key Entities

- **Language preference** — The operator's last saved choice for this browser,
  independent of the active round and saved histories.
- **Card** — A fixed deck number, editable name and replaceable picture.
- **Table** — A numbered arrangement of 16 distinct cards. The set of card numbers
  MUST be unique among current tables regardless of cell order. Historical records
  preserve the original arrangement and do not participate in duplicate checks.
- **Interactive round** — A numbered game with participants, ordered draws, any tied
  finishers and their separate cards, and one winner upon completion.
- **Simulation** — A batch of rounds summarized by selection settings, round
  count, original layouts, completion frequencies, draw statistics, table rates
  and pair comparisons. Only the summary persists.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001** In every reference round, interactive and simulated play with identical
  tables and deck orders agree on the completing draw, finishers and final winner.
- **SC-002** In a round where no table completes before draw 21, 20 double taps
  interspersed with five reloads produce exactly 20 draws with no lost marks,
  repeated cards or changes in history.
- **SC-003** In the three-round example, all reported rates, pair counts and draw
  statistics match a hand calculation to the displayed precision. On both laptop
  and tablet, a 100,000-round simulation in each selection mode completes with
  exactly 100,000 rounds across all completion groups and 100,000 final wins.
  Saving and reopening each run preserves every summary measure and adds zero
  entries to interactive round history. While a long run is active, progress
  advances and the operator can scroll and move focus before it finishes.
  Benchmark elapsed time during implementation without a pass/fail time limit.
- **SC-004** In a playable round with a card already drawn, at least four of
  five first-time operators per target layout can identify the current card
  and next action within five seconds of seeing the screen, finish unaided
  and correctly explain who won. Run this separately from static design review.
- **SC-005** Every reviewed laptop and tablet screen meets the touch target and
  non-color marking requirements. Operators can correct suggestions, complete
  a grid manually and explicitly save even when recognition fails. Evaluate
  five real table photos and record per-photo and overall cell accuracy before
  correction. The MVP has no minimum recognition accuracy.
- **SC-006** After editing and deleting a participating table, all previously saved
  summaries and simulation results still show their original layouts and outcomes.
- **SC-007** On laptop and tablet, all four stories can be completed in either
  language. Verify both switch directions, persistence after reload, and all
  seven shared scenarios. No screen may show missing message keys, untranslated
  app messages, clipped controls or lost state during these checks.

## Assumptions

- Use US English and Mexican Spanish conventions. English examples in these
  documents describe the equivalent interaction in both languages.
- One operator works in one browser. Multiplayer and live synchronization are
  outside this release. Clearing local data removes saved work.
- Operators supply their own table layouts. The 54 deck cards start with generic
  pictures, so custom artwork is optional.
- A round uses 2–54 tables, limited by availability and the single 54-card
  tiebreak deck. Table IDs increase in creation order and are never reassigned.
- Random selection gives every available table an equal chance each round.
  The same group may recur. Results show observed differences for review, with
  no automatic threshold for declaring a table unfair.
- Photo recognition depends on connectivity and a recognition service. Capturing
  a new image also depends on camera access.
- The five-second target applies only to identifying the current card and next
  action during the playable usability study.
