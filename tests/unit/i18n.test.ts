/// <reference types="vite/client" />

import { describe, expect, test } from "vitest";
import { formatDate, formatNumber, formatPercent, locales, selectPlural } from "@/i18n/format";
import { translate } from "@/i18n/messages";

type Catalog = Record<string, string | Record<string, string>>;
const catalogs = import.meta.glob<Catalog>("../../src/i18n/*/*.json", { eager: true, import: "default" });
const namespaces = new Set(Object.keys(catalogs).map((path) => path.split("/").at(-1)));

function placeholders(message: string) {
  return [...message.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
}

for (const namespace of namespaces) {
  test(`${namespace} has matching keys, plural branches and placeholders`, () => {
    const english = catalogs[`../../src/i18n/en-US/${namespace}`];
    const spanish = catalogs[`../../src/i18n/es-MX/${namespace}`];
    expect(english).toBeDefined();
    expect(spanish).toBeDefined();
    expect(Object.keys(spanish).sort()).toEqual(Object.keys(english).sort());

    for (const [key, original] of Object.entries(english)) {
      const options = (message: Catalog[string]) => typeof message === "string" ? { message } : message;
      const source = options(original);
      const translated = options(spanish[key]);
      expect(Object.keys(translated).sort(), key).toEqual(Object.keys(source).sort());
      if (typeof original !== "string") expect(Object.keys(source).sort(), key).toEqual(["one", "other"]);
      for (const [form, message] of Object.entries(source)) {
        expect(message.trim(), key).not.toBe("");
        expect(translated[form].trim(), key).not.toBe("");
        expect(placeholders(translated[form]), key).toEqual(placeholders(message));
      }
    }
  });
}

describe.each(locales)("%s formatting", (locale) => {
  test("formats dates in UTC and rounds display precision", () => {
    expect(formatDate(locale, "2026-12-16T02:00:00Z"))
      .toBe(locale === "en-US" ? "Dec 16, 2026" : "16 dic 2026");
    expect(formatNumber(locale, 12345.678)).toBe("12,345.68");
    expect(formatPercent(locale, 1 / 3)).toBe("33.33%");
  });

  test("uses full singular and plural phrases", () => {
    expect([0, 1, 2].map((count) => selectPlural(locale, count))).toEqual(["other", "one", "other"]);
    const messages = locale === "en-US"
      ? ["0 rounds compared", "1 round compared", "2 rounds compared"]
      : ["0 partidas comparadas", "1 partida comparada", "2 partidas comparadas"];
    expect([0, 1, 2].map((count) => translate(locale, "roundsCompared", { count }))).toEqual(messages);
  });
});
