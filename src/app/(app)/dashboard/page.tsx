import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { supabase, getPatient } from '@/lib/supabase';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import DashboardClient from './_components/DashboardClient';

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect('/login');

  const cookieStore = await cookies();
  const activePatientId = cookieStore.get('activePatientId')?.value;
  const patient = await getPatient(session.user.id, activePatientId);

  if (!patient) redirect('/onboarding');

  const today = new Date().toISOString().split('T')[0];

  const { data: todayCheckin } = await supabase
    .from('CheckIn')
    .select('id')
    .eq('patientId', patient.id)
    .eq('checkinDate', today)
    .limit(1)
    .single();

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const { data: recentCheckins = [] } = await supabase
    .from('CheckIn')
    .select('checkinDate, condition, painLevel')
    .eq('patientId', patient.id)
    .gte('checkinDate', sevenDaysAgo.toISOString().split('T')[0])
    .order('checkinDate', { ascending: true });

  const { data: upcomingSchedules = [] } = await supabase
    .from('Schedule')
    .select('id, schedDate, title, category, isDone')
    .eq('patientId', patient.id)
    .gte('schedDate', today)
    .order('schedDate', { ascending: true })
    .limit(5);

  const serialized = {
    patient: {
      id: patient.id,
      nickname: patient.nickname,
    },
    todayDone: !!todayCheckin,
    recentCheckins: (recentCheckins ?? []).map((c) => ({
      date: c.checkinDate as string,
      condition: c.condition as number,
      painLevel: c.painLevel as number,
    })),
    upcomingSchedules: (upcomingSchedules ?? []).map((s) => ({
      id: s.id as number,
      schedDate: s.schedDate as string,
      title: s.title as string,
      category: s.category as string,
      isDone: s.isDone as boolean,
    })),
  };

  return <DashboardClient data={serialized} />;
}
