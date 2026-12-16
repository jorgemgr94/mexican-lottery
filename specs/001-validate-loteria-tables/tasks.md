---
description: "Implementation tasks for Lotería 4×4 Table Validation"
---

# Tasks: Lotería 4×4 Table Validation

**Input** — [Specification](spec.md), [implementation plan](plan.md), [research](research.md)
and [constitution](../../.specify/memory/constitution.md).

**Prerequisites** — Read the [design system](design-system.md), [visual reference](design-board.svg),
[data model](data-model.md), [screen contract](contracts/screens.md), [rules and worker contract](contracts/game-and-worker.md),
[photo contract](contracts/photo-prefill.md) and [validation guide](quickstart.md).

**Tests** — The constitution requires reproducible game tests. For each story,
write the listed tests first and verify that they fail for the missing behavior.
Run them again after implementation. Each rule fix requires a regression case.

**Organization** — Among the three P1 stories, deliver manual table entry first.
The collection starts empty. The first playable increment needs US3 and US1.

## Format: `[ID] [P?] [Story] Description`

- A task marked `[P]` can run alongside its listed peers once their prerequisites pass.
- Story numbers match the specification even when execution order differs.
- Check off a task only after verifying its outcome. Use English for code, comments,
  tests, documentation, translation keys and commits. Provide app messages
  in English and Spanish. Localized fixtures may contain translated text.

## Path Conventions

Implementation and evidence paths start at the repository root. Design document
links are relative to this file. Field citations use the store names and nested
field names in the data model. For array entries, the path addresses one element.

## Phase 1: Setup (Shared Infrastructure)

**Purpose** — Establish a reproducible Next.js project and a test environment.

