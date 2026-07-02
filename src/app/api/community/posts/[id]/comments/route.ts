import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { supabase, getPatient } from '@/lib/supabase';
import { cookies } from 'next/headers';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id: postId } = await params;

  const { data: comments, error } = await supabase
    .from('Comment')
    .select(`
      id,
      postId,
      content,
      createdAt,
      updatedAt,
      userId,
      patientId,
      Patient:patientId (
        nickname
      )
    `)
    .eq('postId', postId)
    .order('createdAt', { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(comments ?? []);
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id: postId } = await params;

  const cookieStore = await cookies();
  const activePatientId = cookieStore.get('activePatientId')?.value;
  const patient = await getPatient(session.user.id, activePatientId);

  if (!patient) {
    return NextResponse.json({ error: 'No active patient profile found' }, { status: 400 });
  }

  try {
    const body = await req.json();
    const { content } = body;

    if (!content?.trim()) {
      return NextResponse.json({ error: 'Comment content is required' }, { status: 400 });
    }

    const { data: comment, error } = await supabase
      .from('Comment')
      .insert({
        postId,
        userId: session.user.id,
        patientId: patient.id,
        content: content.trim(),
      })
      .select(`
        id,
        postId,
        content,
        createdAt,
        updatedAt,
        userId,
        patientId,
        Patient:patientId (
          nickname
        )
      `)
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(comment, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
}
