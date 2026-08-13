import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { supabase, getPatient } from '@/lib/supabase';

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const activePatientId = req.cookies.get('activePatientId')?.value;
  const patient = await getPatient(session.user.id, activePatientId);
  if (!patient) return NextResponse.json({ error: 'No patient' }, { status: 404 });

  const { searchParams } = new URL(req.url);
  const from = searchParams.get('from');
  const to = searchParams.get('to');
  const dateStr = searchParams.get('date') ?? new Date().toISOString().split('T')[0];

  let query = supabase.from('MedLog').select('*').eq('patientId', patient.id);
  if (from && to) {
    query = query.gte('logDate', from).lte('logDate', to);
  } else {
    query = query.eq('logDate', dateStr);
  }

  const { data: logs } = await query
    .order('logDate', { ascending: false })
    .order('createdAt', { ascending: true });

  return NextResponse.json(logs ?? []);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const activePatientId = req.cookies.get('activePatientId')?.value;
  const patient = await getPatient(session.user.id, activePatientId);

  if (!patient) return NextResponse.json({ error: 'No patient' }, { status: 404 });

  const body = await req.json();
  const { data: log, error } = await supabase
    .from('MedLog')
    .insert({
      patientId: patient.id,
      logDate: body.logDate,
      medName: body.medName,
      dosage: body.dosage ?? null,
      taken: body.taken ?? true,
      sideEffect: body.sideEffect ?? null,
    })
    .select()
    .single();
  if (error) throw error;

  return NextResponse.json(log, { status: 201 });
}
