# Validation quickstart

This is the runbook for the planned application. The repository currently contains
specifications and design artifacts. Run the commands after implementation
provides the package manifest, lockfile, scripts and test fixtures.

## Prerequisites and setup

Use Node.js 24.x, npm, an IndexedDB-enabled browser, a laptop and a touch tablet.
Run from the repository root. Use a fresh browser profile for destructive tests.
Reserve the production origin for real records.

```sh
npm ci
npx playwright install chromium webkit
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
npm run dev
```

The planned scripts run strict TypeScript checking, ESLint, Vitest in run-once
mode, the production Next.js build and Playwright with its own managed server.
Stop other local servers on the test port first. Open <http://localhost:3000>
after starting development. Tests use deterministic photo responses and require
no external credentials. For a separate live evaluation, set `OPENAI_API_KEY`
and `OPENAI_VISION_MODEL` in untracked `.env.local`, restart and use consented
photos only. Keep the API key server-only. Manual entry must work without it.

## 1. Review static components

Read the [visual sheet](design-board.svg), [tokens](design-system.md) and
[screen contract](contracts/screens.md). Review the static components before
feature work using fixtures for each state in both English and Spanish.
Check the header and modal selectors at 1366 × 768, 1024 × 768
landscape and 768 × 1024 portrait. Check keyboard navigation, readable zoom,
44 × 44 minimum targets, contrast, grayscale marks, focus return, reduced motion,
empty/loading/error states and recovery. Log browser, device, screen, state,
actions, language, expected and observed outcomes and screenshots. Fix failures before
sign-off. Repeat the visual checks as each live screen becomes available.
The operator study in §6 requires a playable round and runs separately.

## 2. Build a collection from scratch

Verify zero tables, manual entry and 54 generic cards.
Update card 7's name and picture, reload and check its number. Enter these
fixtures in order in a fresh profile. A, B and C denote the assigned table IDs.

| Table | Row 1 | Row 2 | Row 3 | Row 4 |
| --- | --- | --- | --- | --- |
| A | 1 2 3 4 | 5 6 7 8 | 9 10 11 12 | 13 14 15 16 |
| B | 1 2 3 4 | 5 6 7 8 | 9 10 11 12 | 13 14 17 16 |
| C | 1 2 3 4 | 5 6 7 8 | 9 10 11 12 | 13 18 19 16 |

Reject a blank, a repeated cell, 55 and a reversed copy of A. The duplicate
warning identifies A. Reordering A itself succeeds. Restore the reference
order. Confirm that cancelling a deletion leaves the collection unchanged.

## 3. Verify interactive play and recovery

Check that the round setup explains the minimum with zero or one table and
allows starting with A and B. Use the test harness to inject the following
deck prefixes. Append every unused card in ascending order to make a full
permutation. Assign tiebreak cards in ascending table ID order. Manual UI
review uses ordinary shuffled decks.

- A and B, regular 1–15 then 17 then 16, tiebreak 8 then 42. Expect two
  finishers on draw 17 and B winning. Reopen the drawer from history and
  verify the ordered regular draws, tied IDs, separate tiebreak cards and winner.
- A and B, regular 20–39 first. Double tap 20 times with 100 ms between taps
  in each pair and at least 500 ms between pairs after saving. Reload after
  every fourth pair. Expect exactly 20 draws, 34 remaining, latest three
  37, 38, 39 and the same next card after reload (SC-002).
- Fail a write on the final draw, retry and verify one completed record and
  no active copy. Attempt simultaneous actions from stale tabs. Only the first
  committed revision advances play. Decline a cancellation, then confirm it
  on an unfinished game. No completed record is added.

## 4. Validate comparisons

Once T051 implements the simulation engine, replay the completed A/B fixture
from §3 and the three A/B/C cases below in interactive and simulated play
with matching regular and tiebreak orders. Compare the completing draw,
all finishers, tiebreak cards and winner before aggregation
(SC-001, [rules contract](contracts/game-and-worker.md)).

Verify the simulation setup explains the minimum with zero or one table.
Use all three fixtures and these deterministic regular draw prefixes for SC-003.
Ranges include both endpoints. The last regular draw is 16 in every row.

| Prefix | Draws | Finishers | Tiebreak cards | Winner |
| --- | --- | --- | --- | --- |
| 1–15, 20–43, 16 | 40 | A | None | A |
| 1–15, 17, 20–46, 16 | 44 | A and B | 8, 42 | B |
| 1–15, 17–19, 20–48, 16 | 48 | A, B and C | 8, 42, 54 | C |

Expect each completion group at one third, draw min/mean/max of 40/44/48,
one win each, ties of 2/2/1 and pair counts AB 2, AC 1, BC 1. AB shares
1–14 and 16. Check no ties and zero appearances separately.

Reject 0, fractional and 100,001 rounds. Accept 1 and 100,000. On laptop and
tablet run 100,000 rounds with all three fixed, then two sampled from three.
Require 100,000 total wins and grouped completions per run, and 300,000 then
200,000 appearances. Repeat with a generated test collection of 54 unique tables
at maximum participation. Save, reload and compare every metric. Inspect the
[records](data-model.md) for summary-only storage and unchanged round history.

