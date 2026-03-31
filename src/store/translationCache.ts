import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface TranslationCacheState {
  cache: Record<string, string>; // key: `${lang}:${originalText}`
  get: (text: string, lang: string) => string | undefined;
  set: (text: string, lang: string, translated: string) => void;
  setMany: (pairs: { original: string; translated: string }[], lang: string) => void;
}

export const useTranslationCache = create<TranslationCacheState>()(
  persist(
    (set, get) => ({
      cache: {},
      get: (text, lang) => get().cache[`${lang}:${text}`],
      set: (text, lang, translated) =>
        set((s) => ({ cache: { ...s.cache, [`${lang}:${text}`]: translated } })),
      setMany: (pairs, lang) =>
        set((s) => {
          const next = { ...s.cache };
          pairs.forEach(({ original, translated }) => {
            next[`${lang}:${original}`] = translated;
          });
          return { cache: next };
        }),
    }),
    { name: 'carebridge-translations' }
  )
);
