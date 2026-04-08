import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { supabase, getPatient } from '@/lib/supabase';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const patient = await getPatient(session.user.id);
  if (!patient) return NextResponse.json({ error: 'Patient not found' }, { status: 404 });

  const { id } = await params;
  let exerciseId = parseInt(id);

  // If id=0, it's an AI-recommended exercise — save to DB from body data first
  if (exerciseId === 0) {
    const body = await req.json().catch(() => ({}));
    const ex = body.exercise;
    if (ex) {
      const { data: existing } = await supabase
        .from('Exercise')
        .select('id')
        .eq('name', ex.name)
        .single();

      if (existing) {
        exerciseId = existing.id;
      } else {
        const { data: inserted } = await supabase
          .from('Exercise')
          .insert({ name: ex.name, description: ex.description, category: ex.category,
            durationMin: ex.durationMin, difficulty: ex.difficulty })
          .select('id')
          .single();
        if (inserted) exerciseId = inserted.id;
      }
    }
  }

  if (!exerciseId) return NextResponse.json({ error: 'invalid exerciseId' }, { status: 400 });

  // Check if already completed today (simplified: check most recent log for toggle)
  const { data: existingLog } = await supabase
    .from('ExerciseLog')
    .select('id')
    .eq('patientId', patient.id)
    .eq('exerciseId', exerciseId)
    .gte('completedAt', new Date(new Date().setHours(0,0,0,0)).toISOString())
    .order('completedAt', { ascending: false })
    .limit(1)
    .single();

  if (existingLog) {
    // Already exists — delete (undo)
    const { error: delError } = await supabase
      .from('ExerciseLog')
      .delete()
      .eq('id', existingLog.id);
    if (delError) return NextResponse.json({ error: delError.message }, { status: 500 });
    return new NextResponse(null, { status: 204 });
  }

  // Not found — create (mark complete)
  const { data: log, error } = await supabase
    .from('ExerciseLog')
    .insert({ patientId: patient.id, exerciseId, isCompleted: true })
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json(log, { status: 201 });
}
