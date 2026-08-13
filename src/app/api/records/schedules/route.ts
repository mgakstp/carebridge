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
  const days = parseInt(searchParams.get('days') ?? '90');

  let query = supabase.from('Schedule').select('*').eq('patientId', patient.id);
  if (from) {
    query = query.gte('schedDate', from);
  } else {
    const since = new Date();
    since.setDate(since.getDate() - days);
    query = query.gte('schedDate', since.toISOString().split('T')[0]);
  }
  if (to) query = query.lte('schedDate', to);

  const { data: schedules } = await query.order('schedDate', { ascending: true });

  return NextResponse.json(schedules ?? []);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const activePatientId = req.cookies.get('activePatientId')?.value;
  const patient = await getPatient(session.user.id, activePatientId);

  if (!patient) return NextResponse.json({ error: 'No patient' }, { status: 404 });

  const body = await req.json();
  const { data: schedule, error } = await supabase
    .from('Schedule')
    .insert({
      patientId: patient.id,
      schedDate: body.schedDate,
      title: body.title,
      category: body.category ?? 'other',
      note: body.note ?? null,
      isDone: false,
    })
    .select()
    .single();
  if (error) throw error;

  return NextResponse.json(schedule, { status: 201 });
}
