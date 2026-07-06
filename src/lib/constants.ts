export const CANCER_TYPES = [
  'Liver Cancer',
  'Thyroid Cancer',
  'Colorectal Cancer',
  'Stomach Cancer',
  'Breast Cancer',
  'Uterine Cancer',
  'Lung Cancer',
  'Pancreatic Cancer',
  'Prostate Cancer',
  'Other',
] as const;

export type CancerType = (typeof CANCER_TYPES)[number];

export const MEAL_OPTIONS = ['Good', 'Fair', 'Poor'] as const;

export function hasRedFlag(painLevel: number): boolean {
  return painLevel >= 9;
}
