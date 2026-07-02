import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { supabase } from '@/lib/supabase';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;

  const { data: post, error } = await supabase
    .from('Post')
    .select(`
      id,
      title,
      content,
      isPinned,
      createdAt,
      updatedAt,
      userId,
      patientId,
      Patient:patientId (
        nickname
      )
    `)
    .eq('id', id)
    .single();

  if (error || !post) {
    return NextResponse.json({ error: 'Post not found' }, { status: 404 });
  }

  return NextResponse.json(post);
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;

  // 1. Check ownership
  const { data: post, error: fetchError } = await supabase
    .from('Post')
    .select('userId')
    .eq('id', id)
    .single();

  if (fetchError || !post) {
    return NextResponse.json({ error: 'Post not found' }, { status: 404 });
  }

  if (post.userId !== session.user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  // 2. Update post
  try {
    const body = await req.json();
    const { title, content, isPinned } = body;

    if (!title?.trim() || !content?.trim()) {
      return NextResponse.json({ error: 'Title and content are required' }, { status: 400 });
    }

    // Check if user is admin
    const adminEmails = (process.env.NEXT_PUBLIC_ADMIN_EMAILS || '')
      .split(',')
      .map((e) => e.trim().toLowerCase());
    const isAdmin = session.user?.email
      ? adminEmails.includes(session.user.email.toLowerCase())
      : false;

    const updateData: any = {
      title: title.trim(),
      content: content.trim(),
      updatedAt: new Date().toISOString(),
    };

    if (isAdmin && isPinned !== undefined) {
      updateData.isPinned = !!isPinned;
    }

    const { data: updatedPost, error: updateError } = await supabase
      .from('Post')
      .update(updateData)
      .eq('id', id)
      .select(`
        id,
        title,
        content,
        isPinned,
        createdAt,
        updatedAt,
        userId,
        patientId,
        Patient:patientId (
          nickname
        )
      `)
      .single();

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    return NextResponse.json(updatedPost);
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;

  // 1. Check ownership
  const { data: post, error: fetchError } = await supabase
    .from('Post')
    .select('userId')
    .eq('id', id)
    .single();

  if (fetchError || !post) {
    return NextResponse.json({ error: 'Post not found' }, { status: 404 });
  }

  if (post.userId !== session.user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  // 2. Delete post
  const { error: deleteError } = await supabase
    .from('Post')
    .delete()
    .eq('id', id);

  if (deleteError) {
    return NextResponse.json({ error: deleteError.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
