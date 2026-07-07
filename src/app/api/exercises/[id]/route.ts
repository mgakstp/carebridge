import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { supabase } from '@/lib/supabase';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const { data: exercise } = await supabase
    .from('Exercise')
    .select('*')
    .eq('id', parseInt(id))
    .single();

  if (!exercise) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(exercise);
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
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

  const { id } = await params;
  const body = await req.json();

  const { data: exercise, error } = await supabase
    .from('Exercise')
    .update({
      name: body.name,
      description: body.description,
      category: body.category,
      durationMin: body.durationMin,
      difficulty: body.difficulty,
      videoUrl: body.videoUrl ?? null,
    })
    .eq('id', parseInt(id))
    .select()
    .single();
  if (error) throw error;

  return NextResponse.json(exercise);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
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

  const { id } = await params;
  await supabase.from('Exercise').delete().eq('id', parseInt(id));

  return new NextResponse(null, { status: 204 });
}
