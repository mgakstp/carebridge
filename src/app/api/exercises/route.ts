import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { z } from 'zod';

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const schema = z.object({
    name: z.string().min(1).max(50),
    description: z.string().min(1).max(300),
    category: z.enum(['strength', 'stretch']),
    targetSymptoms: z.array(z.string()).default([]),
    durationMin: z.number().int().min(1).max(60).default(5),
    difficulty: z.enum(['easy', 'medium', 'hard']).default('easy'),
  });

  const body = await req.json();
  const data = schema.parse(body);

  const { data: exercise, error } = await supabase
    .from('Exercise')
    .insert(data)
    .select()
    .single();
  if (error) throw error;

  return NextResponse.json(exercise, { status: 201 });
}

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const category = searchParams.get('category');
  const symptom = searchParams.get('symptom');

  let query = supabase.from('Exercise').select('*');
  if (category) query = query.eq('category', category);
  if (symptom) query = query.contains('targetSymptoms', [symptom]);

  const { data: exercises } = await query.order('difficulty').order('name');
  return NextResponse.json(exercises ?? []);
}
