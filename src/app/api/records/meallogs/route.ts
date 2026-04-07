import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { supabase, getPatient } from '@/lib/supabase';

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const patient = await getPatient(session.user.id);
  if (!patient) return NextResponse.json({ error: 'No patient' }, { status: 404 });

  const { searchParams } = new URL(req.url);
  const dateStr = searchParams.get('date') ?? new Date().toISOString().split('T')[0];

  const { data: logs } = await supabase
    .from('MealLog')
    .select('*')
    .eq('patientId', patient.id)
    .eq('mealDate', dateStr)
    .order('createdAt', { ascending: true });

  return NextResponse.json(logs ?? []);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const patient = await getPatient(session.user.id);
  if (!patient) return NextResponse.json({ error: 'No patient' }, { status: 404 });

  const body = await req.json();
  const { data: log, error } = await supabase
    .from('MealLog')
    .insert({
      patientId: patient.id,
      mealDate: body.mealDate,
      mealType: body.mealType,
      appetite: body.appetite,
      menu: body.menu ?? null,
      note: body.note ?? null,
    })
    .select()
    .single();
  if (error) throw error;

  return NextResponse.json(log, { status: 201 });
}
