export const deckSize = 54;
export const tableSize = 16;

export function isCardNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= deckSize;
}

export function isCardName(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export function isTableId(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

export type CellIssue = "missing" | "invalid" | "repeated";
export type CellIssues = Partial<Record<number, CellIssue>>;
type LayoutValidation =
  | { ok: true; cells: number[]; setKey: string }
  | { ok: false; issues: CellIssues };

export function canonicalSetKey(cells: readonly number[]) {
  return cells.toSorted((left, right) => left - right).join(",");
}

export function validateLayout(values: readonly unknown[]): LayoutValidation {
  const issues: CellIssues = {};
  const cells: number[] = [];
  const firstPosition = new Map<number, number>();

  for (let index = 0; index < tableSize; index += 1) {
    const value = values[index];
    if (!isCardNumber(value)) {
      issues[index] = value == null ? "missing" : "invalid";
      continue;
    }

    const first = firstPosition.get(value);
    if (first === undefined) firstPosition.set(value, index);
    else {
      issues[first] = "repeated";
      issues[index] = "repeated";
    }
    cells.push(value);
  }

  if (values.length > tableSize || Object.keys(issues).length > 0) return { ok: false, issues };
  return { ok: true, cells, setKey: canonicalSetKey(cells) };
}
