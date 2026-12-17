import english from "./en-US/common.json";
import spanish from "./es-MX/common.json";
import englishStorage from "./en-US/storage.json";
import spanishStorage from "./es-MX/storage.json";
import englishCollection from "./en-US/collection.json";
import spanishCollection from "./es-MX/collection.json";
import englishRounds from "./en-US/rounds.json";
import spanishRounds from "./es-MX/rounds.json";
import englishSimulations from "./en-US/simulations.json";
import spanishSimulations from "./es-MX/simulations.json";
import englishPhotos from "./en-US/photos.json";
import spanishPhotos from "./es-MX/photos.json";
import { formatNumber, selectPlural, type Locale } from "./format";

export type MessageKey = keyof typeof english | keyof typeof englishStorage | keyof typeof englishCollection | keyof typeof englishRounds | keyof typeof englishSimulations | keyof typeof englishPhotos;

type PluralMessage = { one: string; other: string };
type Message = string | PluralMessage;
type Values = Record<string, string | number>;

const catalogs = {
  "en-US": { ...english, ...englishStorage, ...englishCollection, ...englishRounds, ...englishSimulations, ...englishPhotos },
  "es-MX": { ...spanish, ...spanishStorage, ...spanishCollection, ...spanishRounds, ...spanishSimulations, ...spanishPhotos },
} satisfies Record<Locale, Record<MessageKey, Message>>;

export function translate(locale: Locale, key: MessageKey, values: Values = {}) {
  const entry = catalogs[locale][key];
  const text = typeof entry === "string"
    ? entry
    : selectPlural(locale, Number(values.count)) === "one" ? entry.one : entry.other;

  return text.replace(/\{(\w+)\}/g, (placeholder, name: string) => {
    const value = values[name];
    return typeof value === "number" ? formatNumber(locale, value) : value ?? placeholder;
  });
}
