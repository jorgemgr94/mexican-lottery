# Simulation validation

Reviewed December 17, 2026 against [quickstart §4](../../specs/001-validate-loteria-tables/quickstart.md#4-validate-comparisons) and the [worker contract](../../specs/001-validate-loteria-tables/contracts/game-and-worker.md).
Run `npm run dev` and open [Simulations](http://localhost:3000/simulations).

## Rules and saved results

The A/B check and all three A/B/C checks matched interactive play on the
completing card, draw count, complete finisher set, tiebreak assignments, and
winner. The A/B/C runs ended after 40, 44, and 48 draws. The summary showed one
round in each completion group, a mean of 44, one win per table, tie counts of
2/2/1, and pair counts of 2/1/1 for A–B, A–C, and B–C. The tests also covered
empty pair lists and unavailable rates for tables with zero appearances.

Browser checks switched English and Mexican Spanish while a worker reply was
held at intermediate progress. Focus moved with Tab in Chromium and Option+Tab
in WebKit. The eligible-table region scrolled before release, and the run ID,
progress, and settings stayed the same. Leaving an unsaved result opened
confirmation, and discarding it left history empty.

Saving stored one summary and its original table layouts. Reloading and reopening
after editing and deleting source tables preserved the snapshots and all metrics.
A second tab's late save survived a bulk deletion confirmation, even after its
language changed. Single deletion and bulk deletion left interactive round
history intact.

## Production benchmarks

The production builds ran in Playwright on an Apple Silicon MacBook Pro with
16 GiB RAM. Chromium 160 used 1366 × 768. WebKit 27.2 used 1024 × 768 and
landscape tablet touch emulation on the same host. Each elapsed time measures
one observed run from activating Run to visible results, including worker
startup and rendering.

| Layout | Mode | Eligible | Per round | Elapsed | Intermediate updates | Appearances | Summary JSON |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Laptop | Fixed | 3 | 3 | 0.913 s | 2 | 300,000 | 783 bytes |
| Laptop | Random | 3 | 2 | 0.844 s | 2 | 200,000 | 778 bytes |
| Laptop | Fixed | 54 | 54 | 1.630 s | 4 | 5,400,000 | 39,934 bytes |
| Laptop | Random | 54 | 54 | 1.647 s | 5 | 5,400,000 | 40,012 bytes |
| Tablet | Fixed | 3 | 3 | 0.867 s | 2 | 300,000 | 783 bytes |
| Tablet | Random | 3 | 2 | 0.850 s | 2 | 200,000 | 778 bytes |
| Tablet | Fixed | 54 | 54 | 1.617 s | 4 | 5,400,000 | 39,939 bytes |
| Tablet | Random | 54 | 54 | 2.176 s | 7 | 5,400,000 | 40,013 bytes |

Each benchmark produced 100,000 grouped completions and 100,000 wins.
Each comparison was saved, reloaded, and reopened, and all persisted metrics
matched. The interactive history fixture remained identical. At 54 tables,
the fixed and random modes both used all 54 eligible tables each round.
At 320 CSS px the results table scrolled within the reopened drawer.

Chromium exposed a coarse page JavaScript heap reading of 10,000,000 bytes
before, during the sampled progress updates, and after each run. That reading
covers the page's exposed heap measure, with worker heap outside its scope.
WebKit exposed no equivalent page metric. Summary JSON sizes above measure the
serialized results.

## Screenshots

| Layout | Fixed group | Random sampling |
| --- | --- | --- |
| Chromium laptop, English | [Results](simulation-screenshots/laptop-fixed-results-en-US.webp) | [Results](simulation-screenshots/laptop-random-results-en-US.webp) |
| WebKit touch-emulated landscape tablet, Mexican Spanish | [Results](simulation-screenshots/tablet-fixed-results-es-MX.webp) | [Results](simulation-screenshots/tablet-random-results-es-MX.webp) |

## Automated verification

Typecheck, lint, the production build, and all 43 Vitest tests passed.
The Playwright regression run passed 83 of 84 cases. After adding a wait for
navigation and the persisted language in the remaining test, all eight
simulation cases passed across Chromium laptop, WebKit laptop, and WebKit
tablet in landscape and portrait.
