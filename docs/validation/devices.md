# Release candidate device evidence

The local screen pass used an Apple Silicon MacBook Pro with Chromium and
WebKit. Both tablet sizes used WebKit touch emulation on that host. The two
languages were exercised on each browser profile.

| Layout | Viewport | English capture | Spanish capture |
| --- | --- | --- | --- |
| Chromium laptop | 1366 × 768 | [Playing a round](release-screenshots/chromium-laptop-en-US-play.jpg) | [Saved comparisons](release-screenshots/chromium-laptop-es-MX-history.jpg) |
| WebKit tablet landscape | 1024 × 768 | [Saved comparisons](release-screenshots/webkit-tablet-landscape-en-US-history.jpg) | [Playing a round](release-screenshots/webkit-tablet-landscape-es-MX-play.jpg) |
| WebKit tablet portrait | 768 × 1024 | [Playing a round](release-screenshots/webkit-tablet-portrait-en-US-play.jpg) | [Saved comparisons](release-screenshots/webkit-tablet-portrait-es-MX-history.jpg) |

The screen matrix verified localized headings and accessible targets on the
round setup, active round, round history, table list, table creation, photo
entry, saved table editor, card library, simulation setup, and simulation
history. It also verified 44 × 44 CSS px targets on the sampled screens,
including the clickable label for each simulation radio. At 683 and 320 CSS px
the manual editor reflowed without horizontal page overflow. Skip navigation,
focus restoration, keyboard dialog containment, live progress and error regions,
reduced motion, and marks with visible check symbols were exercised.
Measured text contrasts were 12.84:1 for body text, 5.91:1 for muted text,
8.10:1 for the primary action, 6.93:1 for a marked card, and 6.90:1 for errors.

One keyboard draw from activation to a visible live-status update measured
44 ms in Chromium laptop, 115 ms in WebKit laptop, 33 ms in emulated tablet
landscape, and 70 ms in emulated tablet portrait. These are local automated
observations and include browser-test polling.

The collection tests covered a fresh deck, card customization and reload,
layout validation, editing, deletion and a stale editor. The interactive tests
covered duplicate input, draw order, deterministic tiebreak, retry, reload and
saved results. The simulation tests covered deterministic parity, advancing
progress, both modes, translated results and scoped history recovery.
[Collection evidence](collection.md), [round evidence](rounds.md),
[simulation evidence](simulations.md), [language matrix](languages.md).

## Defects and retests

Removed the development navigation entry and verified the temporary route
returns 404. Gave the card library, manual editor and photo entry distinct
translated browser titles. The external photo policy link now has a full-height
touch target. Rechecked focus and sizing on the implemented routes.

## Production simulation rerun

The production build completed 100,000 rounds per scenario. Each run reported
intermediate progress and reopened with identical saved results. Interactive
history stayed intact. Elapsed time covers start through rendered results.

| Layout | Mode | Eligible | Per round | Seconds | Progress updates |
| --- | --- | ---: | ---: | ---: | ---: |
| Chromium laptop | Fixed | 3 | 3 | 0.878 | 2 |
| Chromium laptop | Random | 3 | 2 | 0.906 | 3 |
| Chromium laptop | Fixed | 54 | 54 | 2.436 | 6 |
| Chromium laptop | Random | 54 | 54 | 2.364 | 7 |
| WebKit emulated tablet | Fixed | 3 | 3 | 1.418 | 3 |
| WebKit emulated tablet | Random | 3 | 2 | 0.855 | 2 |
| WebKit emulated tablet | Fixed | 54 | 54 | 1.683 | 4 |
| WebKit emulated tablet | Random | 54 | 54 | 2.125 | 6 |

The controlled worker test also verified keyboard focus and scrolling while strictly
between progress and completion. Timing was recorded without an acceptance cutoff.

## Physical tablet and operator study

T073 stays open for the physical tablet checks and the playable operator study.
The local results above are automated and do not include participant outcomes.
The study requires five first-time operators per layout, both language
preferences in each sample, and independent recording of the five-second task,
unaided finish, and winner explanation.
[Operator study protocol](../../specs/001-validate-loteria-tables/quickstart.md#6-test-usability-in-a-playable-round).
