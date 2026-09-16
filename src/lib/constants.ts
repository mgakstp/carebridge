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

// Default target of the "Continue as Guest" login. Every guest visitor lands on
// this same user row (which is also the admin's Google account), so guest mode
// is tracked per-session via session.user.isGuest -- see lib/auth.ts.
export const GUEST_USER_ID =
  process.env.NEXT_PUBLIC_GUEST_USER_ID || '5b5424ce-c776-4c1d-b84a-199870263362';
