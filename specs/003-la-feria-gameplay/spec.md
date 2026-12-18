# Feature Specification — La Feria gameplay

**Created** 2026-12-17
**Status** Approved for autonomous implementation on main
**Input** Implement the approved La Feria V3 prototype and all gameplay refinements.

## User Scenarios & Testing

### User Story 1 — Follow the leading tables (Priority P1)

An operator follows 2–54 boards while calling cards.
The boards scroll independently and retain physical upright proportions.
Given 27 tables, the laptop shows five columns and the landscape tablet four.
After each successfully saved draw the highest marked counts appear first.
Equal counts sort by table number. The list returns to the leaders.
A failed draw does not change marks or order.
Selecting a table enlarges it and closing restores focus.

### User Story 2 — Call from the right (Priority P1)

The current illustration, Draw, remaining count and latest three illustrated
draws share a fixed right deck. Portrait tablets place this beneath the boards
with the controls on the right. The card back and revealed card reserve the
same space. View all opens draws in chronological order.
Double taps and repeated keys produce one draw. Reload resumes the same
committed state, language switching preserves it, and failed saves retry.

### User Story 3 — Preserve results and recovery (Priority P1)

Cancellation requires confirmation. Winner and tiebreak resolution use existing
rules. Original layouts reopen from history after tables change.
All controls, errors and announcements work in English and Spanish.

### Edge Cases

Zero draws, 54 participants, tied marked counts, long custom names, image
failures, storage errors, stale tabs, short windows and reduced motion.

## Requirements

- FR-001 Keep warm paper, green ink, gold draw control and traditional artwork.
- FR-002 Boards have 3:5 upright proportions, minimum width 160px, responsive columns and a continuous independently scrollable list.
- FR-003 Rank by descending marked count then ascending table number after committed draws, returning to the top.
- FR-004 Enlarge a table with keyboard/touch and restore focus after dismissal.
- FR-005 Keep the right deck stationary during scrolling and reserve card space before drawing.
- FR-006 Put the last three illustrated cards below Draw with full ordered history.
- FR-007 Preserve 2–54 participants, game rules, tiebreaks, persistence, retry, stale recovery, cancellation and history.
- FR-008 Preserve bilingual controls, visible focus, non-color marks, 44px targets and reduced motion.
- FR-009 Preserve approved visual references in the repository.

### Key Entities

Existing round snapshots, card names and draw sequences remain canonical.
Ranking is a temporary view and never changes participant identity or storage.

## Success Criteria

- SC-001 All 54 boards are reachable without pagination or horizontal overflow.
- SC-002 Laptop and tablet display upright boards at least 160px wide.
- SC-003 Draw stays at the same position before/after first draw and table scrolling.
- SC-004 Deterministic A/B round finishes on draw 17, B wins 42 to 8.
- SC-005 Regression, typecheck, lint and production build pass.

## Assumptions

Scope covers interactive gameplay and reusable styling. Other screens retain
their existing flows. The approved scroll-to-leaders behavior is intentional.
Marked count expresses progress, not a calculated probability of winning.
