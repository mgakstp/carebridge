export const CANCER_TYPES = [
  '간암',
  '갑상선암',
  '대장암',
  '위암',
  '유방암',
  '자궁암',
  '폐암',
  '췌장암',
  '전립선암',
] as const;

export type CancerType = (typeof CANCER_TYPES)[number];

export const SYMPTOMS = [
  'Fatigue',
  'Nausea',
  'Vomiting',
  'Appetite Loss',
  'Constipation',
  'Diarrhea',
  'Numbness',
  'Joint Pain',
  'Muscle Pain',
  'Headache',
  'Dizziness',
  'Insomnia',
  'Anxiety',
  'Depression',
  'Mouth Sores',
  'Skin Changes',
  'Swelling',
] as const;

export const RED_FLAG_SYMPTOMS = [
  'Difficulty Breathing',
  'Fever (>39°C)',
  'Severe Bleeding',
  'Decreased Consciousness',
  'Sudden Paralysis/Numbness',
] as const;

export const MEAL_OPTIONS = ['Good', 'Fair', 'Poor'] as const;

export function hasRedFlag(symptoms: string[], painLevel: number): boolean {
  return (
    painLevel >= 9 ||
    symptoms.some((s) => (RED_FLAG_SYMPTOMS as readonly string[]).includes(s))
  );
}
