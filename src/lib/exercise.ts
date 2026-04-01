import { supabase } from '@/lib/supabase';
import { hasRedFlag } from '@/lib/constants';
import { recommendExercises } from '@/lib/ai';

export async function getTodayRecommendations(
  patientId: number,
  symptoms: string[],
  canStrength: boolean,
  painLevel: number,
  condition: number = 3
) {
  if (hasRedFlag(symptoms, painLevel)) {
    return { hasRedFlag: true, exercises: [] };
  }

  try {
    // 1. DB에서 모든 운동 목록 조회
    const { data: allExercises } = await supabase.from('Exercise').select('*');
    if (!allExercises || allExercises.length === 0) {
      return { hasRedFlag: false, exercises: [] };
    }

    // 2. AI에게 추천 요청 (DB 목록 + 난이도/시간 정보 포함)
    const aiRecommendations = await recommendExercises(symptoms, painLevel, canStrength, allExercises, condition);

    // 3. AI가 추천한 이름과 일치하는 DB 운동의 ID를 매칭
    const recommendedWithId = aiRecommendations.map((aiEx) => {
      const match = allExercises.find((dbEx) => dbEx.name.toLowerCase() === aiEx.name.toLowerCase());
      return match ? { ...match } : { ...aiEx, id: 0 };
    });

    return { hasRedFlag: false, exercises: recommendedWithId };
  } catch (err) {
    console.error('[exercise] AI 추천 실패:', err);
    return { hasRedFlag: false, exercises: [], aiError: true };
  }
}
