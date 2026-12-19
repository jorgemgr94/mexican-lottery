# La Feria design reference

The operator should be able to call the next card, see who is closest to
winning and check a recent draw without losing their place. Use this page
for current design decisions. The [original design](../../specs/001-validate-loteria-tables/design-system.md)
records an earlier iteration with different colors, ordering and language controls.

[Laptop](../validation/refinements/laptop-en-US.png) ·
[Landscape tablet](../validation/refinements/tablet-landscape-es-MX.png) ·
[Portrait tablet](../validation/refinements/tablet-portrait-en-US.png) ·
[Card picker](../validation/refinements/tablet-portrait-drawer-es-MX.png)

## Shared decisions

- Reuse [the CSS tokens](../../src/styles/tokens.css) and shared controls.
  Warm paper frames the content. Use green ink, terracotta accents, gold for
  drawing, serif headings and readable sans-serif controls. Keep the rooster
  and illustrated deck consistent across modules.
- Keep one globe and EN/ES selector in the navbar, usable while a drawer is
  open. Preserve drafts, active runs, pending requests and confirmation scope.
  Escape dismisses the top dialog. Restore focus to its opener.
- Make each touch target at least 44 × 44 CSS pixels. Show a visible focus
  indicator. Use a textured green gradient across marked card illustrations, with the number remaining readable and the marked state announced in text. Check contrast, keyboard use,
  zoom, reduced motion and longer Spanish labels.

## What each screen must make easy

| Screen | Operator task and interaction |
| --- | --- |
| Rounds | Select or deselect by clicking/tapping anywhere on a table card. Use a compact serif table name, small circular check indicator and green selected surface. Select the 26 starter tables in one action or resume existing play. Keep the primary action visible. Remove the storage footer from setup and live play. Keep storage guidance in history and show recovery notices when needed. |
| Live board | Keep 3:5 upright tables at least 160 px wide. Fit columns to available space and scroll continuously. Rank by marked count after a saved draw, then table number. Keep the leading tables visible. |
| Deck | Keep Draw stationary at the right on wide screens. In portrait keep it reachable below the boards. Reserve the card area, show the latest three and offer full chronological history. Start voice off. With voice enabled, disable Draw while the card name plays. Muting releases Draw immediately. |
| Round finish | Show the final card, marks and winner together as soon as the draw saves. Frame all finishers in gold and crown the winner. Start confetti with a full burst, then let a lighter shower continue until the operator opens results or leaves the round. Respect reduced motion. Open the result drawer only on request. |
| Tables and cards | Use continuous card entry with undo. Keep search in the individual-cell drawer and card library. Keep card numbers and illustrations fixed while names remain editable. |
| Photo entry | Preview locally, analyze explicitly, review uncertain cells, confirm draft replacement and save explicitly. Keep manual entry available after failure. |
| Simulations | Use the same selectable table cards and offer select all for a fixed group within the 54-table limit. Random sampling uses the full pool. Keep progress, cancellation and unsaved results clear. |
| History and results | Show every simultaneous finisher and identify the tiebreak winner separately. Preserve illustrated draw order and starting layouts. Confirm the precise deletion scope and keep the two histories separate. |

## Review a change

Exercise the affected journey in English and Spanish at 1366 × 768, 1024 × 768
and 768 × 1024. For board changes try 2, 26 or 27, and 54 tables. With 27,
expect five columns on laptop and four in tablet landscape. Include empty,
busy, failed and recovered states where applicable. Record what changed, the
fixture and device, the observed result, and a screenshot or reproducible
check. Update this reference when a new decision supersedes one here.

See [gameplay criteria](../../specs/003-la-feria-gameplay/spec.md),
[module review](../validation/la-feria-consistency.md) and
[latest control checks](../validation/refinements.md).
