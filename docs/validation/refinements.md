# La Feria refinements

The round board no longer displays the ranking hint. Ranking still updates by
marked-card count after every draw. The navbar contains the sole language
selector, styled as a compact globe with EN and ES. Drawers leave that control
available, preserve drafts across language changes, contain keyboard focus in
the drawer and language control, and restore focus on dismissal. Nested
confirmations temporarily hide the underlying dialog from accessibility tools.

The table editor's continuous card chooser has no search field. Individual-cell
drawers retain search by number and name. The card library retains its search.
Fixed-group simulations offer select all, subject to the existing 54-table
limit. Random sampling continues to use the full saved pool.

An original SVG mark depicts a rooster on a fan of cards in the La Feria palette.
It replaces the rosette in the navbar, empty states and deck back. The app serves
an SVG browser icon and a 180-pixel Apple touch icon through Next metadata routes.

The speaker button beside Draw card enables browser speech synthesis. It starts
off each time the play screen mounts. Enabling it does not replay previous cards.
Enabling voice also initializes speech silently within the tap handler to satisfy
iPad WebKit gesture requirements. Only a successfully committed new draw is spoken. Double activations, failed
saves, retries, reloads and language changes do not produce duplicate speech.
Canonical Spanish names use es-MX and custom names use the current UI language.
While the name plays, Draw retains keyboard focus and ignores further presses
and taps. Muting cancels the current name and releases Draw immediately.
Leaving the screen cancels speech. A playback error or missing completion
event turns voice off so the operator can keep playing. The timeout is eight
seconds for standard names and allows more time for long custom names.
The winning card still triggers the celebration immediately, and View result
remains available during speech. Missing speech support leaves drawing available.

## Optional voice checks

All 32 cases in `tests/e2e/voice.spec.ts` passed against the production build
with mocked speech in Chromium and WebKit at 1366 × 768 and WebKit tablet
emulation at 1024 × 768 and 768 × 1024. The English and Spanish controls
kept rapid taps and key presses from advancing the deck during speech. Muting,
normal completion, asynchronous errors and a stalled browser all released
Draw. A late callback from a canceled name could not release the next draw.
The final card still showed the winner during speech. These checks cover
playback events and controls. The gesture-restricted speech mock also verifies
that enabling voice unlocks speech before the first asynchronous draw. The
32 production browser cases passed again. Physical iPad playback is unverified.

## Original refinement verification

- Typecheck, ESLint, production build and all 70 Vitest tests pass.
- Playwright covers 168 cases across Chromium laptop and WebKit laptop,
  landscape tablet and portrait tablet. The full production-build run passed
  161 cases and skipped the three existing synthetic-camera cases in WebKit.
  Four simulation-history cases timed out at an obsolete drawer-scoped language
  locator. After updating that locator to the navbar, all four passed in a
  targeted rerun (12.7 seconds). Final coverage is 165 passing cases and three
  expected skips, with no unresolved failures.
- Commands used were npm run typecheck, npm run lint, npm test, npm run build,
  PLAYWRIGHT_PRODUCTION=1 npx playwright test --workers=3 and then the same
  Playwright command with --last-failed.
- Existing suites cover collection persistence, bilingual drafts and photo
  requests, immutable results, captured deletion scope, deterministic rules,
  responsive layouts, keyboard operation and simulation recovery.
- New coverage checks the sole navbar selector during a card drawer, preserved
  drawer search, absent inline search, simulation bulk selection and app metadata.
- Speech is mocked deterministically to verify default off, single announcements,
  language changes without replay, reload, failed-save retry, unsupported APIs
  and synchronous audio failures. Audible quality and physical-device speech
  availability were not tested.

## Visual evidence

Screenshots in [refinements](refinements/) cover the play screen in English and
Spanish at 1366×768 Chromium laptop, 1024×768 WebKit landscape tablet and
768×1024 WebKit portrait tablet. Additional Spanish drawer screenshots show the
single navbar selector above the drawer. Tablet checks use browser emulation.
The compact selector has an explicit 44-pixel height and custom native-select
appearance after WebKit exposed its default 20-pixel popup height. The recent
history link reads View all / Ver todas to avoid overlapping the section heading;
its accessible name retains the draw count.

## Round celebration

The production build passed the English and Spanish finish checks in Chromium
and WebKit at 1366 × 768 and in emulated WebKit tablets at 1024 × 768 and
768 × 1024. The two-table fixture finished on draw 17 after a save retry.
Both tables turned gold and Table 2 won the tiebreak 42 to 8. The winner
and confetti were visible as soon as the draw count updated. A failed save
did not trigger confetti. The result drawer stayed closed. Opening the drawer manually and pressing
Escape restored focus to the result button. The single-winner fixture showed
Las Flores on draw 40 with reduced motion enabled and no confetti. A separate
26-table visual check covered the final card and highlighted boards at all
three sizes.

Repeat the finish checks after building with
`PLAYWRIGHT_PRODUCTION=1 npm run test:e2e -- tests/e2e/rounds.spec.ts -g "retries the final save|celebrates a single"`.

## Continuous round celebration

The celebration releases up to 240 pieces over 1.5 seconds and reduces to 80
after three seconds. The initial release spans 85% of the viewport height,
with replenishment across the upper 65% during the continuous phase. The canvas follows viewport resizing.
Lower gravity and downward starting velocities keep both
phases floating at a slower pace. Confetti recycles at a target of 30 frames per second until
results open or the operator leaves the play screen. The production round
finish checks passed in English and Spanish on Chromium and WebKit laptops
and both emulated tablet orientations. The tests observed the lighter phase
still present five seconds after the transition, dismissal on opening results,
and no confetti with reduced motion enabled.
