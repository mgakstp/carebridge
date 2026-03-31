export const SYMPTOMS = [
  '피로감',
  '메스꺼움',
  '구토',
  '식욕부진',
  '변비',
  '설사',
  '손발저림',
  '관절통',
  '근육통',
  '두통',
  '어지러움',
  '불면',
  '불안',
  '우울감',
  '구내염',
  '피부변화',
  '부종',
] as const;

export const RED_FLAG_SYMPTOMS = [
  '호흡 곤란',
  '39도 이상 발열',
  '심한 출혈',
  '의식 저하',
  '갑작스러운 마비/감각 이상',
] as const;

export const MEAL_OPTIONS = [
  { value: 'good', label: '잘 먹음' },
  { value: 'fair', label: '보통' },
  { value: 'poor', label: '잘 못 먹음' },
] as const;

export function hasRedFlag(symptoms: string[], painLevel: number): boolean {
  return (
    painLevel >= 9 ||
    symptoms.some((s) => (RED_FLAG_SYMPTOMS as readonly string[]).includes(s))
  );
}
