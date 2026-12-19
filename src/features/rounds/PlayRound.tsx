"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import Confetti from "react-confetti";
import { CardFace, CardIllustration, Rosette } from "@/components/CardFace";
import { CollectionLink } from "@/components/CollectionNavigation";
import { Button, Status } from "@/components/Controls";
import { Dialog } from "@/components/Dialog";
import { useLocalDatabase } from "@/components/StorageBoundary";
import { cardDisplayName } from "@/domain/deckNames";
import { useCardVoice } from "./useCardVoice";
import { deckSize } from "@/domain/collection";
import { useLanguage } from "@/i18n/LanguageProvider";
import { cancelRound, readActiveRound, type RoundRevision } from "@/storage/activeRound";
import { listCards } from "@/storage/cards";
import { commitDraw, prepareDraw } from "@/storage/commitDraw";
import { readFinishedRound } from "@/storage/roundHistory";
import type { ActiveRoundRecord, CardRecord, LoteriaDatabase, RoundRecord } from "@/storage/schema";
import { useCardFaces, useCollectionResource } from "../collectionState";
import collectionStyles from "../collection.module.css";
import { RoundLoading } from "./RoundLoading";
import { RoundSummary } from "./RoundSummary";
import styles from "./Rounds.module.css";
import feria from "./LaFeria.module.css";
import { PlayTables } from "./PlayTables";

async function loadPlay(database: LoteriaDatabase) {
  const [active, cards] = await Promise.all([readActiveRound(database), listCards(database)]);
  return { active, cards };
}

export function PlayRoundRoute() {
  const { t } = useLanguage();
  const { resource, retry } = useCollectionResource(loadPlay);

  if (resource.status === "ready" && resource.data.active) {
    return <PlayRound initial={resource.data.active} cards={resource.data.cards} />;
  }
  return (
    <main id="main-content" tabIndex={-1} className={`content-frame ${styles.page}`}>
      <h1>{t("playTitle")}</h1>
      {resource.status === "ready" ? (
        <p>{t("noActiveRound")}</p>
      ) : (
        <RoundLoading error={resource.status === "error"} retry={retry} />
      )}
      <CollectionLink className={collectionStyles.textLink} href="/rounds">
        {t("backToRounds")}
      </CollectionLink>
    </main>
  );
}

