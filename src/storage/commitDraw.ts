import { advanceGame } from "@/domain/game";
import { freshRoundDeck, matchesRound, type RoundRevision } from "./activeRound";
import {
  activeRoundKey, transactionStores, type ActiveRoundRecord, type LoteriaDatabase, type RoundRecord,
} from "./schema";
import { withTransaction } from "./transactions";

type DrawAttempt = RoundRevision & { tiebreakDeck: () => readonly number[] };
type DrawCommit =
  | { status: "active"; round: ActiveRoundRecord }
  | { status: "finished"; round: RoundRecord }
  | { status: "stale" | "missing" };

export function prepareDraw(
  { roundNumber, revision }: RoundRevision,
  freshDeck: () => readonly number[] = freshRoundDeck,
): DrawAttempt {
  let tiebreak: number[] | undefined;
  return { roundNumber, revision, tiebreakDeck: () => tiebreak ??= [...freshDeck()] };
}

export function commitDraw(database: LoteriaDatabase, attempt: DrawAttempt): Promise<DrawCommit> {
  return withTransaction(database, transactionStores.draw, "readwrite", async (transaction) => {
    const active = transaction.objectStore("active");
    const previous = await active.get(activeRoundKey);
    if (!previous) return { status: "missing" };
    if (!matchesRound(previous, attempt)) return { status: "stale" };

    const step = advanceGame(previous, attempt.tiebreakDeck);
    if (step.status === "active") {
      const round = { ...previous, ...step.state, revision: previous.revision + 1 };
      await active.put(round);
      return { status: "active", round };
    }

    const round: RoundRecord = {
      roundNumber: previous.roundNumber, startedAt: previous.startedAt, finishedAt: new Date().toISOString(),
      participants: step.state.participants, drawn: step.state.drawn, ...step.result,
    };
    await transaction.objectStore("rounds").add(round);
    await active.delete(activeRoundKey);
    return { status: "finished", round };
  });
}
