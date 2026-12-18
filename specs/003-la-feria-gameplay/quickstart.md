# Validation

Run npm test, npm run typecheck, npm run lint, npm run build.
Run Playwright rounds, round-history, recovery, language and feria suites.
Inspect /rounds/play with 27 and 54 snapshots at 1366×768, 1024×768 and
768×1024 in both languages. Check first draw stability, scroll independence,
long names, enlargement focus restoration, marks, rankings and all draws.
Use the deterministic A/B fixture for finish and tiebreak regression.

For production checks, build first and use PLAYWRIGHT_PRODUCTION=1.
PLAYWRIGHT_REUSE_SERVER=1 permits an already-running test server.
PLAYWRIGHT_BASE_URL can select a preview or a different local origin.
