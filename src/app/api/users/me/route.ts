import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { z } from 'zod';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data: user } = await supabase
    .from('users')
    .select('id, name, email, image, createdAt')
    .eq('id', session.user.id)
    .single();

  return NextResponse.json(user);
}

export async function DELETE() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await supabase.from('users').delete().eq('id', session.user.id);
  return NextResponse.json({ success: true });
}

export async function PUT(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const schema = z.object({ name: z.string().min(1).max(50) });
  const data = schema.parse(body);

  const { data: user } = await supabase
    .from('users')
    .update(data)
    .eq('id', session.user.id)
    .select('id, name, email, image')
    .single();

  return NextResponse.json(user);
}