export function PlayRound({ initial, cards }: { initial: ActiveRoundRecord; cards: readonly CardRecord[] }) {
  const { locale, t } = useLanguage();
  const router = useRouter();
  const database = useLocalDatabase();
  const faces = useCardFaces(cards);
  const voice = useCardVoice();
  const [round, setRound] = useState(initial);
  const [finished, setFinished] = useState<RoundRecord>();
  const [celebrationDismissed, setCelebrationDismissed] = useState(false);
  const [pending, setPending] = useState<"draw" | "cancel" | "refresh">();
  const [failure, setFailure] = useState<"draw" | "cancel" | "stale" | "refresh">();
  const [prompt, setPrompt] = useState<"result" | "draws" | null>(null);
  const [cancelTarget, setCancelTarget] = useState<RoundRevision>();
  const [announcement, setAnnouncement] = useState<{ locale: typeof locale; message: string }>();
  const attempt = useRef<ReturnType<typeof prepareDraw>>(null);
  const writing = useRef(false);
  const lastAccepted = useRef(-Infinity);
  const language = useRef({ locale, t });
  const lastCard = (finished ?? round).drawn.at(-1);
  const shown = finished ?? round;
  const stale = failure === "stale" || failure === "refresh";

  useEffect(() => {
    language.current = { locale, t };
  }, [locale, t]);

  async function draw() {
    if (!database || writing.current || voice.speaking || finished || stale || cancelTarget) return;
    const now = performance.now();
    if (failure !== "draw" && now - lastAccepted.current < 400) return;
    lastAccepted.current = now;
    writing.current = true;
    setPending("draw");
    setFailure(undefined);
    const nextAttempt = attempt.current ?? prepareDraw(round);
    attempt.current = nextAttempt;
    try {
      const result = await commitDraw(database, nextAttempt);
      attempt.current = null;
      if (result.status === "active" || result.status === "finished") {
        const translator = language.current;
        setAnnouncement({
          locale: translator.locale,
          message: translator.t("drawAccepted", {
            number: result.round.drawn.at(-1)!,
            count: result.round.drawn.length,
          }),
        });
        const number = result.round.drawn.at(-1)!;
        const card = faces.get(number);
        voice.speak(
          cardDisplayName(number, card?.name) ?? translator.t("card", { number }),
          card?.name ? translator.locale : "es-MX",
        );
        if (result.status === "active") setRound(result.round);
        else setFinished(result.round);
      } else setFailure("stale");
    } catch {
      setFailure("draw");
    } finally {
      writing.current = false;
      setPending(undefined);
    }
  }

  async function refresh() {
    if (!database || writing.current) return;
    writing.current = true;
    setPending("refresh");
    try {
      const current = await readActiveRound(database);
      attempt.current = null;
      lastAccepted.current = -Infinity;
      if (current) setRound(current);
      else {
        const result = await readFinishedRound(database, round.roundNumber);
        if (result) setFinished(result);
        else router.replace("/rounds");
      }
      setFailure(undefined);
    } catch {
      setFailure("refresh");
    } finally {
      writing.current = false;
      setPending(undefined);
    }
  }

  async function cancel() {
    if (!database || !cancelTarget || writing.current) return;
    writing.current = true;
    setPending("cancel");
    setFailure(undefined);
    try {
      const result = await cancelRound(database, cancelTarget);
      setCancelTarget(undefined);
      if (result.status === "cancelled") router.replace("/rounds");
      else setFailure("stale");
    } catch {
      setFailure("cancel");
    } finally {
      writing.current = false;
      setPending(undefined);
    }
  }

  function ignoreKeyRepeat(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.repeat && (event.key === "Enter" || event.key === " ")) event.preventDefault();
  }

  return (
    <main id="main-content" tabIndex={-1} className={`content-frame ${feria.page}`}>
      <div className={styles.heading}>
        <CollectionLink className={collectionStyles.textLink} href="/rounds">
          {t("backToRounds")}
        </CollectionLink>
        <CollectionLink className={collectionStyles.textLink} href="/rounds/history">
          {t("historyTitle")}
        </CollectionLink>
      </div>
      <div className={feria.round}>
        <header className={styles.heading}>
          <div>
            <h1>{t("round", { number: shown.roundNumber })}</h1>
            <p className={styles.muted}>{t("tablesInPlay", { count: shown.participants.length })}</p>
          </div>
          {!finished && (
            <Button
              className={styles.cancel}
              variant="text"
              label="cancelRound"
              disabled={pending !== undefined || stale}
              onClick={(event) => {
                event.currentTarget.focus();
                setCancelTarget({ roundNumber: round.roundNumber, revision: round.revision });
              }}
            />
          )}
        </header>
        <section className={feria.deck}>
          <h2>{t("currentCard")}</h2>
          <div className={feria.current} role="region" aria-label={t("currentCard")}>
            {lastCard === undefined ? (
              <div className={styles.ready}>
                <Rosette /> <p>{t("drawReady")}</p>
              </div>
            ) : (
              <CardFace {...(faces.get(lastCard) ?? { number: lastCard })} />
            )}
          </div>
          <p className={styles.counts}>
            <span>{t("drawn", { count: shown.drawn.length })}</span>
            <span>{t("remaining", { count: deckSize - shown.drawn.length })}</span>
          </p>
          <div className={feria.drawControls}>
            {finished ? (
              <Button
                variant="primary"
                label="viewResult"
                onKeyDown={ignoreKeyRepeat}
                onClick={(event) => {
                  event.currentTarget.focus();
                  setCelebrationDismissed(true);
                  setPrompt("result");
                }}
              />
            ) : stale ? (
              <Button
                label="refreshRound"
                pending={pending === "refresh" ? "refreshingRound" : undefined}
                onClick={() => void refresh()}
              />
            ) : (
              <Button
                variant="primary"
                label={failure === "draw" ? "retryDraw" : "draw"}
                pending={pending === "draw" ? "drawing" : voice.speaking ? "callingCard" : undefined}
                onKeyDown={ignoreKeyRepeat}
                onClick={(event) => {
                  event.currentTarget.focus({ preventScroll: true });
                  void draw();
                }}
              />
            )}
            <button
              type="button"
              className={feria.voiceToggle}
              aria-label={t("readCardNames")}
              aria-pressed={voice.enabled}
              disabled={!voice.supported}
              title={t(!voice.supported ? "voiceUnavailable" : voice.enabled ? "voiceOn" : "voiceOff")}
              onClick={voice.toggle}
            >
              <svg
                viewBox="0 0 24 24"
                width="24"
                height="24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <path d="M11 4 5 9H2v6h3l6 5V4Z" strokeLinejoin="round" />
                {voice.enabled ? (
                  <path d="M15 8c3 2 3 6 0 8m3-11c5 4 5 10 0 14" strokeLinecap="round" />
                ) : (
                  <path d="m16 9 6 6m0-6-6 6" strokeLinecap="round" />
                )}
              </svg>
            </button>
          </div>
          {voice.failed && <Status>{t("voiceFailed")}</Status>}
          {failure === "draw" && <Status error>{t("drawSaveFailed")}</Status>}
          {stale && <Status error>{t(failure === "refresh" ? "roundsLoadFailed" : "staleRound")}</Status>}
          <span role="status" className="visually-hidden">
            {announcement && <span lang={announcement.locale}>{announcement.message}</span>}
          </span>
          <section className={feria.recent}>
            <div className={styles.stack}>
              <h2>{t("recentDraws")}</h2>
              {shown.drawn.length ? (
                <IllustratedDraws numbers={shown.drawn.slice(-3)} label={t("recentDraws")} />
              ) : (
                <p className={styles.muted}>{t("noRecentDraws")}</p>
              )}
            </div>
            {shown.drawn.length > 0 && (
              <Button
                variant="text"
                aria-label={t("drawHistory", { count: shown.drawn.length })}
                onClick={(event) => {
                  event.currentTarget.focus();
                  setPrompt("draws");
                }}
              >
                {t("viewAllDraws")}
              </Button>
            )}
          </section>
        </section>
        <PlayTables participants={shown.participants} drawn={shown.drawn} cards={faces} result={finished} />
      </div>
      {finished && !celebrationDismissed && <VictoryConfetti />}
      {prompt === "draws" && (
        <Dialog title={t("orderedDraws")} onDismiss={() => setPrompt(null)}>
          <IllustratedDraws numbers={shown.drawn} />
        </Dialog>
      )}
      {prompt === "result" && finished && (
        <RoundSummary round={finished} cards={faces} onDismiss={() => setPrompt(null)} />
      )}
      {cancelTarget && (
        <Dialog
          variant="confirmation"
          title={t("cancelRound")}
          description={t("cancelScope", {
            number: cancelTarget.roundNumber,
            count: round.participants.length,
          })}
          onDismiss={() => {
            if (!writing.current) setCancelTarget(undefined);
          }}
          actions={
            <>
              <Button
                data-initial-focus
                label="keepRound"
                disabled={pending === "cancel"}
                onClick={() => {
                  setCancelTarget(undefined);
                  if (failure === "cancel") setFailure(undefined);
                }}
              />
              <Button
                variant="danger"
                label="cancelRound"
                pending={pending === "cancel" ? "cancellingRound" : undefined}
                onClick={() => void cancel()}
              />
            </>
          }
        >
          {failure === "cancel" && <Status error>{t("cancelRoundFailed")}</Status>}
        </Dialog>
      )}
    </main>
  );
}

