import { en } from "./locales/en";
import { ru } from "./locales/ru";

export type Locale = "ru" | "en";

type WidenLocaleLiterals<T> = T extends string
  ? string
  : T extends number
    ? number
    : T extends boolean
      ? boolean
      : T extends readonly (infer U)[]
        ? readonly WidenLocaleLiterals<U>[]
        : T extends object
          ? { [K in keyof T]: WidenLocaleLiterals<T[K]> }
          : T;

export type Messages = WidenLocaleLiterals<typeof ru>;

const messages: Record<Locale, Messages> = { ru, en };

const LOCALE_KEY = "monopolylux_locale";

export function getStoredLocale(): Locale {
  try {
    const s = localStorage.getItem(LOCALE_KEY);
    if (s === "en" || s === "ru") return s;
  } catch {
    // ignore
  }
  return "ru";
}

export function setStoredLocale(locale: Locale) {
  try {
    localStorage.setItem(LOCALE_KEY, locale);
  } catch {
    // ignore
  }
}

export function getMessages(locale: Locale): Messages {
  return messages[locale] ?? ru;
}

// Simple nested key lookup: "home.title" -> ru.home.title
export function t(m: Messages, key: string): string {
  const parts = key.split(".");
  let v: unknown = m;
  for (const p of parts) {
    if (v == null || typeof v !== "object") return key;
    v = (v as Record<string, unknown>)[p];
  }
  return typeof v === "string" ? v : key;
}
