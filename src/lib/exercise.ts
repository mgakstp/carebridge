import { supabase } from '@/lib/supabase';
import { hasRedFlag } from '@/lib/constants';
import { recommendExercises } from '@/lib/ai';

export async function getTodayRecommendations(
  cancerType: string,
  symptomText: string,
  painLevel: number,
  condition: number = 3,
  treatmentStage: string = ''
) {
  if (hasRedFlag(painLevel)) {
    return { hasRedFlag: true, exercises: [] };
  }

  try {
    // 1. Fetch all exercises from DB
    const { data: allExercises } = await supabase.from('Exercise').select('*');
    if (!allExercises || allExercises.length === 0) {
      return { hasRedFlag: false, exercises: [] };
    }

    // 2. Filter exercise pool by treatment stage
    const stageOrder = ['all', 'recovery', 'late-recovery'];
    const maxStage =
      treatmentStage.includes('Chemotherapy') || treatmentStage.includes('Radiation')
        ? 'all'
        : treatmentStage.includes('Post-Treatment')
        ? 'recovery'
        : 'late-recovery';
    const allowedStages = stageOrder.slice(0, stageOrder.indexOf(maxStage) + 1);
    const filteredPool = allExercises.filter(
      (ex: any) => !ex.targetStage || allowedStages.includes(ex.targetStage)
    );

    // 3. Request AI recommendations (based on cancer type + pain + symptoms)
    const aiRecommendations = await recommendExercises(
      cancerType,
      painLevel,
      symptomText,
      filteredPool,
      condition,
      treatmentStage
    );

    // 4. Match AI-recommended names to DB exercise IDs
    const recommendedWithId = aiRecommendations.map((aiEx) => {
      const match = allExercises.find((dbEx) => dbEx.name.toLowerCase() === aiEx.name.toLowerCase());
      return match ? { ...match, reason: aiEx.reason } : { ...aiEx, id: 0 };
    });

    return { hasRedFlag: false, exercises: recommendedWithId };
  } catch (err) {
    console.error('[exercise] AI recommendation failed:', err);
    return { hasRedFlag: false, exercises: [], aiError: true };
  }
}
