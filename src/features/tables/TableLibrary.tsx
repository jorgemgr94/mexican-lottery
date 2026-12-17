"use client";

import { Rosette } from "@/components/CardFace";
import { CollectionLink } from "@/components/CollectionNavigation";
import { TableSelector } from "@/components/TableSelector";
import { useLanguage } from "@/i18n/LanguageProvider";
import { listCards } from "@/storage/cards";
import type { CardRecord, LoteriaDatabase, TableRecord } from "@/storage/schema";
import { listTables } from "@/storage/tables";
import { CollectionFeedback } from "../CollectionFeedback";
import { useCardFaces, useCollectionResource } from "../collectionState";
import styles from "../collection.module.css";

async function readCollection(database: LoteriaDatabase) {
  const [tables, cards] = await Promise.all([listTables(database), listCards(database)]);
  return { tables, cards };
}

export function TableLibrary() {
  const { t } = useLanguage();
  const { resource, retry } = useCollectionResource(readCollection);

  return (
    <main id="main-content" tabIndex={-1} className={`content-frame ${styles.page}`}>
      <div className={styles.headingRow}>
        <h1>{t("tablesTitle")}</h1>
        {resource.status === "ready" && resource.data.tables.length > 0
          && <CollectionLink className={styles.primaryLink} href="/tables/new">{t("addTable")}</CollectionLink>}
      </div>
      {resource.status === "ready" ? <TableList {...resource.data} />
        : <CollectionFeedback error={resource.status === "error"} retry={retry} />}
    </main>
  );
}

function TableList({ tables, cards }: { tables: readonly TableRecord[]; cards: readonly CardRecord[] }) {
  const { t } = useLanguage();
  const faces = useCardFaces(cards);

  if (!tables.length) return (
    <div className={`${styles.panel} ${styles.empty}`}>
      <Rosette />
      <h2>{t("noTables")}</h2>
      <p>{t("noTablesHelp")}</p>
      <CollectionLink className={styles.primaryLink} href="/tables/new">{t("addTable")}</CollectionLink>
    </div>
  );

  return (
    <>
      <p className={styles.secondaryText}>{t("tableCount", { count: tables.length })}</p>
      <TableSelector tables={tables} cards={faces} />
    </>
  );
}
