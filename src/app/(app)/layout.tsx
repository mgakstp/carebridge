import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { cookies, headers } from 'next/headers';
import { getPatients, getPatient } from '@/lib/supabase';
import Navbar from '@/components/layout/Navbar';
import DisclaimerFooter from '@/components/common/DisclaimerFooter';
import UITranslationLoader from '@/components/common/UITranslationLoader';
import { PatientSwitcher } from '@/components/layout/PatientSwitcher';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);

  // Allow social media crawler/scraper bots (KakaoTalk, Facebook, Twitter, Slack, etc.) to fetch OpenGraph metadata
  const headersList = await headers();
  const userAgent = (headersList.get('user-agent') || '').toLowerCase();
  const isBot = /bot|crawl|slurp|spider|facebookexternalhit|kakaotalk|kakaostory|twitterbot|slackbot|whatsapp|telegram|discord/i.test(userAgent);

  if (!session?.user?.id && !isBot) {
    redirect('/login');
  }

  const patients = session?.user?.id ? await getPatients(session.user.id) : [];
  if (session?.user?.id && patients.length === 0) {
    redirect('/onboarding');
  }

  const cookieStore = await cookies();
  const activePatientId = cookieStore.get('activePatientId')?.value;
  const currentPatient = session?.user?.id ? await getPatient(session.user.id, activePatientId) : null;

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <UITranslationLoader />
      {session?.user?.id && (
        <div className="max-w-lg mx-auto p-4 flex justify-end">
          <PatientSwitcher patients={patients} activeId={currentPatient?.id} />
        </div>
      )}
      <main className="max-w-lg mx-auto">{children}</main>
      <DisclaimerFooter />
      {session?.user?.id && <Navbar />}
    </div>
  );
}
