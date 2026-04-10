import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Lang } from '@/lib/translations';

interface LanguageState {
  lang: Lang;
  setLang: (lang: Lang) => void;
}

export const useLanguageStore = create<LanguageState>()(
  persist(
    (set) => ({
      lang: 'en' as Lang,
      setLang: (lang) => set({ lang }),
    }),
    { name: 'carebridge-lang' }
  )
);