function VictoryConfetti() {
  const [visible, setVisible] = useState(
    () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [gentle, setGentle] = useState(false);
  const [viewport, setViewport] = useState(() => ({
    width: window.innerWidth,
    height: window.innerHeight,
  }));
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const handleChange = () => setVisible(!preference.matches);
    const handleResize = () => setViewport({ width: window.innerWidth, height: window.innerHeight });
    preference.addEventListener("change", handleChange);
    window.addEventListener("resize", handleResize);
    const timer = window.setTimeout(() => setGentle(true), 3000);
    return () => {
      preference.removeEventListener("change", handleChange);
      window.removeEventListener("resize", handleResize);
      window.clearTimeout(timer);
    };
  }, []);
  if (!visible) return null;
  return (
    <Confetti
      aria-hidden="true"
      style={{ position: "fixed", width: "100%", height: "100%", zIndex: 5, pointerEvents: "none" }}
      colors={["#e39c19", "#ffd16b", "#d34b32", "#158267", "#2988af", "#ec6580"]}
      data-celebration={gentle ? "gentle" : "burst"}
      width={viewport.width}
      height={viewport.height}
      // Spread the release and replenishment across a tall curtain.
      confettiSource={{ x: 0, y: 0, w: viewport.width, h: viewport.height * (gentle ? 0.65 : 0.85) }}
      recycle
      numberOfPieces={gentle ? 80 : 240}
      frameRate={30}
      tweenDuration={1500}
      gravity={0.045}
      friction={0.985}
      initialVelocityX={1.5}
      initialVelocityY={{ min: 0.6, max: 1.6 }}
    />
  );
}

function IllustratedDraws({ numbers, label }: { numbers: readonly number[]; label?: string }) {
  const { t } = useLanguage();
  return (
    <ol className={feria.draws} aria-label={label ?? t("orderedDraws")}>
      {numbers.map((number) => (
        <li key={number}>
          <CardIllustration number={number} compact />
          <span aria-label={t("card", { number })}>{number}</span>
        </li>
      ))}
    </ol>
  );
}
