import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Lang } from '@/lib/translations';

interface LanguageState {
  lang: Lang;
  setLang: (lang: Lang) => void;
  toggle: () => void;
}

export const useLanguageStore = create<LanguageState>()(
  persist(
    (set, get) => ({
      lang: 'en',
      setLang: (lang) => set({ lang }),
      toggle: () => set({ lang: get().lang === 'ko' ? 'en' : 'ko' }),
    }),
    { name: 'carebridge-lang' }
  )
);
