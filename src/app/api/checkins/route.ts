import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { supabase, getPatient } from '@/lib/supabase';
import { hasRedFlag } from '@/lib/constants';
import { z } from 'zod';

const createSchema = z.object({
  condition: z.number().int().min(1).max(5),
  painLevel: z.number().int().min(0).max(10),
  sleepHours: z.number().min(0).max(24).optional(),
  mealStatus: z.enum(['Good', 'Fair', 'Poor']).optional(),
  symptomText: z.string().max(500).optional(),
  memo: z.string().max(500).optional(),
});

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const activePatientId = req.cookies.get('activePatientId')?.value;
  const patient = await getPatient(session.user.id, activePatientId);
  if (!patient) return NextResponse.json({ error: 'Patient not found' }, { status: 404 });

  const { searchParams } = new URL(req.url);
  const from = searchParams.get('from');
  const to = searchParams.get('to');
  const limit = Math.min(parseInt(searchParams.get('limit') ?? '100'), 200);
  const offset = parseInt(searchParams.get('offset') ?? '0');

  let query = supabase
    .from('CheckIn')
    .select('*', { count: 'exact' })
    .eq('patientId', patient.id);
  if (from) query = query.gte('checkinDate', from);
  if (to) query = query.lte('checkinDate', to);

  const { data: checkins, count } = await query
    .order('checkinDate', { ascending: false })
    .range(offset, offset + limit - 1);

  return NextResponse.json({ checkins: checkins ?? [], total: count ?? 0 });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const activePatientId = req.cookies.get('activePatientId')?.value;
  const patient = await getPatient(session.user.id, activePatientId);

  if (!patient) return NextResponse.json({ error: 'Patient not found' }, { status: 404 });

  const body = await req.json();
  const data = createSchema.parse(body);
  const redFlag = hasRedFlag(data.painLevel);

  const { data: checkin, error } = await supabase
    .from('CheckIn')
    .insert({
      patientId: patient.id,
      condition: data.condition,
      painLevel: data.painLevel,
      sleepHours: data.sleepHours ?? null,
      mealStatus: data.mealStatus ?? null,
      symptomText: data.symptomText ?? null,
      memo: data.memo ?? null,
      checkinDate: new Date().toISOString().split('T')[0],
    })
    .select()
    .single();
  if (error) throw error;

  return NextResponse.json({ ...checkin, hasRedFlag: redFlag }, { status: 201 });
}
