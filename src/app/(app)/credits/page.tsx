import PageHeader from '@/components/layout/PageHeader';
import CreditsVideo from './CreditsVideo';

export const metadata = {
  title: 'Why we built CareBridge',
  description: 'The story behind CareBridge — why a health tracking tool for cancer caregivers had to exist.',
};

const STORY_LINK = 'https://k1kjs.mycafe24.com/';

// Stored in the existing public `exercises` bucket. Upload the clip to this path
// (or set NEXT_PUBLIC_CREDITS_VIDEO_URL to override with any URL / YouTube link).
const VIDEO_PATH = 'credits/why-carebridge.mp4';
const VIDEO_URL =
  process.env.NEXT_PUBLIC_CREDITS_VIDEO_URL ||
  `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/exercises/${VIDEO_PATH}`;

function isYouTube(url: string) {
  return /youtube\.com|youtu\.be/.test(url);
}

function toYouTubeEmbed(url: string) {
  const id = url.includes('youtu.be')
    ? url.split('youtu.be/')[1]?.split(/[?&]/)[0]
    : new URL(url).searchParams.get('v');
  return `https://www.youtube.com/embed/${id}`;
}

const REASONS = [
  {
    icon: '📝',
    title: 'Records slip away',
    body: 'Symptoms change every single day, and by the time the appointment comes, nobody remembers which day the pain spiked.',
  },
  {
    icon: '🤸',
    title: 'Nobody says what is safe',
    body: 'Caregivers are told "some light exercise helps" — but never which movements are safe for this cancer type, at this stage.',
  },
  {
    icon: '🩺',
    title: 'Ten minutes is not enough',
    body: 'Weeks of observation have to fit into a short consultation. Most of it never gets said out loud.',
  },
];

export default function CreditsPage() {
  const youTube = isYouTube(VIDEO_URL);

  return (
    <div className="p-4 pb-10">
      <PageHeader title="Why we built this" showBack />

      {/* Hero */}
      <div className="bg-white rounded-2xl p-6 shadow-sm mb-4 text-center">
        <div className="text-5xl mb-3">🌉</div>
        <h2 className="text-xl font-bold text-gray-900">
          A bridge between the home and the clinic
        </h2>
        <p className="text-sm text-gray-600 mt-3 leading-relaxed">
          Cancer treatment is a long road, and the person walking beside the patient carries
          a weight nobody measures. CareBridge started as a simple question:
          <span className="block mt-2 font-medium text-gray-800">
            &ldquo;What if caregivers didn&apos;t have to remember everything alone?&rdquo;
          </span>
        </p>
      </div>

      {/* Reasons */}
      <div className="bg-white rounded-2xl p-5 shadow-sm mb-4 space-y-5">
        {REASONS.map((r) => (
          <div key={r.title} className="flex gap-4">
            <span className="text-2xl flex-shrink-0">{r.icon}</span>
            <div>
              <p className="font-semibold text-gray-800">{r.title}</p>
              <p className="text-sm text-gray-600 mt-1 leading-relaxed">{r.body}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Video */}
      <div className="bg-white rounded-2xl p-5 shadow-sm mb-4">
        <h3 className="font-semibold text-gray-800 mb-3">🎬 Watch the story</h3>
        <CreditsVideo src={youTube ? toYouTubeEmbed(VIDEO_URL) : VIDEO_URL} isYouTube={youTube} />
      </div>

      {/* External link */}
      <a
        href={STORY_LINK}
        target="_blank"
        rel="noopener noreferrer"
        className="block w-full text-center bg-blue-600 hover:bg-blue-700 text-white font-medium py-4 px-6 rounded-2xl shadow-sm transition-colors"
      >
        Read the full story &rarr;
      </a>

      <p className="text-center text-xs text-gray-400 mt-6 leading-relaxed">
        Built for every caregiver who keeps notes on the back of a receipt.
      </p>

    </div>
  );
}
