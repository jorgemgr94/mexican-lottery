# Lotería 4×4

A bilingual tool for reviewing and comparing 4×4 Lotería tables. Use Node.js
24.x and npm from the repository root.

```sh
npm ci
npx playwright install chromium webkit
npm run dev
```

Open [Lotería 4×4](http://localhost:3000) to manage tables, play rounds, and compare layouts in English or Mexican Spanish.

| Command | Purpose |
| --- | --- |
| `npm run typecheck` | Generate Next.js route types and check strict TypeScript |
| `npm run lint` | Run Oxlint followed by ESLint with Next.js and TypeScript rules |
| `npm run format:check` | Check formatting for staged source paths with Oxfmt |
| `npm run format` | Format working copies of staged source paths, then review and stage the intended changes |
| `npm run verify` | Check formatting, lint, typecheck, run Vitest and build for production |
| `npm test` | Run unit and integration tests once with Vitest |
| `npm run build` | Build the production app |
| `npm run test:e2e` | Run Playwright in Chromium and WebKit with a managed server on port 3100 |

Use the [validation quickstart](specs/001-validate-loteria-tables/quickstart.md)
for device checks and story-specific verification.

The app includes 54 fixed card illustrations and 26 editable layouts matching
the physical tables, named Tabla 1–Tabla 26. The physical set replaces those
26 numbered slots once. Tables 27 and above, later edits and deletions persist. See [starter-set validation](docs/validation/starter-tables.md).

## Working on the project

Read the [project instructions](AGENTS.md), [La Feria design reference](docs/design/la-feria.md)
and [MVP playbook](docs/mvp-playbook.md). The playbook includes a starter checklist
and a kickoff prompt for other projects.

Lefthook installs local hooks during a normal development install. Run
`npm run hooks:install` to install them manually. Use Conventional Commits
such as `fix(rounds): preserve draw order on retry`. Before committing, inspect
`git diff --cached`. The pre-commit hook runs Oxlint and checks the working
copies of staged JS, TS and CSS files. Review partial changes with care.
Commitlint checks the message.

On pull requests and pushes to main, [GitHub Actions](.github/workflows/ci.yml)
checks new commit messages and changed source files, runs the verification
suite and tests the production build in Chromium and WebKit. Run the browser
step locally after `npm run verify` with
`PLAYWRIGHT_PRODUCTION=1 npm run test:e2e -- --workers=2`.
See [deployment guidance](docs/deployment.md) for separate live checks.
