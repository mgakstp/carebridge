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
  const from = searchParams.get('from');
  const to = searchParams.get('to');
  const days = parseInt(searchParams.get('days') ?? '7');

  let query = supabase.from('ExerciseLog').select('*, Exercise(*)').eq('patientId', patient.id);
  if (from) {
    query = query.gte('completedAt', from + 'T00:00:00.000Z');
  } else {
    const since = new Date();
    since.setDate(since.getDate() - (days - 1));
    since.setHours(0, 0, 0, 0);
    query = query.gte('completedAt', since.toISOString());
  }
  if (to) query = query.lte('completedAt', to + 'T23:59:59.999Z');

  const { data: logs } = await query.order('completedAt', { ascending: false });

  const formatted = (logs ?? []).map((log) => ({
    ...log,
    exercise: log.Exercise,
    Exercise: undefined,
  }));

  return NextResponse.json(formatted);
}
