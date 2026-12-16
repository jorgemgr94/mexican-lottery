# Screen contract

Use the [design system](../design-system.md) for every screen. The paths are
planned App Router destinations. Never put a photo, a shuffle or a saved
result in a URL. Load collections after mount. Keep loading distinct from an
empty database. English labels in this contract identify the corresponding
control in each language. Apply FR-023 and FR-024 to every destination.

## Language behavior

Follow the [switcher design](../design-system.md#language-switcher). Offer English
and Spanish in the header and inside the active modal or drawer. Default to
English when no valid [preference](../data-model.md#language-preference) exists.
Each tab reads the last successfully saved choice on open or reload. Other
open tabs keep their current language through navigation and focus changes.
Update the current view, page title, document language, focus announcements and
accessible labels immediately. Preserve the route, focus, scroll position, draft,
open prompt and its captured IDs. A language switch has no game side effects.

All app-owned text follows the selection, including errors, loading states,
photo disclosures and retry actions. Localize default card labels, dates, counts,
rates and plurals at display time. Keep card numbers, table IDs, user-entered
names and pictures intact. Show default and custom names consistently in the
gallery, picker and table editor. Never persist a translated default as a custom
name. Show delayed status updates in the current language.
If preference storage fails, show an accessible localized retry without
reverting the selection.

## Destinations

| Destination | Operator interaction and acceptance behavior | Requirements |
| --- | --- | --- |
| `/` | Open Rounds. When a saved game is active, offer Resume round before starting another. | FR-001, FR-006 |
| `/tables` | Start empty with Add table (US3). US4 adds capture and upload. Show saved IDs and grids. Offer edit and confirmed deletion. | FR-009, FR-011, FR-019 |
| `/tables/new`, `/tables/[id]` | Enter 16 numbers using a 4×4 grid and picker. Show missing or repeated cells and matching table ID for duplicate sets. Save explicitly. Keep invalid drafts editable. | FR-009–011 |
| `/cards` | List 54 cards. Open details to view or replace a picture and edit its name. Keep the number read-only. | FR-008 |
| `/rounds` | Select distinct tables by tapping rows in a scrollable list. Show count, limits and history link. Start with 2–54. | FR-001 |
| `/rounds/play` | Tables left, deck right on laptop and landscape tablet. Show marks, current card, last three, ordered draw list, drawn and remaining counts. Cancel requires confirmation. | FR-002–006 |
| `/rounds/history` | List latest first. Completion and reopening use the same drawer with number, participants, winning table, tied IDs and cards when applicable and ordered regular draws. | FR-007, FR-018–019 |
| `/simulations` | Choose fixed group or random sampling, group size and 1–100,000 whole rounds. Run, see progress, compare results, save explicitly or open previous summaries. | FR-012–017 |
| `/simulations/history` | Reopen the saved settings, original grids and totals without running the simulation again. No per-round details. | FR-017–019 |

## Cross-screen behavior

- **Setup** — With zero or one table, state how many more are needed and link
  to Add table from both start screens. An empty history links to its start
  screen. A missing ID offers a return to the corresponding list.
- **Draw** — Before play show “Ready to draw”, 0 drawn, 54 remaining and no
  recent cards. Activate through one button click path for touch and keyboard.
  Ignore repeat activations within 400 ms of the accepted activation, key repeat
  and further input while saving. After commit update marks and counts together.
  Announce the latest draw once. The finishing draw disables play immediately
  and opens the completed summary on commit. A stale tab must refresh before play.
- **Photos (US4)** — Use [photo prefill](photo-prefill.md). Preserve existing work
  until the operator agrees to replace a populated draft. Show a preview,
  disclosure and explicit recognition action. Require review in the same editor.
  Display unavailable capture, progress and retry states. Manual entry remains
  possible even when the provider fails.
- **Simulation progress** — Show completed and total rounds during execution.
  The count must never decrease. Keep scrolling and keyboard focus navigation
  responsive while work continues. Benchmark duration without a time limit.
- **Results** — Show the three completion groups, min/mean/max regular draws,
  appearances, wins and ties with rates, and ranked pairs with counts and
  shared numbers. Use [the summary arithmetic](../data-model.md). Never label a
  table unfair automatically. A no-ties result explains the empty pair list.
- **Safety and recovery** — Both histories support delete-one and delete-all
  with scope and count from the IDs captured when confirmation opens. Only
  delete those IDs still present on confirmation. A later addition survives
  even Delete all. Declining makes no change. Refresh the list after commit.
  Confirm discarding drafts or unsaved results. During a run explain that reloading
  discards progress. Storage errors retain the unsaved work and offer retry.
  Explain browser-local storage on first use and in history (FR-018–020).
- **Accessibility** — Apply FR-021–022 to every destination, including modals
  and the 54-card picker. Every action is reachable with Tab and operable with
  the keyboard. Preserve focus across updates and present errors next to fields.
