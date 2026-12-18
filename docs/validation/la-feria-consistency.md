# La Feria application consistency

Implemented from the approved proposals on 2026-12-17.

## Delivered modules

- Shared paper, green, terracotta and gold palette, typography, navigation,
  controls, dialogs and storage/recovery states across all routes.
- Illustrated first-use welcome with photo/manual entry and returning round setup.
- Upright table library, continuous manual card entry, search, undo, progress,
  explicit save and direct next steps after a successful save.
- Searchable correction picker and card library. Traditional names remain searchable
  after custom renaming. Restore original name requires an explicit save.
- Photo upload, local preview, explicit analysis, editable suggestions and a retained
  original photo during correction. Camera denial, retry, stale responses,
  replacement confirmation and bilingual behavior remain intact.
- La Feria simulation controls, selected modes, progress, unsaved state,
  comparison results and saved original layouts.
- Linked round/simulation history views with less prominent bulk deletion and
  visible save times. Records and deletion scopes remain independent.
- Wide round-result drawer with all simultaneous finishers, separate final
  tiebreak winner, illustrated tiebreak cards, numbered chronological draw
  illustrations and original upright layouts with final marks.
  The same result rendering applies to newly completed and saved rounds,
  including Round 7.

## Game behavior

No shuffle, completion or tiebreak rules changed. Interactive decks retain
Fisher–Yates with crypto.getRandomValues and rejection sampling. Simulations
retain the existing random sampler. Table overlaps are player choices.
Shared finishers are all shown, while the existing highest-card tiebreak still
selects one final winner. Ranking changes only the display order.

## Verification

- Typecheck, lint, production build and 67 Vitest tests pass.
- 133 Playwright cases pass across Chromium laptop, WebKit laptop and both
  WebKit tablet orientations. Three existing synthetic-camera checks are skipped
  on WebKit. The final full run has no failures.
- Six complete walkthroughs covered English and Spanish on laptop 1366×768,
  landscape tablet 1024×768 and portrait tablet 768×1024.
- Round 7's deterministic A/B snapshot was reviewed in all six layouts,
  including all 17 illustrated draws and both original layouts.
- New automated checks cover continuous entry, undo, language preservation,
  explicit save, search after renaming, name restoration, shared finishers
  and illustrated snapshots.
- Existing checks cover double activation, key repeats, draw-17 completion,
  42-to-8 tiebreak, retry, cancellation, persistence, deletion scope,
  storage isolation, accessibility and 100,000-round simulations.

Screenshots and layout measurements are in [feria-consistency](feria-consistency/).
Examples include [welcome](feria-consistency/laptop-en-entry.jpg),
[editor](feria-consistency/laptop-en-editor.jpg),
[photo review](feria-consistency/portrait-es-review.jpg),
[result](feria-consistency/laptop-en-US-round7-result.jpg),
[ordered cards](feria-consistency/laptop-en-US-round7-draws.jpg) and
[original layouts](feria-consistency/laptop-en-US-round7-layouts.jpg).

Tablet checks used touch emulation. Photo recognition used mocked provider calls.
Existing storage is preserved without a migration.
