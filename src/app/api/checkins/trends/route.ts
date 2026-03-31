import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { supabase, getPatient } from '@/lib/supabase';

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const patient = await getPatient(session.user.id);
  if (!patient) return NextResponse.json({ error: 'Patient not found' }, { status: 404 });

  const { searchParams } = new URL(req.url);
  const days = parseInt(searchParams.get('days') ?? '7');
  const since = new Date();
  since.setDate(since.getDate() - days);

  const { data: checkins = [] } = await supabase
    .from('CheckIn')
    .select('checkinDate, condition, painLevel, sleepHours, symptoms')
    .eq('patientId', patient.id)
    .gte('checkinDate', since.toISOString().split('T')[0])
    .order('checkinDate', { ascending: true });

  const symptomCount: Record<string, number> = {};
  checkins.forEach((c) => {
    (c.symptoms as string[]).forEach((s) => {
      symptomCount[s] = (symptomCount[s] ?? 0) + 1;
    });
  });

  const topSymptoms = Object.entries(symptomCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([symptom, count]) => ({ symptom, count }));

  const trends = checkins.map((c) => ({
    date: (c.checkinDate as string).slice(5), // MM-DD
    condition: c.condition,
    painLevel: c.painLevel,
    sleepHours: c.sleepHours,
  }));

  return NextResponse.json({ trends, topSymptoms });
}
