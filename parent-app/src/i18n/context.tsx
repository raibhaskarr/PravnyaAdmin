import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { en, type TranslationKey } from "./en";
import { hi } from "./hi";

// Tiny i18n layer. No vendor library: the parent app has roughly a hundred strings worth
// translating today, and a 200-line hook stays clearer than pulling in react-intl or i18next.
//
// The hook returns a `t(key, vars?)` function that falls back to English when a key isn't in the
// target dict, so a partially-translated screen never shows a raw key to the parent. The current
// language is persisted to localStorage so the UI doesn't flash English on reload while the
// profile call is in flight; once profile.languagePref lands, it wins.

export type Lang = "en" | "hi";

type Ctx = {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
};

const STORAGE_KEY = "pv-lang";

const LanguageContext = createContext<Ctx | null>(null);

function readStored(): Lang {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return v === "hi" ? "hi" : "en";
  } catch {
    return "en";
  }
}

function format(template: string, vars?: Record<string, string | number>): string {
  if (!vars) return template;
  let out = template;
  for (const [k, v] of Object.entries(vars)) out = out.replace(new RegExp(`\\{${k}\\}`, "g"), String(v));
  return out;
}

export function LanguageProvider({ children, lang: controlled }: { children: ReactNode; lang?: Lang }) {
  const [lang, setLangState] = useState<Lang>(controlled ?? readStored());

  // Keep in sync when a prop-driven lang (e.g. from the signed-in profile) changes.
  useEffect(() => {
    if (controlled && controlled !== lang) setLangState(controlled);
  }, [controlled]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // storage blocked -- the state still updates, the next reload defaults to "en"
    }
  }, []);

  const t = useCallback<Ctx["t"]>(
    (key, vars) => {
      const template = (lang === "hi" ? hi[key] : undefined) ?? en[key] ?? key;
      return format(template, vars);
    },
    [lang]
  );

  return <LanguageContext.Provider value={{ lang, setLang, t }}>{children}</LanguageContext.Provider>;
}

// Fallback so a component rendered outside a provider (in a test, or during a bare error page)
// still gets English strings instead of throwing. The production app wraps once at the root
// (main.tsx), so this only matters for tests.
const FALLBACK: Ctx = {
  lang: "en",
  setLang: () => undefined,
  t: (key, vars) => format(en[key] ?? key, vars)
};

export function useLanguage() {
  return useContext(LanguageContext) ?? FALLBACK;
}

export function useT() {
  return useLanguage().t;
}
