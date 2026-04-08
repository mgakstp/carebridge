import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { supabase, getPatient } from '@/lib/supabase';
import { analyzeDaileMeals } from '@/lib/ai';

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const patient = await getPatient(session.user.id);
  if (!patient) return NextResponse.json({ error: 'No patient' }, { status: 404 });

  const body = await req.json();
  const { date } = body;
  if (!date) return NextResponse.json({ error: 'date is required' }, { status: 400 });

  const { data: logs } = await supabase
    .from('MealLog')
    .select('mealType, menu, appetite')
    .eq('patientId', patient.id)
    .eq('mealDate', date)
    .order('createdAt', { ascending: true });

  if (!logs || logs.length === 0) {
    return NextResponse.json({ error: 'No meals logged for this date' }, { status: 400 });
  }

  const mealsWithMenu = logs.filter((l) => l.menu);
  if (mealsWithMenu.length === 0) {
    return NextResponse.json({ error: 'No meals with menu descriptions to analyze' }, { status: 400 });
  }

  const cancerType = (patient as any).cancerType ?? '';

  const { data: latestCheckin } = await supabase
    .from('CheckIn')
    .select('painLevel, symptomText')
    .eq('patientId', patient.id)
    .order('checkinDate', { ascending: false })
    .limit(1)
    .single();

  const painLevel = latestCheckin?.painLevel ?? 0;
  const symptomText = (latestCheckin?.symptomText as string) ?? '';

  const aiComment = await analyzeDaileMeals(cancerType, painLevel, symptomText, mealsWithMenu);

  return NextResponse.json({ aiComment });
}
