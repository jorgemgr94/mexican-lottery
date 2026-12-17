# Fixed-deck data model

- `Card.number` is an integer from 1 through 54 and selects exactly one
  `Artwork.path` under `/cards/`.
- `Card.name` is an optional existing display name that the operator may edit.
- `Card.picture` is an optional legacy blob. A name save preserves it. The
  display uses the fixed artwork.
- `SavedLayout.cells` continues to hold ordered card numbers. Saved round,
  simulation, and active-round records retain their original values.
