# Lotería 4x4: table validation

## Goal
Locally simulate a physical Mexican lotería game and measure whether the designed tables are viable: minimize rounds where several tables win at once and detect “loaded” tables.

## Concepts
- **Card:** one of the 54 figures in the deck, identified from 1 to 54. The project uses a generic picture for each number.
- **Table:** 4x4 grid with 16 distinct cards and a consecutive ID. The collection starts empty. Operators enter their physical layouts in Module 2.
- **Round:** one game.

## Rules
- A table is complete when all 16 of its cards have been drawn.
- A card is drawn only once per round.
- If several tables complete on the same card, break the tie: shuffle the full deck, each tied table draws one card, highest number wins.

## Module 1: Rounds

### New round (the game)
1. Select the playing tables (minimum 2) from a scrollable list; tap to select or deselect.
2. Game screen: tables on the left, deck on the right.
   - The operator draws one card at a time and tables are marked automatically.
   - Show cards drawn, cards remaining, the last 3 and the full ordered history.
   - A double tap must not draw two cards.
   - “Cancel round” asks for confirmation.
   - The round survives a page reload.
3. When there is a winner, close the round and show a drawer with: round number, playing tables, tied tables and tiebreak cards, winning table, and drawn cards in order.

### Round history
- List finished rounds and open their summary.
- Delete one or all, with confirmation. Rounds cannot be edited. In both histories, capture the selected IDs when confirmation opens and delete only those still present. Later additions survive.

## Module 2: Card and table manager
- Cards: upload, view and replace the picture of each card, and edit its name. Numbers 1 to 54 are fixed.
- Create, view, edit and delete tables. Manual entry works from the first visit. Reject repeated cards within a grid and duplicate sets across tables regardless of order.
- Past rounds and simulations keep the table contents they were played with.

### Optional photo prefill (US4)
- Take or upload a photo of a physical table for editable suggestions. A Next.js server route calls a vision model, keeping the API key on the server.
  - It only prefills. Reviewing, editing and saving always happen in this module’s table editor; nothing is saved automatically.
  - Cells it cannot recognize stay empty. A table cannot be saved until all 16 cells are filled with no repeats.
  - If detection fails, the table can still be filled by hand.
  - Evaluate five real table photos and record cell accuracy before correction. The MVP has no minimum accuracy.

## Module 3: Simulations
- Create a simulation: tables per round, number of rounds, and selection mode (random tables each round, or a fixed group).
- Show completed and total rounds and keep scrolling and keyboard navigation responsive. Benchmark runs up to 100,000 rounds during implementation without a time cutoff for acceptance.
- Save, list, view and delete summaries (one or all). No editing or individual simulated round histories.
- Results:
  - Percentage of rounds with 1, 2, 3 or more complete tables before the tiebreak.
  - Cards drawn until a win: minimum, average and maximum.
  - Per table: rounds played, win rate and tie rate.
  - Table pairs that tie most often, with the cards they share.

## UI/UX (high priority)
- The game screen reads clearly at a glance: large current card, clearly marked cells, obvious main “Draw card” button.
- Responsive and touch friendly (targets of at least 44px), designed first for laptop and tablet.
- Consistent design system across modules, with readable contrast and marks that do not rely on color alone.
- Every screen has clear empty, loading and error states. Destructive actions ask for confirmation.
- Review both languages on laptop and tablet, including accessible labels and errors.
- Review static components first and review each implemented screen visually before marking its task done. Test first-time operators separately once rounds are playable.

## Constraints
- No external database and no accounts. Data is stored in the browser (IndexedDB).
- Internet access and Next.js server calls are allowed.
- Rounds and simulations share tested game logic. Compare both modes with identical deck orders once the simulation engine exists.
- Code, comments, tests, documentation and commit messages are written in English.
- Provide the complete interface in English and Spanish. Default to English.
  Each open tab keeps its language. New and reloaded tabs use the last
  successfully saved choice. Switching languages translates default card
  labels and preserves custom names, active work and saved results.

## Out of scope for the MVP
Multiplayer and real time.
