import type { TableSnapshot } from "@/storage/schema";

export function tableDisplayName(table: Pick<TableSnapshot, "id" | "name">, fallback: string) {
  return table.name?.trim() || fallback;
}
