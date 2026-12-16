# Phase 1 data model

The browser owns every durable record. Use one origin-scoped IndexedDB database
named `loteria`, version 1, accessed through typed `idb` transactions. No accounts,
remote database or server copy. All timestamps are UTC ISO 8601 strings.
Persist only plain structured-clone values and image Blobs. Use positive safe
integers for numeric identities. Never recycle IDs after deletion.

## Stored records

| Store | Key and indexes | Fields and purpose |
| --- | --- | --- |
| preferences | key = interface | language, the last saved interface locale. |
| cards | number, fixed 1–54 | optional custom name, optional picture Blob, updatedAt. Default picture and localized name derive from the number. |
| tables | auto-increment id, unique setKey | cells, setKey, revision, createdAt, updatedAt. Current editable collection only. |
| counters | key = round | nextNumber, initially 1. Allocate on start. Cancellations may leave gaps. |
| active | key = current | roundNumber, revision, startedAt, participants, drawn, remaining. At most one active round per origin. |
| rounds | roundNumber, index finishedAt | startedAt, finishedAt, participants, drawn, finishers, tiebreak, winnerId. Append or delete only. |
| simulations | id (UUID), index savedAt | savedAt, settings, eligibleTables, completionCounts, regularDraws, tableTotals, pairTotals. Append or delete only. |

Initialize all 54 cards during first creation. Other collections start empty.
A missing custom picture uses the generic card face. Replacing one picture
updates its Blob and releases the old preview URL. An absent name uses a localized
generic label. Reject blank custom names. Store user-entered names as-is and
never translate them. Card numbers remain fixed through all edits.

## Language preference

Include the preferences store in the initial, unreleased version 1 schema.
The optional record has the fixed key `interface` and a required language value
of `en-US` or `es-MX`. Missing or unsupported values resolve to `en-US`.
Read the record once when opening or reloading a tab. Keep each tab's active
language in memory across navigation and focus changes. A selection updates
only that tab's UI immediately. Save each explicit choice or retry in an isolated
transaction. Serialize writes from the same tab. Across tabs, the last successful
commit determines the preference for subsequent opens and reloads. A failed
write leaves the saved preference intact. Retain the local choice and offer retry.
Reading a preference or focusing a tab never writes it back.

The preference is scoped to the browser origin. Clearing either history must
leave it intact. Changing language must not mutate drafts, saved records,
active revisions, captured deletion keys or simulation inputs. Store raw dates
and numeric values. Resolve interface messages and formatting when displaying them.

## Shapes and validation

- **CardNumber** is an integer in 1–54. **Cells** is exactly 16 distinct card
  numbers in row-major order, top left to bottom right. A draft permits null
  or duplicate suggestions until corrected. Drafts and recognition input stay
  in memory. The editor highlights all conflicts and missing positions.
- **setKey** joins numerically sorted cells with commas. Compare only current
  tables and exclude the current ID when editing. Check in the write transaction
  and enforce the unique index. On conflict show the existing table ID and
  retain the draft. Reordering the same table is valid. A deleted layout may
  be entered again under a new ID.
- **TableSnapshot** contains id and a copy of cells. Participants and eligibleTables
  are arrays of distinct snapshots sorted by ID. History uses these copies even
  if current tables are changed or deleted. Card numbers define historical
  identity. Current display names and pictures may change. Store no image copies
  in history. Load snapshots at start and freeze their membership for that run.
- **Round state** partitions all 54 numbers into ordered drawn and remaining
  lists. The next card is first in remaining. Derive marks, counts, most recent
  card and up to three recent numbers from drawn. Finishers are all participants
  whose 16 cards are present at the first completion. A sole finisher has an
  empty tiebreak. Otherwise record one {tableId, cardNumber} per finisher in ID
  order, using distinct cards from a fresh deck. WinnerId belongs to the
  finisher with the highest tiebreak card. Never append these cards to drawn.
- **Simulation settings** contain mode (fixed or random), rounds (integer
  1–100,000) and groupSize (integer 2–54 and at most the eligible count).
  Fixed mode snapshots exactly the chosen group. Random mode snapshots the
  full collection and samples a fresh group each round. The 54 limit applies
  to participants, not to the number of managed tables.

## Summary arithmetic

| Field | Persisted values | Display or invariant |
| --- | --- | --- |
| completionCounts | one, two, threeOrMore | Sum equals rounds. Divide each by rounds for pre-tiebreak percentages. |
| regularDraws | min, sum, max | Include completing draw. Mean = sum / rounds. All round lengths are 16–54. |
| tableTotals | tableId, appearances, wins, ties for each eligible table | Sum of appearances = rounds × groupSize. Sum of wins = rounds. Divide wins and ties separately by appearances. |
| pairTotals | lowerId, higherId, count per observed pair | Count once for each unordered pair among tied finishers. Compute shared numbers from the saved snapshots. |

A tiebreak winner contributes to wins and ties. A table with zero appearances
has unavailable rates. Keep integers exact and round only for display to two
decimal places. Sort pairs by descending count then ascending IDs. An empty
pair list means no ties. No simulated draw lists, individual simulated outcomes,
worker progress or sampled groups are stored.

## Lifecycle and consistency

1. **Table** — Draft → validated → saved → edited or deleted. Check revision
   on edits and deletes. Reject stale writes and offer reload with the draft
   available for comparison. Confirm destructive changes before committing.
2. **Interactive play** — Selection → active → finished or cancelled. In one
   transaction verify 2–54 current tables, reject a second active round, reserve
   its number and save snapshots with a shuffled deck. Offer Resume on reentry.
   Changes to the collection affect future starts only.
3. **Draw** — Accept one action at a time. Capture round number and expected
   revision, read the active record in a readwrite transaction and reject stale
   actions. Compute the next state synchronously using the shared rules. Update
   the active record and revision, or add the finished record and delete active
   in the same transaction. Show results only after commit. A confirmed cancel
   removes only the matching active record. Reload restores the last commit.
4. **Simulation** — Configure → running → result → explicitly saved. A worker
   failure or interrupted run returns to setup without a partial result. Reload
   discards an unsaved run. Retain a completed result in memory after a save
   error and reuse its UUID on retry to avoid duplicate summaries.
5. **History** — When opening confirmation, capture the selected keys in memory
   from one history (roundNumber for rounds, id for simulations). For Delete all,
   snapshot every key in that store at opening. Display the scope and count from
   that snapshot. Close the read transaction before waiting for input. On confirm,
   delete only captured keys in one write transaction, ignoring already missing
   records. Never clear the store or expand the set on retry. Discard the snapshot
   on dismissal or successful commit. Refresh the list after commit. Later records,
   the other history, active play, tables and counters remain untouched.

## Storage failure and upgrade policy

Await transaction completion before claiming success. On quota or abort preserve
the last committed state, unsaved draft or pending draw and a retry action.
Keep the pending tiebreak order stable across retries of the same revision.
Refresh on stale state. Do network, image decoding and worker processing outside
database transactions. On version change close older connections and prompt
for reload. A blocked upgrade offers a close-other-tabs message. Future schema
versions require a tested forward migration preserving history. Never clear
existing data to handle an open failure. Tell operators that clearing site data
or browser eviction removes records and a different origin has separate storage.
