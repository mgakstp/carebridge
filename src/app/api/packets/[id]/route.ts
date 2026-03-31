import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { supabase, getPatient } from '@/lib/supabase';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const patient = await getPatient(session.user.id);
  if (!patient) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const { id } = await params;
  const { data: packet } = await supabase
    .from('Packet')
    .select('*')
    .eq('id', parseInt(id))
    .eq('patientId', patient.id)
    .single();

  if (!packet) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(packet);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const patient = await getPatient(session.user.id);
  if (!patient) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const { id } = await params;
  await supabase
    .from('Packet')
    .delete()
    .eq('id', parseInt(id))
    .eq('patientId', patient.id);

  return NextResponse.json({ success: true });
}
