# Phase 0 research — Lotería table validation

Decisions for the [clarified specification](spec.md), 2026-12-16. The initial
constitution review passed. These are planning choices, not measured results.

## 1. Design system before screen implementation

**Decision** — Use the [design system](design-system.md) and [visual sheet](design-board.svg)
first. Implement the palette, type, spacing, controls, grid and draw rail in a
static review fixture. Check it with keyboard, touch and screen readers before
connecting live data. Assess first-time operators separately in a playable round.

**Rationale** — A single glance must distinguish the current number, every marked
cell and the main action. The computed contrast ratios meet the chosen W3C
thresholds. A check and a text state survive loss of color.

**Alternatives considered** — A dashboard component library would still require
custom game cells and focus behavior. CSS Modules with shared semantic tokens
keep the number of visual variants small. See the
[Next.js CSS guide](https://nextjs.org/docs/app/getting-started/css).

### Interface language

**Decision** — Ship English and Spanish message catalogs with English keys.
Use a shared language provider, a native selector and built-in locale formatters.
Keep the active selection in each tab. New and reloaded tabs read the latest
successfully committed preference from IndexedDB. Use English initially and
Mexican Spanish as the Spanish locale. The [design system](design-system.md#language-switcher)
specifies placement and interaction.

**Rationale** — The operator needs to change language mid-round without losing
state. Keeping the current view mounted lets late results use the latest language
while game rules, saved data and provider requests remain unchanged. A choice
in another tab cannot change the language of a prompt the operator is reading.

**Alternatives considered** — Locale-specific routes would add navigation and
state restoration work. Runtime translation would add network dependence and
unnecessary exposure of operator content. Bundled catalogs allow deterministic
checks of message coverage, parameters and plural forms.

## 2. Deployment and application boundary

**Decision** — One Next.js 16 App Router application with React 19, strict
TypeScript 5.9 and Node.js 24.x. Pin compatible patched releases in the npm
lockfile during implementation. Use a Vercel Next.js project with separate
Preview and Production settings. Render the shell on the server. Open storage
and start workers after mount in client components. Use one Node.js POST
route for optional recognition.

**Rationale** — A single deployment keeps credentials on the server while the
operator retains data in the browser. Use a stable production hostname. Each
preview origin has its own data. See [installation](https://nextjs.org/docs/app/getting-started/installation),
[server and client boundaries](https://nextjs.org/docs/app/getting-started/server-and-client-components),
[route handlers](https://nextjs.org/docs/app/api-reference/file-conventions/route)
and [Vercel Node versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions).

**Alternatives considered** — Static export cannot host the required POST.
A separate backend adds deployment overhead. Remote storage conflicts with
the local data requirement. Standard web hosting does not guarantee offline
page reloads. Local data remains available after the application loads again.

## 3. Browser data and atomic recovery

**Decision** — Use typed `idb` transactions, versioned stores, immutable
snapshots and a unique index on sorted card numbers. Save the remaining
shuffle with each draw. Compare round ID and revision inside the transaction.
Commit the final summary and remove active play together. Keep failed writes
pending for retry and never silently reset an inaccessible database.

**Rationale** — The [IndexedDB transaction lifecycle](https://www.w3.org/TR/IndexedDB-3/#transaction-lifetime)
and [idb completion promise](https://github.com/jakearchibald/idb#txdone)
support atomic changes. Finish photo processing outside transactions.
For history deletion, capture keys when the dialog opens and delete only
those keys on confirmation. Clearing the store could remove a later addition.
Storage can be cleared or evicted. Explain this and handle quota failures
using the [browser storage guidance](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria).

**Alternatives considered** — Direct IndexedDB requires more request handling.
Local storage lacks multi-store transactions and convenient binary images.
Saving every simulation round conflicts with the clarified history requirement.

## 4. Rules and simulation scale

**Decision** — Implement one pure TypeScript rules module with injected deck
orders and a fresh tiebreak permutation when needed. Generate permutations
with Fisher–Yates and uniform bounded indices. Sample random participants
without replacement within each round. Use a dedicated module worker for
1–100,000 rounds. Send a single numeric snapshot and aggregate as results
arrive inside the worker. Report progress at most four times per second plus
the terminal event.

**Rationale** — [Web Workers](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers)
allow the main thread to keep painting. Precompute the card-to-table lookup,
reuse round counters, and process all matches on a card before stopping.
Memory grows with the eligible tables and observed tied pairs. A full group
of 54 has 1,431 possible pairs. Random sampling from a larger collection may
yield more. Preserve exact integer totals and calculate percentages for display.

**Alternatives considered** — Running on the main thread can interrupt touch
input. A server job would transmit local data. A second optimized game engine
could diverge from interactive results. Verify parity after the simulation
engine exists. Require visible progress, scrolling and keyboard interaction
during long runs. Benchmark both modes on real devices during implementation
without a pass/fail time target.

## 5. Photo prefill and provider boundary

**Decision** — Propose the OpenAI Responses API using
[`gpt-5.4-mini-2026-03-17`](https://developers.openai.com/api/docs/models/gpt-5.4-mini)
for a single image and strict [structured output](https://developers.openai.com/api/docs/guides/structured-outputs).
Normalize orientation and size in the browser. Send only the selected image
after a disclosure. Use server-only credentials and `store: false`. Validate
the returned grid, allow corrections and require explicit saving.

**Rationale** — Printed numbers take precedence. Familiar artwork can help
when numbers are missing. Structured output constrains shape, not accuracy.
Use five labeled real table photos to measure accuracy before correction,
including missing numbers and occlusion. The MVP has no accuracy threshold.
See the [vision limitations](https://developers.openai.com/api/docs/guides/images-vision).
The app stores no recognition photos. Provider abuse monitoring may retain
content for up to 30 days by default, with exceptions under its
[data controls](https://developers.openai.com/api/docs/guides/your-data).

**Alternatives considered** — Number-only recognition misses the artwork
requirement. Uploading the operator's picture collection is unnecessary.
Direct browser calls expose credentials. Keep the provider behind the
[photo contract](contracts/photo-prefill.md) so it can change as benchmark results inform later improvements.

## 6. Limits and failure handling

**Decision** — Use a single JPEG of at most 3,000,000 bytes in a multipart
request. Cap the whole request at 3,200,000 bytes. Limit decoded dimensions
and apply a 20-second upstream timeout. Apply a path-specific Vercel rate
limit before enabling paid calls. Use separate server credentials per
environment. Keep manual entry usable when recognition is unavailable.

**Rationale** — This allows multipart overhead under Vercel's standard
[function payload limit](https://vercel.com/docs/functions/limitations).
A browser may receive a platform error before the handler runs. Treat a
non-JSON failure like any other failed recognition. Limit abusive cost
without adding an external database via [Vercel rate limiting](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting).
See [environment variable scope](https://vercel.com/docs/environment-variables).

**Alternatives considered** — Direct file storage would introduce remote
retention. Base64 in the browser request adds size. Instance-local counters
do not impose a shared limit across function instances.

## 7. Validation approach

**Decision** — Use Vitest for deterministic rule and aggregation tests,
fake-indexeddb for repository tests, and Playwright for browser persistence,
interaction and visual regression. Exercise a physical tablet separately.
Keep provider fixtures local in normal tests and evaluate real photos only
with explicit consent in a configured environment.

**Rationale** — Repeatable deck orders isolate discrepancies between modes.
Automated WebKit coverage complements [real Safari testing](https://playwright.dev/docs/browsers#webkit).
Quota behavior, camera access, rendering and operator comprehension need device checks.

**Alternatives considered** — Random-only assertions make rare ties hard to
reproduce. Screenshots alone cannot prove correct results, safe retries or
accessibility. A live provider dependency in every build adds cost and variance.
