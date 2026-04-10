import { createClient } from '@supabase/supabase-js';

// Server-only — bypass RLS with service_role key
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  {
    db: { schema: 'care_bridge' },
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);

// Shared helper - get all patients
export async function getPatients(userId: string) {
  const { data } = await supabase
    .from('Patient')
    .select('*')
    .eq('userId', userId)
    .order('createdAt', { ascending: false });

  return (data || []) as {
    id: number;
    userId: string;
    nickname: string;
    ageGroup: string | null;
    cancerType: string | null;
    treatmentStage: string | null;
    createdAt: string;
    updatedAt: string;
  }[];
}

// Legacy and active patient support - get patient by ID or first patient
export async function getPatient(userId: string, patientId?: string | number | null) {
  const patients = await getPatients(userId);
  if (!patients.length) return null;

  if (patientId) {
    const pId = typeof patientId === 'string' ? parseInt(patientId, 10) : patientId;
    return patients.find((p) => p.id === pId) || patients[0];
  }

  return patients[0];
}
