import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { supabase, getPatient } from '@/lib/supabase';
import { cookies } from 'next/headers';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Fetch all posts with matching Patient nickname, Comment IDs, and isPinned
  const { data: posts, error } = await supabase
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
      ),
      Comment (
        id
      )
    `)
    .order('isPinned', { ascending: false })
    .order('createdAt', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(posts ?? []);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const cookieStore = await cookies();
  const activePatientId = cookieStore.get('activePatientId')?.value;
  const patient = await getPatient(session.user.id, activePatientId);

  if (!patient) {
    return NextResponse.json({ error: 'No active patient profile found. Please register a patient profile first.' }, { status: 400 });
  }

  try {
    const body = await req.json();
    const { title, content, isPinned } = body;

    if (!title?.trim() || !content?.trim()) {
      return NextResponse.json({ error: 'Title and content are required' }, { status: 400 });
    }

    // Check if user is admin based on NEXT_PUBLIC_ADMIN_EMAILS
    const adminEmails = (process.env.NEXT_PUBLIC_ADMIN_EMAILS || '')
      .split(',')
      .map((e) => e.trim().toLowerCase());
    const isAdmin = session.user?.email
      ? adminEmails.includes(session.user.email.toLowerCase())
      : false;
    const isPinnedValue = isAdmin ? !!isPinned : false;

    const { data: post, error } = await supabase
      .from('Post')
      .insert({
        userId: session.user.id,
        patientId: patient.id,
        title: title.trim(),
        content: content.trim(),
        isPinned: isPinnedValue,
      })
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

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(post, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
}
