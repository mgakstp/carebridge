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
    const body = await req.json();
    const ex = body.exercise;
    if (!ex) return NextResponse.json({ error: 'exercise data required' }, { status: 400 });

    const { data: existing } = await supabase
      .from('Exercise')
      .select('id')
      .eq('name', ex.name)
      .single();

    if (existing) {
      exerciseId = existing.id;
    } else {
      const { data: inserted, error } = await supabase
        .from('Exercise')
        .insert({ name: ex.name, description: ex.description, category: ex.category,
          durationMin: ex.durationMin, difficulty: ex.difficulty })
        .select('id')
        .single();
      if (error || !inserted) return NextResponse.json({ error: error?.message }, { status: 500 });
      exerciseId = inserted.id;
    }
  }

  const { data: existing } = await supabase
    .from('Favorite')
    .select('id')
    .eq('patientId', patient.id)
    .eq('exerciseId', exerciseId)
    .single();

  if (!existing) {
    const { error } = await supabase
      .from('Favorite')
      .insert({ patientId: patient.id, exerciseId });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true }, { status: 201 });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const patient = await getPatient(session.user.id);
  if (!patient) return NextResponse.json({ error: 'Patient not found' }, { status: 404 });

  const { id } = await params;
  await supabase
    .from('Favorite')
    .delete()
    .eq('patientId', patient.id)
    .eq('exerciseId', parseInt(id));

  return NextResponse.json({ success: true });
}
