# Starter table set

## Physical table release

The 26 physical tables replace the sample layouts using the operator's
photographs IMG_7570.HEIC through IMG_7595.HEIC. Photo order determines table
number. The card numbers and illustrations were read left to right, top to
bottom and transcribed into [starterTables.ts](../../src/domain/starterTables.ts).
All 416 positions have a valid card number. Each table contains 16 distinct
cards and all 26 sets are unique. The original photographs remain local.

On startup the starter-tables-v2 marker installs the physical layouts into
slots 1–26 in one transaction. Tables 27 and above remain untouched, including
an existing extra table matching a physical layout. The prior marker remains
available for rollback. Existing slot revisions increase to protect stale
drafts. Subsequent edits and deletions persist. Current rounds and saved round
and simulation snapshots retain their original layouts.

A migrated duplicate is preserved only because the additional table is
already saved. New duplicate layouts continue to be rejected, including when
the matching additional table is later removed.

Verification passed with 71 Vitest tests, formatting, lint, strict typecheck,
the production build and 32 production Playwright cases across English and
Spanish laptop and emulated tablet profiles. The fresh-browser checks compare
all 26 stored arrays and play a round. The upgrade checks preserve an extra
table and verify that later deletion persists across reload.

## Original sample release


The app installs 26 fixed sample layouts with stored names Tabla 1 through
Tabla 26, in both languages. Layouts live in src/domain/starterTables.ts.
The operator can select all 26 tables with one action.

On the first startup after this change, the current saved table collection is
replaced in one atomic transaction. A starter-tables-v1 marker in the existing
counters store records successful completion. No database version upgrade is
required. A failed installation rolls back and can be retried through storage
recovery. Two tabs serialize installation and never create duplicate sets.

Subsequent startups keep edits and deletions. The set is intentionally installed
once, allowing the samples to be replaced with the operator's physical layouts
through the manual editor or photo review. These are temporary sample layouts,
not recognition of the physical set. Cards, language preferences, active round
snapshots and both histories remain unchanged.

Names travel with new round and simulation snapshots. Existing unnamed records
keep their localized fallback labels.

## Verification

- All 26 layouts contain 16 distinct valid cards and have unique card sets.
- Existing tables are replaced once. Updated and deleted samples stay changed
  after reopening. Failed writes restore the prior collection.
- Concurrent installation preserves preferences and the round counter.
- Fresh-browser checks cover all 26 names, bulk selection, play, reload and
  localization. Existing-collection checks cover replacement and deletion.
- Legacy empty-collection browser scenarios now explicitly start from the
  initialized, sample-free state. Fresh-install and storage tests exercise
  the real starter behavior without that test fixture.

Typecheck, lint, the production build and 70 Vitest tests pass.
The full Playwright run passes 141 cases across Chromium laptop, WebKit laptop
and WebKit landscape/portrait tablet profiles. Three existing WebKit synthetic
camera tests are intentionally skipped.

Visual checks cover 1366×768, 1024×768 and 768×1024. The
[starter screenshots](starter-tables/) show all 26 participants with their stored
Tabla names. Spanish switching and reload preserve the same names and game.

The empty-collection fixture was changed to preload its database before the app
starts, eliminating races between fixture setup and real starter installation.
The final full browser run has no failures. Tablet checks use touch emulation.
