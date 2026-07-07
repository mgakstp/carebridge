/* eslint-disable @typescript-eslint/no-unused-vars */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface TranslationCacheState {
  cache: Record<string, string>;
  get: (text: string, lang: string) => string | undefined;
  set: (text: string, lang: string, translated: string) => void;
  setMany: (pairs: { original: string; translated: string }[], lang: string) => void;
}

export const useTranslationCache = create<TranslationCacheState>()(
  persist(
    (_set, _get) => ({
      cache: {},
      get: (_text, _lang) => undefined,
      set: (_text, _lang, _translated) => {},
      setMany: (_pairs, _lang) => {},
    }),
    { name: 'carebridge-translations' }
  )
);
