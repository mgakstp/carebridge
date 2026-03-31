export function useAutoTranslate(_texts: (string | null | undefined)[]) {
  return (text: string | null | undefined): string => text ?? '';
}
