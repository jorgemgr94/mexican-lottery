import { cardDisplayName } from "./deckNames";

const normalize = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase().trim();

export function matchesCard(number: number, customName: string | undefined, query: string) {
  const search = normalize(query);
  return !search || String(number) === search ||
    normalize(cardDisplayName(number) ?? "").includes(search) ||
    normalize(customName ?? "").includes(search);
}