- [ ] T001 Initialize the Next.js 16 App Router project in place with React 19, strict TypeScript 5.9, Node 24.x, the dependencies in plan.md and test tooling in `package.json`, `package-lock.json` and `tsconfig.json`. Define the npm scripts from quickstart.md including dev, typecheck, lint, test, build and test:e2e and preserve existing repository files.
- [ ] T002 [P] Configure Next.js and TypeScript lint rules in `eslint.config.mjs` and extend `.gitignore` for local secrets, dependencies, build output, coverage, browser reports and Vercel metadata.
- [ ] T003 [P] Configure Vitest for unit and integration tests in `vitest.config.ts` and isolated fake-indexeddb databases in `tests/integration/setup.ts`.
- [ ] T004 [P] Configure Playwright Chromium and WebKit projects, isolated browser contexts, laptop and touch tablet viewports and a managed local server in `playwright.config.ts`.
- [ ] T005 Verify a clean npm install and tool discovery, then document the development, test and build commands from `package.json` in `README.md`.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose** — Review the design system before connecting any application behavior.
All stories depend on this phase. Apply FR-019 through FR-024 throughout.
Treat both languages as part of each story's definition of done. Run the
applicable [language checks](quickstart.md#7-verify-both-languages) before
closing each story. Keep feature catalogs separate for parallel work.
Keep unfinished destinations hidden from normal navigation until each is usable.

- [ ] T006 Define English message keys, US English and Mexican Spanish catalogs and localized date, number, percentage and plural formatting in `src/i18n/messages.ts`, `src/i18n/en-US/common.json`, `src/i18n/es-MX/common.json` and `src/i18n/format.ts`. Implement the design system's color roles, type scale, spacing, responsive gutters, target sizes, focus indicators and motion preferences in `src/styles/tokens.css` and `src/styles/global.css`.
- [ ] T007 [P] Build the native language selector per the [switcher design](design-system.md#language-switcher) in `src/components/LanguageSwitcher.tsx`. Build localized primary, pending, disabled and destructive controls, labeled inputs, inline errors and accessible status states in `src/components/Controls.tsx` and `src/components/Controls.module.css`.
- [ ] T008 [P] Build the numbered generic face with localized default names, optional picture presentation, read-only and editable grids, check marks and translated cell labels and conflicts in `src/components/CardFace.tsx`, `src/components/TableGrid.tsx` and `src/components/TableGrid.module.css`.
- [ ] T009 [P] Implement the drawer and confirmation dialog with a slot for the language selector, safe initial focus, focus containment, Escape, focus restoration and explicit scope text in `src/components/Dialog.tsx` and `src/components/Dialog.module.css`.
- [ ] T010 Implement the in-memory language provider in `src/i18n/LanguageProvider.tsx`. Wire the header and modal selectors, translated title, document language and accessible announcements without remounting content. Assemble the responsive shell, navigation and a temporary development-only static review using `src/app/layout.tsx`, `src/app/page.tsx`, `src/components/Navigation.tsx` and `src/app/design-review/page.tsx`. Include the empty editor, conflicting grid, reference round, photo review, results, loading and retry states.
- [ ] T011 Review only static fixtures in English and Spanish against design-system.md, design-board.svg and quickstart.md §1 on laptop and tablet. Verify wrapping, zoom, keyboard and touch selection, focus and translated states. Reserve the playable operator study for T073. Fix layout, contrast, grayscale marks, keyboard, zoom and touch issues before wiring data. Record screenshots and findings in `docs/validation/design.md`.
- [ ] T012 [P] Create deterministic A/B/C layouts, complete regular and tiebreak permutations and expected outcomes from quickstart.md §§2–4 in `tests/fixtures/loteria.ts`. Keep fixtures outside production bundles. Check catalog key parity, nonempty translations, matching placeholders, locale formatting and plural forms across all available catalogs in `tests/unit/i18n.test.ts`.
- [ ] T013 [P] Exercise first open, reopen, blocked upgrades, version changes, aborts and quota recovery in `tests/integration/database.test.ts`. Assert that opening failures preserve prior data. Test missing and unsupported preferences, competing writes from two connections, last successful commit, failed saves and retries in `tests/integration/preferences.test.ts`.
- [ ] T014 Define typed records, keys, indexes, store versions and transaction scopes for all seven stores in `src/storage/schema.ts` using the [stored records](data-model.md#stored-records) and [summary arithmetic](data-model.md#summary-arithmetic).
- [ ] T015 Implement browser-only initialization, generic card creation, the empty collection and counter initialization in `src/storage/database.ts` per [data-model.md](data-model.md#stored-records) (`cards.number`, `cards.name`, `cards.picture`, `cards.updatedAt`, `counters.key`, `counters.nextNumber`).
- [ ] T016 Implement per-tab language state, load-on-open and reload, English fallback, ordered saves and localized retry in `src/storage/preferences.ts` and `src/i18n/LanguageProvider.tsx` per [data-model.md](data-model.md#language-preference) (`preferences.key`, `preferences.language`). Add commit-aware transaction handling, typed retryable errors, upgrade recovery and stale-tab messaging in `src/storage/transactions.ts` and `src/components/StorageBoundary.tsx`. Mount the boundary in `src/app/layout.tsx` and explain origin-local data loss on first use.
- [ ] T017 Verify hydration, reload, retry and server rendering without IndexedDB access on the server in `tests/e2e/storage.spec.ts`. In `tests/e2e/language.spec.ts`, test both switch directions, document language, keyboard focus and the two-tab sequence in quickstart.md §7. Verify new tabs and reloads use the last successful save even after a failed write. Run the storage and catalog suites and production build before stories.

**Checkpoint** — Both language layouts pass visual review. The selected language
survives reloads after a successful save. Fresh, unavailable and existing
browser storage states are distinguishable. No application server database is needed.

---

## Phase 3: User Story 3 - Maintain the deck and physical table layouts (Priority: P1)

**Goal** — Build the operator's local collection from an empty start (FR-008, FR-009, FR-010).

**Independent test** — In a fresh profile, customize card 7 and enter A and B
from quickstart.md §2. Reject invalid cells and a reversed copy of A, allow
reordering A itself, then reload and delete both tables. The collection stays empty.

### Tests for User Story 3

- [ ] T018 [P] [US3] Cover number and name validation, incomplete and repeated cells, set equality across permutations and copied snapshots in `tests/unit/collection.test.ts`.
- [ ] T019 [P] [US3] Test card image replacement, concurrent duplicate inserts, self-edits, stale revisions, ID allocation, deletion and quota rollback in `tests/integration/collection.test.ts`.
- [ ] T020 [P] [US3] In `tests/e2e/collection.spec.ts`, compare untouched card 8 and renamed card 7 in the gallery and picker through English → Spanish → reload → English. Assert only the default label changes. Separately switch mid-edit without reloading and verify the draft survives. Cover empty start, keyboard picker, draft recovery, missing IDs and deletion confirmation.

### Implementation for User Story 3

- [ ] T021 [US3] Define card, draft and saved-layout validators with per-cell errors and canonical set comparison in `src/domain/collection.ts` per [data-model.md](data-model.md#stored-records) (`cards.number`, `cards.name`, `tables.cells`, `tables.setKey`) and [draft validation](data-model.md#shapes-and-validation).
- [ ] T022 [P] [US3] Implement card reads, rename and local picture replacement in `src/storage/cards.ts` per [data-model.md](data-model.md#stored-records) (`cards.number`, `cards.name`, `cards.picture`, `cards.updatedAt`). Decode pictures before opening the transaction.
- [ ] T023 [P] [US3] Implement transactional table CRUD, unique-index conflict lookup and stale-write handling in `src/storage/tables.ts` per [data-model.md](data-model.md#stored-records) (`tables.id`, `tables.cells`, `tables.setKey`, `tables.revision`, `tables.createdAt`, `tables.updatedAt`).
- [ ] T024 [P] [US3] Implement the shared snapshot and selection helpers in `src/domain/snapshots.ts` per [data-model.md](data-model.md#shapes-and-validation) (`TableSnapshot.id`, `TableSnapshot.cells`) and the [participant rules](data-model.md#lifecycle-and-consistency).
- [ ] T025 [US3] Add the Cards and Tables messages in `src/i18n/en-US/collection.json` and `src/i18n/es-MX/collection.json`. Wire the card gallery, details, name editor and upload/replace previews with object URL cleanup in `src/app/cards/page.tsx` and `src/features/cards/CardEditor.tsx`.
- [ ] T026 [US3] Implement the accessible picker, used-card cues, grid focus return, save, conflict ID and draft preservation in `src/components/CardPicker.tsx` and `src/features/tables/TableEditor.tsx`. Confirm discarding unsaved edits.
- [ ] T027 [US3] Connect list, creation, edit, missing-record recovery and confirmed deletion in `src/app/tables/page.tsx`, `src/app/tables/new/page.tsx` and `src/app/tables/[id]/page.tsx`. Expose a reusable selectable table list in `src/components/TableSelector.tsx`.
- [ ] T028 [US3] Run the collection suites and quickstart.md §2, including touch and keyboard review. Record reloaded grids, local-only image behavior and failure recovery in `docs/validation/collection.md`.

**Checkpoint** — Operators can create and maintain playable layouts without
photo recognition. US4 adds photo entry to this same editor.

---

## Phase 4: User Story 1 - Run a round and verify the winner (Priority: P1) — Playable MVP

**Goal** — Play a recoverable round with an auditable result and independent
history (FR-001 through FR-007, FR-018, FR-019).

**Independent test** — Use fixture A and B with the quickstart.md §3 decks.
Both finish on draw 17. B wins with 42 against 8. Verify reload, double taps,
cancellation and reopening the identical summary without starting a simulation.

### Tests for User Story 1

- [ ] T029 [P] [US1] Test the shared rules contract with invalid permutations, unique draws, 15 versus 16 marks, sole and simultaneous finishers, fresh tiebreaks in ID order and no post-win draws in `tests/unit/game.test.ts`.
- [ ] T030 [P] [US1] Test simultaneous starts, revision conflicts, deck restoration, final-write failure and retry, atomic completion, cancellation, snapshots and scoped history deletion in `tests/integration/rounds.test.ts`.
- [ ] T031 [P] [US1] Exercise both languages, switching during play without changing the next card, selection limits, resume, single activation, repeated keyboard input, double taps across five reloads, cancellation and the result drawer in `tests/e2e/rounds.spec.ts`. Seed deterministic active records only in the isolated test context for SC-002.
- [ ] T032 [P] [US1] Test switching languages inside an open history confirmation without changing captured IDs, immutable layouts after edits, empty history, declined deletion and confirmed single and bulk deletion that preserves rounds added after the prompt opened in `tests/e2e/round-history.spec.ts` for SC-006.

### Implementation for User Story 1

- [ ] T033 [US1] Implement uniform Fisher–Yates permutations and injectable bounded random draws in `src/domain/deck.ts`. Reject malformed input decks using the shared number validator.
- [ ] T034 [US1] Implement pure start, advance, mark derivation and first-completion detection across all participants in `src/domain/game.ts` per [data-model.md](data-model.md#shapes-and-validation) (`active.participants`, `active.drawn`, `active.remaining`, `rounds.finishers`). Expose one transition path for interactive and simulated play.
- [ ] T035 [US1] Resolve the winner and separate tiebreak assignments in `src/domain/finish.ts` per [data-model.md](data-model.md#shapes-and-validation) (`rounds.finishers`, `rounds.tiebreak`, `rounds.tiebreak.tableId`, `rounds.tiebreak.cardNumber`, `rounds.winnerId`). Connect it to `src/domain/game.ts` and run the deterministic rules suite.
- [ ] T036 [US1] Implement atomic start, resume and confirmed cancellation in `src/storage/activeRound.ts` per [data-model.md](data-model.md#stored-records) (`counters.key`, `counters.nextNumber`, `active.key`, `active.roundNumber`, `active.revision`, `active.startedAt`, `active.participants`, `active.drawn`, `active.remaining`).
- [ ] T037 [US1] Implement revision-checked draws and atomic transfer to history in `src/storage/commitDraw.ts` per [data-model.md](data-model.md#stored-records) (`active.revision`, `rounds.roundNumber`, `rounds.startedAt`, `rounds.finishedAt`, `rounds.participants`, `rounds.drawn`, `rounds.finishers`, `rounds.tiebreak`, `rounds.winnerId`). Retain pending randomness across retries of the same revision.
- [ ] T038 [P] [US1] Implement latest-first history reads. Capture round numbers for single or bulk deletion when the prompt opens and atomically delete only those still present in `src/storage/roundHistory.ts` following the [history lifecycle](data-model.md#lifecycle-and-consistency).
- [ ] T039 [P] [US1] Define round, summary, announcement and history messages in `src/i18n/en-US/rounds.json` and `src/i18n/es-MX/rounds.json`. Run `tests/unit/i18n.test.ts` and verify matching keys and placeholders before T040.
- [ ] T040 [US1] After T038 and T039, build the localized read-only drawer with ordered draws, snapshots, finisher assignments and winner in `src/features/rounds/RoundSummary.tsx`. Route the home page to Rounds and wire setup, table counts, Add table links, selection, resume and history in `src/app/page.tsx`, `src/app/rounds/page.tsx` and `src/components/Navigation.tsx`.
- [ ] T041 [US1] Connect the responsive deck, stable grid order, recent and complete draw lists, guarded touch/keyboard activation, commit feedback, retry, stale refresh, cancellation and completion drawer in `src/app/rounds/play/page.tsx` and `src/features/rounds/PlayRound.tsx` per [Draw](contracts/screens.md#cross-screen-behavior).
- [ ] T042 [US1] Wire reopening, snapshot count, confirmation, refresh after deletion, local storage notice and empty-state recovery in `src/app/rounds/history/page.tsx`. Run only the interactive round suites and quickstart.md §3, then record laptop and tablet evidence in `docs/validation/rounds.md`.

**Checkpoint** — From an empty profile, create two tables, play, reload and
reopen a finished result. No worker or provider access is needed.

---

## Phase 5: User Story 2 - Compare table designs over many rounds (Priority: P1)

**Goal** — Reuse the verified rules to compare fixed or sampled groups and
save summary statistics (FR-012 through FR-018).

**Independent test** — Inject the three quickstart.md §4 permutations with
A/B/C. Expect one round in each completion group, a mean of 44 draws, one win
each, tie counts of 2/2/1 and two A–B ties. Reopen a saved comparison after
editing a table. Interactive history must be unchanged.

### Tests for User Story 2

- [ ] T043 [P] [US2] Write tests for settings boundaries, repeatable sampling, group reset and larger eligible collections in `tests/unit/simulation.test.ts`. Define the SC-001 reference cases for verification in T051.
- [ ] T044 [P] [US2] Verify the three-round arithmetic, ties that also win, multi-way pairs, no ties, zero appearances, deterministic ranking and percentage formatting in `tests/unit/statistics.test.ts`.
- [ ] T045 [P] [US2] Test worker input validation, message shape, progress cadence, stale run IDs, terminal events, cleanup and interruption recovery in `tests/integration/simulation-worker.test.ts`.
- [ ] T046 [P] [US2] Test summary-only writes, failed-save retries, immutable original layouts and deletion limited to simulation IDs present when the prompt opened in `tests/integration/simulation-history.test.ts` for SC-006.
- [ ] T047 [P] [US2] Cover both modes in each language, switching mid-run without restart, localized history totals, setup errors, advancing completed/total, scrolling and focus changes before completion, unsaved navigation, save/reopen and deletion in `tests/e2e/simulations.spec.ts`. Include maximum-size runs and assert totals and unchanged round history for SC-003.

### Implementation for User Story 2

- [ ] T048 [US2] Define validated configuration, fixed snapshots and random pool selection in `src/domain/simulationSettings.ts` per [data-model.md](data-model.md#shapes-and-validation) (`simulations.settings.mode`, `simulations.settings.rounds`, `simulations.settings.groupSize`, `simulations.eligibleTables`) and [data-model.md](data-model.md#stored-records) (`simulations.settings`).
- [ ] T049 [P] [US2] Implement completion buckets and regular draw accumulation in `src/domain/drawStatistics.ts` per [data-model.md](data-model.md#summary-arithmetic) (`completionCounts.one`, `completionCounts.two`, `completionCounts.threeOrMore`, `regularDraws.min`, `regularDraws.sum`, `regularDraws.max`).
- [ ] T050 [P] [US2] Implement appearances, final wins, tied finishes and sparse unordered pair aggregation in `src/domain/tableStatistics.ts` per [data-model.md](data-model.md#summary-arithmetic) (`tableTotals.tableId`, `tableTotals.appearances`, `tableTotals.wins`, `tableTotals.ties`, `pairTotals.lowerId`, `pairTotals.higherId`, `pairTotals.count`).
- [ ] T051 [US2] Build the simulation loop in `src/domain/simulate.ts` using the shared game transitions, fresh permutations and partial shuffle sampling. Validate aggregate invariants and release individual results after accumulation. Once the runner exists, run T043 against the interactive fixtures per quickstart.md §4 and verify completing draws, all finishers, tiebreak cards and winners before aggregation (SC-001).
- [ ] T052 [US2] Define the message union in `src/workers/messages.ts` and implement a dedicated module worker in `src/workers/simulation.worker.ts` following the [worker contract](contracts/game-and-worker.md#dedicated-worker). Validate requests, throttle progress and emit one terminal event.
- [ ] T053 [P] [US2] Implement explicit summary saves, idempotent retries and reads. Snapshot simulation IDs at confirmation opening for single and bulk deletion and atomically delete only those still present in `src/storage/simulations.ts` per [data-model.md](data-model.md#stored-records) (`simulations.id`, `simulations.savedAt`, `simulations.settings`, `simulations.eligibleTables`, `simulations.completionCounts`, `simulations.regularDraws`, `simulations.tableTotals`, `simulations.pairTotals`).
- [ ] T054 [P] [US2] Add messages in `src/i18n/en-US/simulations.json` and `src/i18n/es-MX/simulations.json`. Translate worker codes and format results in the current language. Render settings, original layouts, completion percentages, draw statistics, table rates and ranked pairs with shared cards in `src/features/simulations/Results.tsx` using [summary arithmetic](data-model.md#summary-arithmetic). Handle unavailable rates, no ties and narrow screens.
- [ ] T055 [US2] Implement configuration, Add table recovery, snapshot capture, responsive completed/total progress, stale-message filtering, worker termination, retry, discard confirmation and explicit save in `src/app/simulations/page.tsx` and `src/features/simulations/useSimulation.ts`.
- [ ] T056 [US2] Wire list, reopen without recomputation, storage notice, captured count, confirmed single or bulk deletion and list refresh in `src/app/simulations/history/page.tsx`. Run the comparison suites and quickstart.md §4 on both device classes and record totals, progress, scrolling, keyboard response, elapsed time and memory in `docs/validation/simulations.md`. Require responsive interaction and progress. Treat elapsed time as benchmark data only.

**Checkpoint** — Fixed and random runs complete up to 100,000 rounds. A saved
comparison remains reproducible from the persisted summary without replay.

---

## Phase 6: User Story 4 - Prefill a table from a photo (Priority: P3)

**Goal** — Suggest a grid using a chosen photo while preserving manual review,
correction and explicit saving (FR-011, FR-019 and SC-005).

**Independent test** — From an empty collection, open photo prefill alongside
manual entry. Use mocked suggestions with an incorrect number and a blank.
Correct the draft and explicitly save. Verify manual entry without provider
access. Measure live accuracy separately in T072.

### Tests for User Story 4

- [ ] T057 [P] [US4] Mock provider responses in `tests/integration/prefill-route.test.ts` and verify the [photo contract](contracts/photo-prefill.md), including multipart limits, invalid images, origin checks, refusal, timeout, throttling, missing configuration and sanitized non-cacheable responses.
- [ ] T058 [P] [US4] Test printed-number priority, artwork fallback, uncertainty, duplicate positions, malformed output and provider request options in `tests/unit/recognition.test.ts` using synthetic responses in `tests/fixtures/recognition.ts`.
- [ ] T059 [P] [US4] Test both languages and a mid-request switch without another upload. Check localized errors, first-visit photo availability alongside manual entry, capture denial, upload, preview, disclosure, explicit analysis, replacement confirmation, late results, non-JSON errors, editable suggestions and absence of automatic saves in `tests/e2e/photo-prefill.spec.ts` with intercepted network responses.

### Implementation for User Story 4

- [ ] T060 [US4] Implement strict Zod success and error response schemas in `src/domain/prefill.ts` using the [response contract](contracts/photo-prefill.md#response) and [draft rules](data-model.md#shapes-and-validation). Preserve cell positions and reuse the editor validator.
- [ ] T061 [P] [US4] Implement browser orientation correction, resizing, metadata removal and JPEG size checks in `src/features/tables/preparePhoto.ts` per the [request contract](contracts/photo-prefill.md#request).
- [ ] T062 [P] [US4] Implement bounded multipart reading, origin validation, sharp decoding, dimension checks and metadata-free re-encoding in `src/server/validatePhoto.ts` per the same [request contract](contracts/photo-prefill.md#request).
- [ ] T063 [P] [US4] Implement the server-only Responses adapter in `src/server/recognizeTable.ts` and document empty credential settings in `.env.example`. Apply the [server adapter contract](contracts/photo-prefill.md#server-adapter) with printed-number priority, familiar artwork fallback and explicit uncertainty handling.
- [ ] T064 [US4] Implement the stateless Node POST handler in `src/app/api/tables/prefill/route.ts`. Connect validation and recognition, map all [error cases](contracts/photo-prefill.md#errors), disable caching and limit logs to request ID, duration and outcome.
- [ ] T065 [US4] Add `src/i18n/en-US/photos.json` and `src/i18n/es-MX/photos.json` for disclosures, suggestions and recoverable errors. Map codes to the current language, including delayed responses. Add camera/upload entry, preview, provider disclosure, explicit analysis, interruption handling, manual fallback and retry in `src/features/tables/PhotoPrefill.tsx`. Ignore obsolete responses and release image resources.
- [ ] T066 [US4] Offer optional photo entry alongside manual entry in both empty and populated states of `src/app/tables/page.tsx` and connect suggestions to `src/features/tables/TableEditor.tsx`. Confirm draft replacement, keep manual validation and require explicit save. Run mocked suites and record screen checks in `docs/validation/photos.md`. Reserve live evaluation for the configured preview.

**Checkpoint** — Manual entry still works without credentials. Mocked checks
establish the workflow. Live artwork recognition requires the separate device check below.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose** — Verify the complete operator journey and Vercel delivery conditions.

- [ ] T067 [P] Remove the temporary `src/app/design-review/page.tsx` review route, verify production navigation and add visual, keyboard, accessible name and announcement checks for every screen in both languages in `tests/e2e/accessibility.spec.ts` for FR-021 through FR-024.
- [ ] T068 [P] Verify immutable history across edits, deletes and both histories, origin-local persistence, stale tabs and simulated quota failures in `tests/e2e/recovery.spec.ts` for FR-018 through FR-020 and SC-006. For both histories open Delete all, add a record from another tab, confirm and verify the new record survives. Repeat with a captured record already removed and check the other history is unchanged.
- [ ] T069 [P] Document Vercel project settings, preview and production environment separation, provider cost controls, the photo route rate limit, rollback compatibility and the disabled-provider path from plan.md in `docs/deployment.md`. Keep credentials out of the repository.
- [ ] T070 Run the full quickstart.md command sequence, review English code, comments, tests, documentation, keys and commits, verify both UI catalogs and record typecheck, lint, Vitest, production build and Playwright results in `docs/validation/build.md`. Fix failures and rerun affected checks.
- [ ] T071 Configure an authorized Vercel preview following `docs/deployment.md`. Verify the route limit before enabling paid requests, test both unavailable and configured recognition over HTTPS, and record non-sensitive status and latency in `docs/validation/preview.md`.
- [ ] T072 [P] Evaluate assistive prefill on five consented real table photos in the tablet preview per quickstart.md §5 (SC-005). Record correct, incorrect and blank counts, per-photo and overall accuracy before correction and manual recovery in `docs/validation/photos.md`. Keep photos out of logs and reports. No MVP accuracy threshold applies.
- [ ] T073 [P] Repeat visual checks on implemented screens in both languages and run quickstart.md §§2–4 on laptop and tablet. Complete §7 (SC-007) and record the language matrix in `docs/validation/languages.md`. Verify progress and responsiveness and record simulation benchmarks without a time gate. Separately run the playable operator study from §6 (SC-004). Record screenshots, draw latency, operator outcomes, defects and retest results in `docs/validation/devices.md`.
- [ ] T074 Review all evidence against the constitution and quickstart.md §5 in `docs/validation/release.md`. After release approval, promote the validated build to the stable Vercel domain and verify same-origin data survival, separate preview storage and rollback compatibility. Leave unperformed checks open.

**Checkpoint** — Record actual outcomes. Missing hardware, participant sessions,
provider access or deployment authorization must remain visible in the release record.

---

## Dependencies & Execution Order

### Phase Dependencies

```text
Setup → Static design review → Browser foundation → US3 collection
                                                     ├─ US1 rounds → US2 simulations
                                                     └─ US4 photo prefill
US1 + US2 + US3 + US4 → Integration checks → Preview → Release checks
```

### User Story Dependencies

| Story | Required work | Independent verification |
| --- | --- | --- |
| US3 | T001–T017 | Fresh browser profile and local CRUD |
| US1 | US3 collection and selector | A/B fixture and two ordered decks |
| US2 | US3 snapshots and US1 shared rules through T035 | A/B/C fixtures with injected permutations, no interactive session |
| US4 | US3 editor and table validation | Intercepted responses and manual recovery, followed by the live preview check |

### Within Each User Story

Complete the test group before implementation. Build types and validators before
services, then connect screens and check recovery. Run the story's independent
test and record visual evidence before moving to the next milestone. Keep fixture
setup and provider mocks outside the production application.

### Parallel Opportunities

Only run a group after its listed prerequisite. Wait for every member before
the next dependent task. Run unmarked tasks in sequence within their phase.

| After | Tasks that can run together |
| --- | --- |
| T001 | T002, T003, T004 |
| T006 | T007, T008, T009 |
| T011 | T012, T013 |
| All four stories | T067, T068, T069 |
| T071 | T072, T073 |

## Parallel Example: User Story 3

After T017, run T018–T020 together. After T021, split card persistence (T022),
table persistence (T023) and snapshot helpers (T024) across separate files.

## Parallel Example: User Story 1

After T028, run T029–T032 together. After T037, implement the history store
(T038) and the two round message catalogs (T039) independently. Complete both
before starting the localized summary drawer and setup in T040.

## Parallel Example: User Story 2

After T035 and US3, run T043–T047 together with isolated fixtures. After T048,
split draw and table statistics (T049 and T050). After T052, work on the
summary repository and result view together (T053 and T054).

## Parallel Example: User Story 4

After T028, run T057–T059 together. After T060, split photo preparation (T061),
server image validation (T062) and the provider adapter (T063).

---

## Implementation Strategy

### MVP First

Complete T001–T042. In both languages demonstrate empty collection → two manually entered tables →
one round → reload → verified saved winner. Keep unimplemented navigation out
of the demo. This milestone does not require a paid provider or a deployment.

### Incremental Delivery

Follow with US2 to support the primary table comparison goal. Add US4 for faster
entry. Recheck earlier story scenarios at each increment. Run Phase 7 before release.

### Parallel Team Strategy

Keep one owner for the shared rules and storage schema. Once the collection
passes, photo work can proceed separately while the interactive path is built.
Start simulation work when the rules pass their fixtures. Coordinate shared
editor and navigation edits before combining branches.

## Requirement coverage

| Specification | Implementation and verification |
| --- | --- |
| FR-001, FR-002, FR-003 | T031, T040–T042 |
| FR-004, FR-005 | T029, T033–T035 |
| SC-001 | T043, T051, T056, T073 |
| FR-006, FR-007, SC-002 | T030–T032, T036–T042 |
| FR-008, FR-009, FR-010 | T015, T018–T028 |
| FR-011, SC-005 | T011, T057–T066, T072–T073 |
| FR-012, FR-013 | T043, T045, T047–T048, T051–T052, T055–T056, T073 |
| FR-014, FR-015, FR-016, SC-003 | T044, T047, T049–T051, T054, T056, T073 |
| FR-017, FR-018, SC-006 | T032, T037–T038, T040, T042, T046, T053–T056, T068 |
| FR-019, FR-020 | T009, T013–T017, T026–T027, T032, T038, T041–T042, T046, T053, T055–T056, T066, T068 |
| FR-021, FR-022 | T006–T011, T028, T042, T056, T066–T067, T073 |
| SC-004 | T073 |
| FR-023 | T006–T011, T013–T017, T020, T031–T032, T047, T059, T067, T073 |
| FR-024 | T006–T012, T016–T017, T020, T025–T027, T039–T042, T054–T056, T065–T067, T070 |
| SC-007 | T011–T013, T017, T020, T031–T032, T047, T059, T067, T070, T073 |

## Notes

Use the clarified spec over the original brief. Do not seed sample tables in
production. Keep application data in IndexedDB. Record evidence for each
completed gate and keep unverified work unchecked.
