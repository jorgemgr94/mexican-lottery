# Release candidate build verification

December 17, 2026. Local verification used Node 24.13.1, npm 11.8.0, Next.js
16.5.2, and the committed lockfile.

| Quickstart command | Result |
| --- | --- |
| `npm ci` | Installed 385 packages. npm reported zero known vulnerabilities and an ESLint 9 deprecation notice. |
| `npx playwright install chromium webkit` | Passed with Chromium and WebKit in the local Playwright browser cache. |
| `npm run typecheck` | Passed Next.js route type generation and TypeScript. |
| `npm run lint` | Passed ESLint. |
| `npm test` | 65 passed across 15 Vitest files. |
| `npm run build` | Passed. The Node photo endpoint built as a dynamic route. The temporary design route was absent. |
| `npm run test:e2e` | All 113 applicable Playwright checks passed. Three WebKit copies of the Chromium synthetic camera capture test were skipped. The run covered Chromium laptop and WebKit laptop, tablet landscape and tablet portrait. |
| `npm run dev` | Started successfully. The local Rounds page returned HTTP 200. |

The release diff and recent commit messages use English for code, comments,
test descriptions, and documentation. Spanish is confined to UI catalog values
and localized test fixtures. Catalog checks passed for matching keys, plural
forms, placeholders, and nonempty strings. Date, number and percentage
formatting passed in both locales. Git tracks only the empty-value
`.env.example` template and excludes `.env.local`.

[Validation quickstart](../../specs/001-validate-loteria-tables/quickstart.md).
