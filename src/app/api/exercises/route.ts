import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { z } from 'zod';

export async function POST(req: NextRequest) {
  console.log('[Exercise POST] SERVICE_ROLE_KEY loaded:', !!process.env.SUPABASE_SERVICE_ROLE_KEY);
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const adminEmails = (process.env.NEXT_PUBLIC_ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase());
  const isAdmin = session.user?.email
    ? adminEmails.includes(session.user.email.toLowerCase())
    : false;

  if (!isAdmin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const schema = z.object({
      name: z.string().min(1).max(50),
      description: z.string().min(1).max(300),
      category: z.enum(['strength', 'stretch']),
      durationMin: z.number().int().min(1).max(60).default(5),
      difficulty: z.enum(['easy', 'medium', 'hard']).default('easy'),
      videoUrl: z.string().url().optional().or(z.literal('')).transform(v => v || undefined),
    });

    const body = await req.json();
    const data = schema.parse(body);

    const { data: exercise, error } = await supabase
      .from('Exercise')
      .insert(data)
      .select()
      .single();
    if (error) {
      console.error('[Exercise POST error]', error);
      return NextResponse.json({ statusCode: error.code, error: 'DB Error', message: error.message }, { status: 500 });
    }

    return NextResponse.json(exercise, { status: 201 });
  } catch (err: any) {
    console.error('[Exercise POST]', err);
    return NextResponse.json({ error: err.message ?? 'Internal error' }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const category = searchParams.get('category');

  let query = supabase.from('Exercise').select('*');
  if (category) query = query.eq('category', category);

  const { data: exercises } = await query.order('name');
  return NextResponse.json(exercises ?? []);
}
