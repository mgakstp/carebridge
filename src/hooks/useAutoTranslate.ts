// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function useAutoTranslate(_texts: (string | null | undefined)[]) {
  return (text: string | null | undefined): string => text ?? '';
}