During a long run, verify that completed/total updates without going backward,
scroll the page and move focus using Tab. Both interactions must take effect
before completion. For deterministic UI tests, hold the worker between progress
events and release it after checking interaction. Also benchmark real runs during
implementation. Record device, browser, group size, mode, elapsed time and
available memory measurements. Frozen controls or missing progress fail the
check. Elapsed time alone never fails it.

## 5. Test prefill, persistence and deployment

Use separate profiles for the empty collection and saved-history checks.
Complete the playable study in §6 before production promotion.

- For US4, open [photo prefill](contracts/photo-prefill.md) from an empty
  collection. With mocked responses, check placement, blanks, duplicates,
  manual correction, explicit saving and recovery from camera denial, timeout,
  413, 429 and service failure. No suggestion may save automatically (SC-005).
- In the configured HTTPS preview, use five consented real table photos on a
  tablet. Label all 16 positions on each physical table independently before
  analysis. Include readable numbers, a covered number with visible artwork
  and an obscured cell across the sample. Compare the first unedited result
  for each photo to its labels. Record correct, incorrect and blank counts
  per photo, accuracy as correct / 16 and overall accuracy as total correct / 80.
  Count blanks as misses and a completed no-grid response as 16 blanks. Report
  transport or configuration failures separately and retry them to complete
  the five-photo sample. Record aggregate and per-photo counts without images
  in `docs/validation/photos.md`. No accuracy threshold applies to the MVP.
- Edit and delete A. Confirm saved layouts, outcomes and summaries remain
  unchanged (SC-006). Test quota failure and retry. Decline then confirm
  deletion of one and all records within each separate history. For each
  history, open Delete all for two records, add a third in a second tab, then
  confirm. Only the third must remain. Repeat with one original already removed
  in the other tab. Check that the other history is unchanged. Delete the last
  table and reload. No sample data returns.
- For deployment validation, configure Vercel with the Next.js preset, root
  directory at the repository root, Node 24.x, npm lockfile and the production
  build above. Use separate Preview and Production provider settings. Enable
  the route limit in the [plan](plan.md) before paid traffic. Run the preview
  smoke checks on a laptop and physical tablet over HTTPS. Confirm only the
  selected photo goes to the recognition route and no credential reaches the
  client. Test a configured and an unconfigured preview.
- After release approval, use a stable production domain. Verify existing
  records survive a same-origin deployment and a clean preview cannot see
  production records. A rollback must support the deployed storage schema.
  Never clear operator data to recover a deployment.

## 6. Test usability in a playable round

Run SC-004 after interactive play is working. Recruit five first-time operators
per layout from §1. Include both language preferences within each five-person
sample and record the language used. Prepare a round with A and B and one card drawn. Start
timing when each operator first sees the play screen. At least four of five
on each layout must identify the current card and next action within five
seconds, finish unaided and explain who won. Record outcomes by layout in
`docs/validation/devices.md`. Keep this study separate from the static review.

## 7. Verify both languages

For SC-007, run the applicable checks as each story becomes available. Complete
the full matrix on laptop and tablet. Use controlled recognition responses for
these checks. The five real photos in §5 form a single separate evaluation.

1. On a clean origin, verify English. Switch to Spanish by keyboard, navigate,
   reload and reopen. Confirm Spanish persists. Switch back by touch and repeat.
   Test an unsupported preference and a failed write with retry.
   Open tabs A and B in English on the same origin. Save Spanish in A.
   Focus B and navigate within the app. B must stay in English. Reload B
   and verify Spanish. Save English in B. A must remain in Spanish. Force
   a failed Spanish save in B and verify a fresh tab still opens in English.
   Reload A and verify English. Retry B's save and verify Spanish on reload.
2. Compare both catalogs for missing keys, empty values and mismatched named
   parameters. Check singular and plural counts, dates, percentages, page
   titles, document language, accessible names, announcements and error text.
   Review both languages for untranslated text, clipping and lost focus.
3. Name card 7 “Blue Moon” and leave card 8 untouched. In the gallery and
   picker, compare both labels in English, switch to Spanish, reload, then
   switch back to English. Card 8 must use the matching default each time.
   Card 7 must always read “Blue Moon”. Verify numbers and images remain
   unchanged. Separately switch mid-edit and during photo analysis without
   reloading. Preserve the draft and in-flight request. Check localized
   delayed errors, retry and correction without an automatic save.
4. Switch mid-round. Confirm identical participants, drawn and remaining
   cards, marks and next draw. Switch during a simulation. Check continuing
   progress, the same run and unchanged numeric results in both histories.
5. Switch inside a confirmation, add a record in another tab and confirm.
   Verify only the captured records were removed and the language preference
   survives. Repeat for both histories and check dismissal separately.

Record each language, device and outcome in `docs/validation/languages.md`.
