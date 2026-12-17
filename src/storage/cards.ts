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

export class CardPictureError extends Error {
  constructor(cause: unknown) {
    super("The card picture could not be opened", { cause });
    this.name = "CardPictureError";
  }
}

async function decodePicture(picture: Blob) {
  const url = URL.createObjectURL(picture);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function updateCard(
  database: LoteriaDatabase,
  number: number,
  changes: { name?: string; picture?: Blob },
  decode = decodePicture,
) {
  if (!isCardNumber(number)) throw new RangeError("Invalid card number");
  if (changes.name !== undefined && !isCardName(changes.name)) throw new RangeError("Invalid card name");

  const { name, picture } = changes;
  let decoded: Blob | undefined;
  if (picture) {
    try {
      await decode(picture);
      decoded = picture.slice(0, picture.size, picture.type);
    } catch (cause) {
      throw new CardPictureError(cause);
    }
  }

  return withTransaction(database, transactionStores.cards, "readwrite", async (transaction) => {
    const store = transaction.objectStore("cards");
    const previous = await store.get(number);
    if (!previous) return undefined;

    const card = {
      ...previous,
      ...(name !== undefined ? { name } : {}),
      ...(decoded !== undefined ? { picture: decoded } : {}),
      updatedAt: new Date().toISOString(),
    };
    await store.put(card);
    return card;
  });
}
