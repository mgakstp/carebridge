import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { supabase, getPatient } from '@/lib/supabase';
import { analyzeMeal } from '@/lib/ai';

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const patient = await getPatient(session.user.id);
  if (!patient) return NextResponse.json({ error: 'No patient' }, { status: 404 });

  const body = await req.json();
  const { mealLogId, mealType, menu } = body;

  if (!menu || !mealType) {
    return NextResponse.json({ error: 'menu and mealType are required' }, { status: 400 });
  }

  const cancerType = (patient as any).cancerType ?? '';

  // Get latest checkin for current condition
  const { data: latestCheckin } = await supabase
    .from('CheckIn')
    .select('painLevel, symptomText')
    .eq('patientId', patient.id)
    .order('createdAt', { ascending: false })
    .limit(1)
    .single();

  const painLevel = latestCheckin?.painLevel ?? 0;
  const symptomText = (latestCheckin?.symptomText as string) ?? '';

  const aiComment = await analyzeMeal(cancerType, painLevel, symptomText, mealType, menu);

  // Update the meal log with AI comment if mealLogId provided
  if (mealLogId) {
    await supabase
      .from('MealLog')
      .update({ aiComment })
      .eq('id', mealLogId)
      .eq('patientId', patient.id);
  }

  return NextResponse.json({ aiComment });
}
