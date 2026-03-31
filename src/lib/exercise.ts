import { hasRedFlag } from '@/lib/constants';
import { recommendExercises } from '@/lib/ai';

export async function getTodayRecommendations(
  patientId: number,
  symptoms: string[],
  canStrength: boolean,
  painLevel: number
) {
  if (hasRedFlag(symptoms, painLevel)) {
    return { hasRedFlag: true, exercises: [] };
  }

  try {
    const aiExercises = await recommendExercises(symptoms, painLevel, canStrength);
    // id: 0 → DB에 저장되지 않은 AI 추천 운동
    return { hasRedFlag: false, exercises: aiExercises.map((ex) => ({ ...ex, id: 0 })) };
  } catch (err) {
    console.error('[exercise] AI 추천 실패:', err);
    return { hasRedFlag: false, exercises: [], aiError: true };
  }
}
