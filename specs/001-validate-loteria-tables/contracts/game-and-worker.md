# Game and simulation contracts

## Shared rules

The interactive controller and worker import the same TypeScript rules.
No React, browser storage, clock, network or worker API in the rules module.
Use the [data model](../data-model.md) types. Reject malformed inputs before play.

| Operation | Inputs | Result |
| --- | --- | --- |
| Start | 2–54 distinct snapshots, permutation of 1–54 | Active state with empty draw list and 16 unmatched positions per table |
| Draw | Active state and a fresh permutation source for ties | One number removed from remaining, all matching tables updated, then either active state or final outcome |
| Finish | First completion, complete finisher set, optional tiebreak permutation | Regular draw count, finishers, separate tiebreak assignments and exactly one winner |
| Accumulate | Selected IDs, final outcome, current totals | Increment appearances, completion bucket, regular draw statistics, wins, ties and unordered pair counts |

Apply all matches for a draw before checking completion. At 15 marks a table
is still incomplete. One finisher wins directly. Two or more each receive one
distinct number from a freshly shuffled **full** deck in ascending table ID
order. The maximum wins. A tiebreak number may repeat a regular draw.
Never draw after completion. A three-way tie increments three pair counters.

Inject permutations in tests. Production and simulation both use uniform
shuffles. Once the simulation engine exists (T051), replay the same ordered
inputs in interactive and simulated play. Compare the completing draw, all
finishers, tiebreak assignments and final winner before aggregation. Keep
fixture controls out of production UI.

## Dedicated worker

Use a new module worker per simulation with one active run per screen.
Run IDs are unique strings. Messages carry plain data, never picture Blobs.

| Direction | Type | Payload and behavior |
| --- | --- | --- |
| UI to worker | start | runId, validated settings and immutable eligibleTables snapshot. Validate again before sampling. |
| Worker to UI | progress | runId, completed and total. Monotonic, at most four updates per second. |
| Worker to UI | complete | runId, completionCounts, regularDraws, tableTotals and pairTotals. One terminal event. |
| Worker to UI | error | runId and INVALID_SETTINGS, INVALID_TABLES or RUN_FAILED. One terminal event. |

Fixed mode uses the exact selected group every time. Random mode samples each
group without replacement from all eligible snapshots and resets the pool for
each new round. A group can recur. Optimize sampling with a partial shuffle
and restore the pool between rounds. Discard intermediate outcomes immediately
after aggregation. Keep only a sparse map of observed pairs. No storage calls
inside the worker.

Display completed and total rounds immediately. During long runs, advance the
count as work proceeds and allow scrolling and focus changes between updates.
Show the final total on completion. Benchmark elapsed time during implementation
without a duration cutoff for acceptance.

Keep worker messages language-neutral. Translate errors and format progress
and statistics in the current UI language. Switching language leaves the worker,
runId, totals and selection intact. It must never draw a card or start a new run.

Ignore messages with an obsolete runId. On worker failure, terminate it, restore
the form values and offer retry. On completion validate the arithmetic invariants,
release the worker, display results and allow explicit saving with settings and
snapshots. On navigation away confirm discarding active work before termination
where the browser permits. Never publish or persist a partial run.
