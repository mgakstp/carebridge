import { translations, type TranslationKey } from '@/lib/translations';

export function useT() {
  return (key: TranslationKey): string => translations[key];
}
