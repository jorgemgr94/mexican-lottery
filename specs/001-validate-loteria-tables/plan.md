# Implementation Plan: Lotería 4×4 Table Validation

**Branch** `001-validate-loteria-tables` | **Date** 2026-12-16 | **Spec** [spec.md](spec.md)

Spec Kit resolved the feature identifier above. The Git checkout at planning
time is `main`. The five decisions in the specification's Clarifications section
take precedence over the original brief.

## Summary

**Define the [design system](design-system.md) first in English and Spanish.** Review the
[visual reference](design-board.svg) and the full set of component states on
laptop and tablet before connecting application behavior. The first usable path
is an empty collection → two valid tables → one interactive round → a saved result.

Build one Next.js application for one operator. IndexedDB owns the collection,
active round and separate histories. One TypeScript rules module powers
interactive draws and a browser worker for simulations. Only optional photo
recognition uses a server route. Deploy to Vercel with no external database.

## Technical Context

| Area | Planned choice |
| --- | --- |
| Language/Version | Strict TypeScript 5.9, Node.js 24.x and npm. Pin compatible patched versions and commit the lockfile during implementation. |
| Primary Dependencies | Next.js 16 App Router, React 19, CSS Modules, idb, Zod for boundary validation, sharp for server image validation and OpenAI SDK for optional recognition |
| Storage | IndexedDB v1 per origin. Local image Blobs, immutable historical layouts and simulation summaries. No accounts, remote persistence or server file store. |
| Testing | Vitest, fake-indexeddb, Playwright Chromium and WebKit, physical tablet and laptop checks, labeled photos and operator review |
| Target Platform | Responsive laptop and tablet browser application over HTTPS on Vercel. Verify current Chrome and Safari, including physical iPad Safari. |
| Project Type | Single web application with one stateless server route |
| Performance Goals | One committed draw per double tap. Keep input responsive at 100,000 rounds. Show advancing progress and keep scrolling and keyboard focus responsive during runs. Benchmark simulations on both device classes without a time gate. The separate draw latency profiling target is under 200 ms p95. |
| Constraints | English code, tests, docs and commits. English and Spanish UI. 44 × 44 CSS px targets. Consent before sending photos. Manual entry remains usable without provider access. No multiplayer or live synchronization. |
| Scale/Scope | One active round, 54 deck numbers, 16 cells per table, 2–54 participants and 1–100,000 rounds per simulation. The local collection may exceed 54 tables. |

The [research decisions](research.md) cover dependencies and alternatives.
Record measured performance during implementation.

## Constitution Check

[Constitution v2.0.0](../../.specify/memory/constitution.md). Both reviews
evaluate design compliance. Implementation evidence is required before release.

| Gate | Before research | After design and verification method |
| --- | --- | --- |
| I. TypeScript and Next.js | Pass. Single typed application. | Pass. Typed snapshots, worker messages and route contracts. Run strict checking and a production build. |
| II. Shared game rules | Pass. One module for both modes. | Pass. Check interactive fixtures first. Compare identical deck orders and all finishers under SC-001 once T051 implements simulations. |
| III. Automated tests | Pass. Require reproducible rule cases. | Pass. Fixed tie fixtures, 15/16 boundary, unique draws, pair counts and regression cases in the quickstart. |
| IV. Usability | Pass. Design system comes first. | Pass. Review static states in T011. Verify double taps, grayscale marks and confirmations on live screens. Run SC-004 separately on playable rounds in T073. |
| V. English development and bilingual UI | Pass. English project artifacts and two UI languages. | Pass. Verify matching catalogs, switcher behavior and persistence under SC-007. Review all screens and accessible messages in both languages. |
| Local data and services | Pass. Browser persistence and server-only credentials. | Pass. Verify snapshot durability, photo disclosure and review, no automatic saves, and SC-006 after edits and deletions. |
| Review workflow | Pass. Evidence required for changed behavior. | Pass. Record type checks, tests, layouts, interaction states and defects using the validation guide. |

No constitutional exceptions are needed. A failed implementation gate blocks
completion until corrected.

## Project Structure

### Documentation (this feature)

```text
specs/001-validate-loteria-tables/
├── spec.md
├── checklists/requirements.md
├── plan.md
├── design-system.md
├── design-board.svg
├── research.md
├── data-model.md
├── contracts/
│   ├── screens.md
│   ├── game-and-worker.md
│   └── photo-prefill.md
└── quickstart.md
```

### Source Code (repository root)

Proposed application layout for implementation.

