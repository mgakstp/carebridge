import { createClient } from '@supabase/supabase-js';

// 서버 전용 — service_role 키로 RLS 우회
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);

// 공용 헬퍼 - 모든 환자 목록 가져오기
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
    canStrength: boolean;
    createdAt: string;
    updatedAt: string;
  }[];
}

// 레거시 및 활성 환자 지원 - 특정 ID 또는 첫 번째 환자 정보 가져오기
export async function getPatient(userId: string, patientId?: string | number | null) {
  const patients = await getPatients(userId);
  if (!patients.length) return null;

  if (patientId) {
    const pId = typeof patientId === 'string' ? parseInt(patientId, 10) : patientId;
    return patients.find((p) => p.id === pId) || patients[0];
  }

  return patients[0];
}
