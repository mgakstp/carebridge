import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { supabase, getPatient } from '@/lib/supabase';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const patient = await getPatient(session.user.id);
  if (!patient) return NextResponse.json({ error: 'Patient not found' }, { status: 404 });

  const { id } = await params;
  let exerciseId = parseInt(id);

  // id=0이면 AI 추천 운동 → body 데이터로 DB에 먼저 저장
  if (exerciseId === 0) {
    const body = await req.json().catch(() => ({}));
    const ex = body.exercise;
    if (ex) {
      const { data: existing } = await supabase
        .from('Exercise')
        .select('id')
        .eq('name', ex.name)
        .single();

      if (existing) {
        exerciseId = existing.id;
      } else {
        const { data: inserted } = await supabase
          .from('Exercise')
          .insert({ name: ex.name, description: ex.description, category: ex.category,
            targetSymptoms: ex.targetSymptoms, durationMin: ex.durationMin, difficulty: ex.difficulty })
          .select('id')
          .single();
        if (inserted) exerciseId = inserted.id;
      }
    }
  }

  if (!exerciseId) return NextResponse.json({ error: 'invalid exerciseId' }, { status: 400 });

  // 오늘 이미 완료했는지 확인 (KST 기준 오늘의 시작/끝 처리 권장되나 단순성 위해 24시간 이내 또는 현재 날짜 비교)
  // 여기서는 단순히 가장 최근 기록 하나를 확인하여 토글 처리
  const { data: existingLog } = await supabase
    .from('ExerciseLog')
    .select('id')
    .eq('patientId', patient.id)
    .eq('exerciseId', exerciseId)
    .gte('completedAt', new Date(new Date().setHours(0,0,0,0)).toISOString())
    .order('completedAt', { ascending: false })
    .limit(1)
    .single();

  if (existingLog) {
    // 이미 있으면 삭제 (취소)
    const { error: delError } = await supabase
      .from('ExerciseLog')
      .delete()
      .eq('id', existingLog.id);
    if (delError) return NextResponse.json({ error: delError.message }, { status: 500 });
    return new NextResponse(null, { status: 204 });
  }

  // 없으면 생성 (완료)
  const { data: log, error } = await supabase
    .from('ExerciseLog')
    .insert({ patientId: patient.id, exerciseId, isCompleted: true })
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json(log, { status: 201 });
}