```text
src/
├── app/
│   ├── layout.tsx
│   ├── page.tsx
│   ├── rounds/
│   ├── cards/
│   ├── tables/
│   ├── simulations/
│   └── api/tables/prefill/route.ts
├── styles/tokens.css
├── i18n/                       # Language provider, message catalogs and formatters
├── components/                 # Shared UI, card, grid, picker, drawer and dialog
├── features/                   # Client controllers for the four destinations
├── domain/                     # Rules, validation, permutations and aggregation
├── storage/                    # IndexedDB schema, transactions and upgrades
├── workers/simulation.worker.ts
└── server/                     # Server-only image and provider adapters
tests/
├── fixtures/                   # Deterministic decks, grids and recognition cases
├── unit/
├── integration/
└── e2e/
```

The rules depend only on typed inputs. The worker imports the rules without
browser storage or UI dependencies. Client controllers commit state after
transactions succeed. The photo route has no access to local game data.

## Interface language across all stories

Use a single application tree and stable URLs. The shared layout owns the language
provider and [language selector](design-system.md#language-switcher). Keep game
controllers, drafts, confirmation snapshots and workers mounted on a language
change. The selector is also available inside modal focus boundaries.

- Bundle matching English-keyed catalogs for US English (`en-US`) and Mexican
  Spanish (`es-MX`). Use complete translated messages with named values and
  plural forms. Use built-in Intl formatters for dates, numbers and percentages
  with the agreed display precision. No translation service or extra route.
- Render a neutral loading shell while reading the [preference](data-model.md#language-preference)
  after mount. Default to English on first use or an unsupported value. Keep
  the selector usable if storage fails. Apply changes immediately, update page
  title and document language, then persist the latest choice in IndexedDB.
  Read the saved choice once per page load. Keep the active language in each
  tab across navigation and focus changes. Only explicit selections and retries
  write to the shared record. The last successful commit wins for new tabs and
  reloads. Failed saves leave the shared preference intact.
- Translate status and error codes at display time, including delayed worker
  and photo results. Keep API contracts, logs, numerical values, rule inputs,
  snapshot IDs and custom card names independent of language. Derive generic
  labels at render time. Test an untouched and a renamed card side by side
  across both language switches and reload. Never resubmit a photo on a switch.
- Test matching message keys and placeholders, both languages in every story,
  persistence, focus, and unchanged work during a switch. Include both languages
  in every visual review. Keep the five-photo sample and operator study sizes
  defined in the [quickstart](quickstart.md).

## Design and delivery sequence

1. **Design system and screen review** — Implement tokens and accessible primitives
   first. Render the [screen contract](contracts/screens.md) with static fixtures,
   including the language selector, reference round, empty editor, conflict,
   error and result states in both languages.
   Check layout and component interactions before wiring live data. Reserve the
   first-time operator study for the playable round.
2. **Collection and storage** — Establish the [data model](data-model.md).
   Persist the language choice. Support generic cards, custom images, zero initial
   tables, manual entry and unique card sets. Exercise failed writes and
   independent snapshots.
3. **Game and history** — Develop the [rules](contracts/game-and-worker.md)
   with deterministic tests alongside each rule. Define and validate both
   round message catalogs in T039 before building the summary drawer in T040.
   Connect single-draw input, reload recovery, tiebreaks, atomic completion
   and history deletion.
   Both histories capture the selected IDs when confirmation opens and delete
   only those IDs still present, preserving records added later.
4. **Simulations** — Reuse the engine in a dedicated browser worker. Compare
   simulated and interactive results on identical fixtures once the runner exists.
   Verify the 100,000-round boundary, responsive controls, visible progress
   and summary-only storage. Record timing as a benchmark.
5. **Photo assistance** — Add the [POST contract](contracts/photo-prefill.md)
   to the existing manual editor in US4. Preserve operator review and manual
   correction. Measure accuracy before correction on five consented real table
   photos. The MVP has no minimum recognition accuracy.
6. **Vercel release validation** — Use [quickstart.md](quickstart.md) to verify
   device behavior, build results and persistence before promotion.

## Vercel deployment design

Use the Next.js preset and Node 24.x at the repository root. Serve the same
origin for pages and the photo route. Use a stable production hostname to keep
IndexedDB accessible across releases. Preview origins have separate storage.
Avoid a static export, database integration, hosted file store or scheduled job.

Keep `OPENAI_API_KEY` and `OPENAI_VISION_MODEL` server-only. The proposed
provider is an implementation choice. Verify model availability and costs,
and record the five-photo benchmark before enabling it in production. Scope
credentials to trusted deployments. Apply the proposed initial Vercel Firewall
limit of ten POSTs per minute per client IP on `/api/tables/prefill`. Review
shared-network impact.
If paid calls cannot be bounded, keep recognition disabled until the deployment
is configured and report the missing live validation. No secret is required
for core gameplay or simulation.

Use preview checks before promotion. Monitor route status, latency and provider
errors without recording images or game data. Verify rollback compatibility
with IndexedDB migrations. A server rollback cannot undo browser data changes.
