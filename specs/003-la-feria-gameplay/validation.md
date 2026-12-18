# La Feria gameplay validation

Validated locally on 2026-12-17 against the production build.

## Visual review

Captured the implementation in English and Spanish at 1366×768,
1024×768 and 768×1024. See references/implemented-*.png.
Laptop uses five responsive columns. Tablets use four. Boards keep a 3:5
ratio and remain at least 160px wide. All participants remain reachable by
independent scrolling, with the deck stationary. Portrait places controls
at the lower right. The reference and implementation share the same layout
intent. Existing navigation destinations and setup flows remain available.

Checked zero draws, illustrated cards, marks with check symbols, long names,
language controls, enlarged boards, chronological history and recovery.
Draw remains at y=527, 531 and 758 respectively across ready/active transitions
and language changes in the measured fixtures. Counts can wrap without
overlapping the draw control. Errors remain visible beside the control.

## Automated verification

The ranking unit test covers descending counts, ascending IDs for equal
counts and snapshot immutability. The 54-table browser test covers dimensions,
all participants, scrolling, focus restoration, committed reranking, language
switching and reload. It passes in Chromium and all three WebKit profiles.

The existing suites cover deterministic draw 17, Table B's 42-to-8 tiebreak,
retry without duplicate writes, double activations, repeated keys, cancellation,
snapshot history and independent origins.

Typecheck, lint, 66 Vitest tests and the production build pass.
Full Playwright coverage totals 121 passing cases and 3 existing WebKit
synthetic-camera skips across Chromium laptop, WebKit laptop, landscape and
portrait. The initial run passed 118 cases. Three cases completed their
assertions but failed during trace cleanup because a simultaneous targeted run
removed shared trace artifacts. Each passed when rerun alone (3/3).
The updated 54-table assertion also passed independently in all four profiles.
No unresolved product failures remain.

Commands used the production server on localhost:3100.
The full run used a temporary config selecting installed Chrome for Chromium
and the standard WebKit profiles. A separate run of the new suite using the
committed standard configuration passed 4/4.
Use separate output directories for concurrent Playwright invocations.

## Environment and limits

Browsers were automated locally. Tablet layouts use touch emulation.
Physical-device and human usability studies were not performed for this phase.
Recognition tests use mocked responses. No live provider evaluation was needed.

The development server initially stalled IndexedDB on the numeric loopback
origin. Verification switched to a production server bound to all interfaces,
using localhost as the primary origin and numeric loopback for isolation tests.
Both origin checks pass against that server.
