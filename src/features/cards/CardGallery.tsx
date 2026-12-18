"use client";

import { cardDisplayName } from "@/domain/deckNames";
import { useMemo, useState } from "react";
import { TextInput } from "@/components/Controls";
import { matchesCard } from "@/domain/cardSearch";
import { CardFace } from "@/components/CardFace";
import { useLanguage } from "@/i18n/LanguageProvider";
import { listCards } from "@/storage/cards";
import type { CardRecord } from "@/storage/schema";
import { CollectionFeedback } from "../CollectionFeedback";
import { useCardFaces, useCollectionResource } from "../collectionState";
import styles from "../collection.module.css";
import { CardEditor } from "./CardEditor";

export function CardGallery() {
  const { t } = useLanguage();
  const { resource, retry } = useCollectionResource(listCards);

  return (
    <main id="main-content" tabIndex={-1} className={`content-frame ${styles.page}`}>
      <div className={styles.heading}>
        <h1>{t("cardLibrary")}</h1>
        <p>{t("cardLibraryHelp")}</p>
      </div>
      {resource.status === "ready" ? <CardList records={resource.data} />
        : <CollectionFeedback error={resource.status === "error"} retry={retry} />}
    </main>
  );
}

function CardList({ records }: { records: readonly CardRecord[] }) {
  const { t } = useLanguage();
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<number>();
  const [updates, setUpdates] = useState<Record<number, CardRecord>>({});
  const cards = useMemo(() => records.map((card) => updates[card.number] ?? card), [records, updates]);
  const faces = useCardFaces(cards);
  const opened = cards.find((card) => card.number === selected);

  return (
    <>
      <p className={styles.secondaryText}>{t("deckCount", { count: cards.length })}</p>
      <TextInput label="searchCards" type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
      <ul role="list" aria-label={t("cardLibrary")} className={styles.gallery}>
        {cards.filter((card) => matchesCard(card.number, card.name, search)).map((card) => {
          const numberLabel = t("card", { number: card.number });
          const name = cardDisplayName(card.number, card.name);
          const label = name ? `${numberLabel}, ${name}` : numberLabel;
          return (
            <li key={card.number}>
              <button type="button" className={styles.cardButton}
                aria-label={label}
                onClick={(event) => { event.currentTarget.focus(); setSelected(card.number); }}>
                <CardFace {...(faces.get(card.number) ?? { number: card.number })} />
              </button>
            </li>
          );
        })}
      </ul>
      {opened && <CardEditor key={opened.number} card={opened}
        onSave={(card) => setUpdates((current) => ({ ...current, [card.number]: card }))}
        onClose={() => setSelected(undefined)} />}
    </>
  );
}
