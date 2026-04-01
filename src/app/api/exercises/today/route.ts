import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { supabase, getPatient } from '@/lib/supabase';
import { getTodayRecommendations } from '@/lib/exercise';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const patient = await getPatient(session.user.id);
  if (!patient) return NextResponse.json({ error: 'Patient not found' }, { status: 404 });

  const { data: latestCheckin } = await supabase
    .from('CheckIn')
    .select('condition, symptoms, painLevel')
    .eq('patientId', patient.id)
    .order('createdAt', { ascending: false })
    .limit(1)
    .single();

  if (!latestCheckin) {
    return NextResponse.json({ noCheckin: true, exercises: [] });
  }

  const symptoms = (latestCheckin.symptoms as string[]) ?? [];
  const painLevel = latestCheckin.painLevel ?? 0;
  const condition = latestCheckin.condition ?? 3;

  const result = await getTodayRecommendations(patient.id, symptoms, patient.canStrength, painLevel, condition);
  return NextResponse.json(result);
}
