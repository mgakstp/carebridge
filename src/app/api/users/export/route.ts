import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { supabase, getPatient } from '@/lib/supabase';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const patient = await getPatient(session.user.id);

  const [checkins, packets, exerciseLogs, moods] = await Promise.all([
    patient
      ? supabase.from('CheckIn').select('*').eq('patientId', patient.id).order('checkinDate', { ascending: true })
      : { data: [] },
    patient
      ? supabase.from('Packet').select('*').eq('patientId', patient.id).order('createdAt', { ascending: true })
      : { data: [] },
    patient
      ? supabase.from('ExerciseLog').select('*, Exercise(name)').eq('patientId', patient.id).order('completedAt', { ascending: true })
      : { data: [] },
    supabase.from('CaregiverMood').select('*').eq('userId', session.user.id).order('moodDate', { ascending: true }),
  ]);

  const exportData = {
    exportedAt: new Date().toISOString(),
    notice: '이 데이터는 CareBridge 앱에서 기록한 개인 건강 기록입니다. 의료 진단 목적으로 사용할 수 없습니다.',
    patient: patient
      ? { nickname: patient.nickname, ageGroup: patient.ageGroup, treatmentStage: patient.treatmentStage }
      : null,
    checkins: checkins.data ?? [],
    packets: packets.data ?? [],
    exerciseLogs: exerciseLogs.data ?? [],
    caregiverMoods: moods.data ?? [],
  };

  return new NextResponse(JSON.stringify(exportData, null, 2), {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="carebridge-export-${new Date().toISOString().slice(0, 10)}.json"`,
    },
  });
}
