import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { supabase, getPatient } from '@/lib/supabase';

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const patient = await getPatient(session.user.id);
  if (!patient) return NextResponse.json({ error: 'No patient' }, { status: 404 });

  const { id } = await params;
  const body = await req.json();

  const { data: log, error } = await supabase
    .from('MealLog')
    .update({
      appetite: body.appetite,
      menu: body.menu ?? null,
      note: body.note ?? null,
    })
    .eq('id', parseInt(id))
    .eq('patientId', patient.id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(log);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  await supabase.from('MealLog').delete().eq('id', parseInt(id));
  return new NextResponse(null, { status: 204 });
}
