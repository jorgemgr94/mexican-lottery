import { deckSize, isCardNumber } from "./collection";

export type BoundedIndex = (exclusiveMaximum: number) => number;

export function isDeck(deck: readonly unknown[]): deck is readonly number[] {
  return deck.length === deckSize && new Set(deck).size === deckSize && Array.from(deck).every(isCardNumber);
}

export function shuffleDeck(index: BoundedIndex): number[] {
  const deck = Array.from({ length: deckSize }, (_, position) => position + 1);
  for (let last = deck.length - 1; last > 0; last -= 1) {
    const pick = index(last + 1);
    if (!Number.isInteger(pick) || pick < 0 || pick > last) throw new RangeError("Invalid shuffle index");
    [deck[last], deck[pick]] = [deck[pick], deck[last]];
  }
  return deck;
}
