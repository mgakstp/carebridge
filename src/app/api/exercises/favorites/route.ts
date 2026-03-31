import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { supabase, getPatient } from '@/lib/supabase';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const patient = await getPatient(session.user.id);
  if (!patient) return NextResponse.json({ error: 'Patient not found' }, { status: 404 });

  const { data: favorites } = await supabase
    .from('Favorite')
    .select('exerciseId')
    .eq('patientId', patient.id);

  if (!favorites || favorites.length === 0) return NextResponse.json([]);

  const ids = favorites.map((f: { exerciseId: number }) => f.exerciseId);
  const { data: exercises } = await supabase.from('Exercise').select('*').in('id', ids);

  const map = new Map((exercises ?? []).map((e: { id: number }) => [e.id, e]));
  return NextResponse.json(ids.map((id: number) => map.get(id)).filter(Boolean));
}
