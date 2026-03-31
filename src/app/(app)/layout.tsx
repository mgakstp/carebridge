import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { getPatients, getPatient } from '@/lib/supabase';
import Navbar from '@/components/layout/Navbar';
import DisclaimerFooter from '@/components/common/DisclaimerFooter';
import UITranslationLoader from '@/components/common/UITranslationLoader';
import { PatientSwitcher } from '@/components/layout/PatientSwitcher';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect('/login');

  const patients = await getPatients(session.user.id);
  if (patients.length === 0) redirect('/onboarding');

  const cookieStore = await cookies();
  const activePatientId = cookieStore.get('activePatientId')?.value;
  const currentPatient = await getPatient(session.user.id, activePatientId);

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <UITranslationLoader />
      <div className="max-w-lg mx-auto p-4 flex justify-end">
        <PatientSwitcher patients={patients} activeId={currentPatient?.id} />
      </div>
      <main className="max-w-lg mx-auto">{children}</main>
      <DisclaimerFooter />
      <Navbar />
    </div>
  );
}
