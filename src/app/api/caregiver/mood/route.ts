import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { supabase } from '@/lib/supabase';

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const days = parseInt(searchParams.get('days') ?? '30');
  const since = new Date();
  since.setDate(since.getDate() - days);

  const { data: moods } = await supabase
    .from('CaregiverMood')
    .select('*')
    .eq('userId', session.user.id)
    .gte('moodDate', since.toISOString().split('T')[0])
    .order('moodDate', { ascending: false });

  return NextResponse.json(moods ?? []);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const today = new Date().toISOString().split('T')[0];

  // Update if today's record exists
  const { data: existing } = await supabase
    .from('CaregiverMood')
    .select('id')
    .eq('userId', session.user.id)
    .eq('moodDate', today)
    .single();

  if (existing) {
    const { data: updated } = await supabase
      .from('CaregiverMood')
      .update({
        mood: body.mood,
        stress: body.stress,
        note: body.note ?? null,
        problems: body.problems ?? null,
      })
      .eq('id', existing.id)
      .select()
      .single();
    return NextResponse.json(updated);
  }

  const { data: mood, error } = await supabase
    .from('CaregiverMood')
    .insert({
      userId: session.user.id,
      moodDate: today,
      mood: body.mood,
      stress: body.stress,
      note: body.note ?? null,
      problems: body.problems ?? null,
    })
    .select()
    .single();
  if (error) throw error;

  return NextResponse.json(mood, { status: 201 });
}
