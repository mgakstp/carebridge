import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { supabase, getPatient } from '@/lib/supabase';
import { SYMPTOMS } from '@/lib/constants';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const patient = await getPatient(session.user.id);
  if (!patient) return NextResponse.json({ error: 'Patient not found' }, { status: 404 });

  const { data: symptoms } = await supabase
    .from('Symptom')
    .select('*')
    .eq('patientId', patient.id)
    .order('createdAt', { ascending: true });

  // 처음이면 기본 증상 시드
  if (!symptoms || symptoms.length === 0) {
    const { data: seeded } = await supabase
      .from('Symptom')
      .insert(SYMPTOMS.map((name) => ({ patientId: patient.id, name })))
      .select();
    return NextResponse.json(seeded ?? []);
  }

  return NextResponse.json(symptoms);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const patient = await getPatient(session.user.id);
  if (!patient) return NextResponse.json({ error: 'Patient not found' }, { status: 404 });

  const { name } = await req.json();
  if (!name?.trim()) return NextResponse.json({ error: 'name required' }, { status: 400 });

  const { data, error } = await supabase
    .from('Symptom')
    .insert({ patientId: patient.id, name: name.trim() })
    .select()
    .single();
  if (error) throw error;

  return NextResponse.json(data, { status: 201 });
}
