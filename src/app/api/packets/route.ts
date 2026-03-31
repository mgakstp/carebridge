import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { supabase, getPatient } from '@/lib/supabase';
import { generatePacketSummary } from '@/lib/ai';
import { z } from 'zod';

const createSchema = z.object({
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const patient = await getPatient(session.user.id);
  if (!patient) return NextResponse.json({ error: 'Patient not found' }, { status: 404 });

  const { data: packets } = await supabase
    .from('Packet')
    .select('*')
    .eq('patientId', patient.id)
    .order('createdAt', { ascending: false });

  return NextResponse.json(packets ?? []);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const patient = await getPatient(session.user.id);
  if (!patient) return NextResponse.json({ error: 'Patient not found' }, { status: 404 });

  const body = await req.json();
  const { startDate, endDate } = createSchema.parse(body);

  const checkinsResponse = await supabase
    .from('CheckIn')
    .select('*')
    .eq('patientId', patient.id)
    .gte('checkinDate', startDate)
    .lte('checkinDate', endDate)
    .order('checkinDate', { ascending: true });

  const checkins = (checkinsResponse.data || []) as {
    condition: number;
    painLevel: number;
    symptoms: string[];
    [key: string]: any;
  }[];

  if (checkins.length === 0) {
    return NextResponse.json({ error: 'No check-in records found for this period' }, { status: 400 });
  }

  const totalCount = checkins.length;
  const avgCondition =
    Math.round((checkins.reduce((s: number, c) => s + c.condition, 0) / totalCount) * 10) / 10;
  const avgPain =
    Math.round((checkins.reduce((s: number, c) => s + c.painLevel, 0) / totalCount) * 10) / 10;

  const symptomCount: Record<string, number> = {};
  checkins.forEach((c) => {
    (c.symptoms as string[]).forEach((s) => {
      symptomCount[s] = (symptomCount[s] ?? 0) + 1;
    });
  });
  const topSymptoms = Object.entries(symptomCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([s]) => s);

  const aiSummary = await generatePacketSummary(checkins as Parameters<typeof generatePacketSummary>[0], startDate, endDate);

  const summaryJson = {
    checkinCount: checkins.length,
    avgCondition,
    avgPain,
    topSymptoms,
    aiSummary,
    disclaimer: 'This summary is not a medical diagnosis or treatment advice. It is an organized record intended to assist in communication with healthcare providers.',
  };

  const { data: packet, error } = await supabase
    .from('Packet')
    .insert({
      patientId: patient.id,
      startDate,
      endDate,
      summaryJson,
    })
    .select()
    .single();
  if (error) throw error;

  return NextResponse.json(packet, { status: 201 });
}
