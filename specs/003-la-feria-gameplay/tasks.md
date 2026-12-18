# Tasks — La Feria gameplay

## Setup
- [X] T001 Capture approved references in specs/003-la-feria-gameplay/references/.

## Foundation
- [X] T002 Implement src/domain/rankTables.ts and tests/unit/rankTables.test.ts for data-model.md View.markedCount and View.order.

## US1 — Leading boards
- [X] T003 [US1] Build responsive scrolling, ranked boards and enlargement in src/features/rounds/PlayTables.tsx.
- [X] T004 [US1] Verify 27/54 participants, sorting and focus in tests/e2e/feria.spec.ts.

## US2 — Caller
- [X] T005 [US2] Integrate fixed deck, recent illustrations and full draws in src/features/rounds/PlayRound.tsx.
- [X] T006 [US2] Apply scoped reusable La Feria tokens and layout in src/features/rounds/LaFeria.module.css.

## US3 — Recovery
- [X] T007 [US3] Verify existing recovery, languages, deterministic winner and history suites in tests/e2e/.

## Validation
- [X] T008 Run checks and record bilingual visual evidence in specs/003-la-feria-gameplay/validation.md.

## Dependencies and strategy

T001 → T002 → T003 → T004. T005 and T006 follow T003.
T007 and T008 follow all implementation tasks. Unit tests and reference review
can run independently. Deliver gameplay only, then validate the entire app.
