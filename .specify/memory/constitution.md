# Lotería 4x4 Constitution

## Core Principles

### I. TypeScript and Next.js

The application MUST use Next.js. Application code and game tests MUST use TypeScript
and pass type checking. Card identities, tables, round state and results MUST have
explicit types so every part of the application interprets them consistently.

### II. Shared Game Rules

Interactive rounds and simulations MUST use the same rules for drawing cards, marking
tables, detecting completion and breaking ties. The rules MUST run independently of
the interface so the same tables and draw orders produce the same results in both modes.

### III. Automated Game Tests

Every new or changed game rule MUST have automated tests with reproducible inputs.
Tests MUST cover unique draws, incomplete and complete tables, simultaneous completions,
tiebreaks and the distinction between a tie and a final win in simulation results.
Game logic fixes MUST include a regression test that reproduces the defect.

### IV. Usability and Visual Review

A screen is complete only after visual review on laptop and tablet layouts. Reviewers
MUST check readable contrast, consistent controls, touch targets of at least 44 by 44
pixels, non-color cues for marked cards, and empty, loading and error states. Destructive
actions MUST require confirmation. During play, the current card and the primary draw
control MUST be easy to locate, and a double tap MUST draw only one card.

### V. English Development and Bilingual UI

Contributors MUST write code, identifiers, comments, tests, documentation and commit
messages in English. Translation keys MUST be in English. User-facing message values
and localized test fixtures may contain the corresponding language.

The application MUST provide equivalent English and Spanish interfaces, including
accessible names, announcements and errors. Operators MUST be able to switch languages
without losing work. A common development language keeps reviews consistent while
operators can use the language they prefer.

## Local Data and External Services

The application MUST store persistent user data in the browser using IndexedDB and
operate without accounts or an external database. External calls are permitted.
Photo recognition MUST run through a Next.js server route that keeps credentials on
the server. Operators MUST review and explicitly save any suggested table contents.

## Review Workflow

Plans MUST identify affected principles and how to verify them. Before merging code,
reviewers MUST check type checking and automated test results. For interface changes,
reviewers MUST also record the layouts, screen states and interactions checked
in both English and Spanish.
Any failed requirement blocks completion until corrected or amended through governance.

## Governance

This constitution takes precedence over conflicting project guidance. A proposed amendment
MUST describe the change, its rationale, affected work and any migration steps. A project
maintainer MUST approve the amendment and update the version and last amended date while
preserving the original ratification date.

Use a major version for incompatible changes or removals, a minor version for new principles
or materially expanded guidance, and a patch version for wording changes that preserve
meaning. Reviewers MUST check each plan and proposed change against the current version.

**Version**: 2.0.0 | **Ratified**: 2026-12-16 | **Last Amended**: 2026-12-16
