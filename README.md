# Lotería 4×4

A bilingual tool for reviewing and comparing 4×4 Lotería tables. Use Node.js
24.x and npm from the repository root.

```sh
npm ci
npx playwright install chromium webkit
npm run dev
```

Open the [static design review](http://localhost:3000/design-review) to check
the English and Spanish fixtures. The review is available in development mode.

| Command | Purpose |
| --- | --- |
| `npm run typecheck` | Generate Next.js route types and check strict TypeScript |
| `npm run lint` | Run ESLint with Next.js and TypeScript rules |
| `npm test` | Run unit and integration tests once with Vitest |
| `npm run build` | Build the production app |
| `npm run test:e2e` | Run Playwright in Chromium and WebKit with a managed server on port 3100 |

Use the [validation quickstart](specs/001-validate-loteria-tables/quickstart.md)
for device checks and story-specific verification.
