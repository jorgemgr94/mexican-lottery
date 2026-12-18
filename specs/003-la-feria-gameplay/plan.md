# Implementation Plan — La Feria gameplay

## Technical Context

Next.js 16, React 19, TypeScript, CSS modules, IndexedDB and existing shared game
engine. No added dependency or storage migration.

## Constitution Check

TypeScript and Next.js retained. Rules remain in the shared domain layer.
Existing reproducible rule tests retained. UI checked on laptop and both tablet
orientations in English and Spanish. All actions meet 44px targets and existing
confirmation, language and recovery mechanisms remain in use.

## Architecture

Add a pure ranking helper and a gameplay board component. Keep PlayRound's
commit/retry pipeline intact. Apply scoped La Feria styles on the play route,
using reusable palette tokens without restyling unrelated screens.
Use existing Dialog for enlargement with focus restoration.
Recent and full draw history use local illustrations with names and numbers.

## Phases

1. Capture approved references and verify requirements.
2. Build ranking and responsive boards with enlargement.
3. Integrate deck and scoped visual foundation.
4. Run automated and visual regression checks, document evidence, push main.

## Structure

src/domain/rankTables.ts
src/features/rounds/PlayTables.tsx
src/features/rounds/PlayRound.tsx
src/features/rounds/LaFeria.module.css
tests/unit/rankTables.test.ts
tests/e2e/feria.spec.ts

## Post-design gates

No external interface or persistence changes. All constitution checks pass at
design stage. See quickstart.md for implementation validation.
