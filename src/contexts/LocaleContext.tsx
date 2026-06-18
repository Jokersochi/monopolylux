import {
    getMessages,
    getStoredLocale,
    setStoredLocale,
    type Locale,
    type Messages,
} from "@/i18n";
import { createContext, useCallback, useContext, useState } from "react";

interface LocaleContextValue {
  locale: Locale;
  setLocale: (l: Locale) => void;
  messages: Messages;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(getStoredLocale());

  const setLocale = useCallback((l: Locale) => {
    setStoredLocale(l);
    setLocaleState(l);
  }, []);

  const value: LocaleContextValue = {
    locale,
    setLocale,
    messages: getMessages(locale),
  };

  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  );
}

export function useLocale() {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error("useLocale must be used within LocaleProvider");
  return ctx;
}
