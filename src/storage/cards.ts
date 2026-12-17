import { isCardName, isCardNumber } from "@/domain/collection";
import { transactionStores, type LoteriaDatabase } from "./schema";
import { withTransaction } from "./transactions";

export function listCards(database: LoteriaDatabase) {
  return withTransaction(database, transactionStores.cards, "readonly",
    (transaction) => transaction.objectStore("cards").getAll());
}

export function getCard(database: LoteriaDatabase, number: number) {
  if (!isCardNumber(number)) return Promise.resolve(undefined);
  return withTransaction(database, transactionStores.cards, "readonly",
    (transaction) => transaction.objectStore("cards").get(number));
}

export function updateCard(database: LoteriaDatabase, number: number, { name }: { name: string }) {
  if (!isCardNumber(number)) throw new RangeError("Invalid card number");
  if (!isCardName(name)) throw new RangeError("Invalid card name");

  return withTransaction(database, transactionStores.cards, "readwrite", async (transaction) => {
    const store = transaction.objectStore("cards");
    const previous = await store.get(number);
    if (!previous) return undefined;

    const card = { ...previous, name, updatedAt: new Date().toISOString() };
    await store.put(card);
    return card;
  });
}
