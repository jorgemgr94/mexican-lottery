"use client";

import { tableDisplayName } from "@/domain/tableNames";

import { useId } from "react";
import { toggleSelection } from "@/domain/snapshots";
import styles from "@/features/collection.module.css";
import { useLanguage } from "@/i18n/LanguageProvider";
import type { TableSnapshot } from "@/storage/schema";
import type { DisplayCard } from "./CardFace";
import { CollectionLink } from "./CollectionNavigation";
import { TableGrid } from "./TableGrid";

export function TableSelector({
  tables,
  cards,
  selection,
  readOnly,
}: {
  tables: readonly TableSnapshot[];
  cards: ReadonlyMap<number, DisplayCard>;
  readOnly?: boolean;
  selection?: {
    selected: ReadonlySet<number>;
    onChange: (ids: Set<number>) => void;
    limit?: number;
    disabled?: boolean;
  };
}) {
  const { t } = useLanguage();
  const group = useId();

  return (
    <ul className={styles.tables} role="list" aria-label={t("tablesTitle")}>
      {tables.map((table) => {
        const title = tableDisplayName(table, t("table", { number: table.id }));
        const input = `${group}-${table.id}`;
        const selected = selection?.selected.has(table.id);
        const disabled = Boolean(
          selection?.disabled ||
          (selection?.limit && !selected && selection.selected.size >= selection.limit),
        );
        return (
          <li
            key={table.id}
            className={selection ? `${styles.panel} ${styles.selectableTable}` : styles.panel}
          >
            {selection ? (
              <div className={styles.tableTitle}>
                <input
                  id={input}
                  type="checkbox"
                  aria-label={title}
                  checked={selected}
                  disabled={disabled}
                  onChange={() => selection.onChange(toggleSelection(selection.selected, table.id))}
                />
                <label htmlFor={input}>{title}</label>
              </div>
            ) : (
              <h2>{title}</h2>
            )}
            <TableGrid label={title} cells={table.cells.map((number) => cards.get(number) ?? { number })} />
            {!selection && !readOnly && (
              <CollectionLink className={styles.textLink} href={`/tables/${table.id}`}>
                {table.name
                  ? t("editNamedTable", { table: table.name })
                  : t("editTable", { number: table.id })}
              </CollectionLink>
            )}
          </li>
        );
      })}
    </ul>
  );
}
