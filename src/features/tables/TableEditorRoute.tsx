"use client";

import { useCallback } from "react";
import { CollectionLink } from "@/components/CollectionNavigation";
import { useLanguage } from "@/i18n/LanguageProvider";
import { listCards } from "@/storage/cards";
import type { LoteriaDatabase } from "@/storage/schema";
import { getTable } from "@/storage/tables";
import { CollectionFeedback } from "../CollectionFeedback";
import { useCollectionResource } from "../collectionState";
import styles from "../collection.module.css";
import { TableEditor } from "./TableEditor";

export function TableEditorRoute({ id, startWithPhoto }: { id?: number; startWithPhoto?: boolean }) {
  const { t } = useLanguage();
  const read = useCallback(async (database: LoteriaDatabase) => {
    const [cards, table] = await Promise.all([listCards(database), id === undefined ? undefined : getTable(database, id)]);
    return { cards, table };
  }, [id]);
  const { resource, retry } = useCollectionResource(read);

  if (resource.status === "ready") {
    if (id !== undefined && !resource.data.table) return <MissingTable />;
    return <TableEditor key={id ?? "new"} initial={resource.data.table} cards={resource.data.cards} startWithPhoto={startWithPhoto} />;
  }

  return (
    <main id="main-content" tabIndex={-1} className={`content-frame ${styles.page}`}>
      <CollectionLink className={styles.textLink} href="/tables">{t("backToTables")}</CollectionLink>
      <h1>{id === undefined ? t("emptyTable") : t("editTable", { number: id })}</h1>
      <CollectionFeedback error={resource.status === "error"} retry={retry} />
    </main>
  );
}

export function MissingTable() {
  const { t } = useLanguage();
  return (
    <main id="main-content" tabIndex={-1} className={`content-frame ${styles.page}`}>
      <h1>{t("tablesTitle")}</h1>
      <div className={`${styles.panel} ${styles.empty}`}>
        <p>{t("tableMissing")}</p>
        <CollectionLink className={styles.primaryLink} href="/tables">{t("backToTables")}</CollectionLink>
      </div>
    </main>
  );
}
