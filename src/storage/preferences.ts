import { locales, type Locale } from "@/i18n/format";
import { preferenceKey, transactionStores, type LoteriaDatabase } from "./schema";
import { withTransaction } from "./transactions";

export async function loadLanguage(database: LoteriaDatabase): Promise<Locale> {
  const preference = await withTransaction(database, transactionStores.preferences, "readonly",
    (transaction) => transaction.objectStore("preferences").get(preferenceKey));
  return locales.find((locale) => locale === preference?.language) ?? "en-US";
}

export async function saveLanguage(database: LoteriaDatabase, language: Locale): Promise<void> {
  await withTransaction(database, transactionStores.preferences, "readwrite",
    (transaction) => transaction.objectStore("preferences").put({ key: preferenceKey, language }));
}
