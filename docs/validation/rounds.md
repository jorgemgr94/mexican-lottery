# Interactive round validation

Reviewed December 16, 2026 against [quickstart §3](../../specs/001-validate-loteria-tables/quickstart.md#3-verify-interactive-play-and-recovery)
and the [round screen contract](../../specs/001-validate-loteria-tables/contracts/screens.md).
Run `npm run dev` and open [Rounds](http://localhost:3000/rounds).

## Laptop and tablet evidence

| Browser and layout | Evidence |
| --- | --- |
| Chromium laptop, 1366 × 768, English | [Play after 16 draws](rounds-screenshots/laptop-play-en-US.webp), [result on draw 17](rounds-screenshots/laptop-result-en-US.webp), [history](rounds-screenshots/laptop-history-en-US.webp) |
| WebKit landscape tablet, 1024 × 768 touch emulation, Mexican Spanish | [Play after 16 draws](rounds-screenshots/tablet-landscape-play-es-MX.webp), [result on draw 17](rounds-screenshots/tablet-landscape-result-es-MX.webp) |

Both production smoke runs started from a clean profile, created tables A and B
through the editor, selected them, started a round, drew a card, and reloaded.
The deterministic review then positioned each isolated active round before the
completing draw. Both grids had 15 marks. The next regular draw, card 16, marked
both grids and opened the same result drawer used by history. Table 1 drew
tiebreak card 8 and Table 2 won with 42. The snapshots and the 17 regular draws
were visible separately from the tiebreak cards.

## Verification

- Round setup required two tables and capped selection at 54 even with a larger
  collection. A normal start offered Resume. A second tab attempting a stale
  draw was required to refresh, and refresh showed the latest committed count.
- The quickstart's 20 double activations used roughly 100 ms between activations
  and at least 500 ms between pairs, with five reloads. The counts were 20 drawn
  and 34 remaining. The recent list showed 37, 38, 39, and the ordered drawer
  matched the stored sequence. The next card was 1. Switching languages preserved
  the deck. Holding Enter in either language advanced once.
- A failed final write kept the last active revision and an empty history. Retry
  reused the tiebreak and recorded one completed result. Declining cancellation
  preserved play, while confirming cancellation removed the active round.
- Reopening history after reordering Table 1 and deleting Table 2 kept both
  original grid layouts and the same winner. Single deletion required
  confirmation. The bulk confirmation kept its captured count through a
  language switch and preserved a round added in another tab after it opened.
- Current-card counts, localized labels, non-color check marks, and the primary
  draw action were visible on laptop and landscape tablet. History and its
  summary drawer fit at 320 CSS px. The tablet browser checks used touch emulation.

All 33 Vitest tests, 20 interactive Playwright checks, and 44 related shell,
storage, language, and design Playwright checks passed. Typecheck, lint, and
the production build passed.
