# Fixed-deck quickstart

Run `npm run dev` and open [Cards](http://localhost:3000/cards). Check that all
54 illustrations load locally. Rename a card, switch language, and reload.
Check that the name persists and picture replacement is absent. Use a profile
with a legacy custom picture and existing tables and results to verify that
the bundled illustration is shown and the saved data is still available.

Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, and
`npm run test:e2e -- collection.spec.ts rounds.spec.ts recovery.spec.ts accessibility.spec.ts`.

## Verification

All 54 images decoded successfully, and their printed numbers matched the
app's numbered files. Typecheck, lint, 65 Vitest tests, and the production
build passed. The collection, rounds, recovery, and accessibility suites
covered 56 browser cases across Chromium and WebKit laptop and tablet
profiles. The initial run passed 52. Three cases passed after correcting the
image URL assertion, and a timing-sensitive WebKit round case passed on rerun.
The final production-build run passed all eight focused deck checks.
