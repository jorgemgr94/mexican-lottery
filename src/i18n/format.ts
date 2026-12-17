export const locales = ["en-US", "es-MX"] as const;
export type Locale = (typeof locales)[number];

export function formatNumber(locale: Locale, value: number) {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(value);
}

export function formatPercent(locale: Locale, ratio: number) {
  return new Intl.NumberFormat(locale, {
    style: "percent",
    maximumFractionDigits: 2,
  }).format(ratio);
}

export function formatDate(locale: Locale, date: Date | string | number) {
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" })
    .format(date instanceof Date ? date : new Date(date));
}

export function selectPlural(locale: Locale, count: number) {
  return new Intl.PluralRules(locale).select(count);
}
