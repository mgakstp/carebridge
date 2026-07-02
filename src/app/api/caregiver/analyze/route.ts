import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

const ADVICE_TEMPLATES = {
  practical: "If physical chores or medical appointments are overwhelming, try to make a checklist of daily tasks and ask other family members to take over specific items. Don't do it all alone.",
  family: "Being a caregiver is a marathon. Maintain connections with friends, even if it's a short phone call. Utilize local support groups or social services to relieve the burden.",
  info: "If treatment decisions or medical communication are difficult, prepare a list of questions before meeting your doctor. Ask for written summaries or resources from the clinic.",
  emotional: "Anxiety, fear, and sadness are natural emotions. Try deep breathing exercises (4-4-4 technique) or search for mindfulness apps. Acknowledge your feelings without judgment.",
  spiritual: "It's normal to feel lost. Talking with peers who share similar experiences, or looking for spiritual counselor support, can help you find meaning and regain strength.",
  physical: "Physical fatigue directly affects your emotional state. Ensure at least 30 minutes of personal relaxation time, avoid screens before bed to ease insomnia, and prioritize nutritious meals.",
};

const DEFAULT_BURN_OUT = "Your stress level is very high today. Please prioritize taking a step back and resting immediately. Do not hesitate to ask others for help or utilize professional counseling services.";
const DEFAULT_WELCOME = "You are doing an incredible job supporting your loved one. Remember that caring for yourself is the first step to caring for others. Take a deep breath.";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const { problems = [], mood = 3, stress = 3 } = await req.json();

    // 1. Check for extreme burnout first
    if (stress >= 4 || mood <= 2) {
      // High stress/low mood combo
      const physicalOrEmotional = problems.some((p: string) => p.includes('Physical') || p.includes('Emotional'));
      if (physicalOrEmotional) {
        return NextResponse.json({
          advice: `${DEFAULT_BURN_OUT} ${ADVICE_TEMPLATES.physical} ${ADVICE_TEMPLATES.emotional}`
        });
      }
      return NextResponse.json({ advice: DEFAULT_BURN_OUT });
    }

    // 2. Count categories
    const counts = {
      practical: 0,
      family: 0,
      info: 0,
      emotional: 0,
      spiritual: 0,
      physical: 0,
    };

    problems.forEach((p: string) => {
      const lower = p.toLowerCase();
      if (lower.includes('practical')) counts.practical++;
      else if (lower.includes('family')) counts.family++;
      else if (lower.includes('info')) counts.info++;
      else if (lower.includes('emotional')) counts.emotional++;
      else if (lower.includes('spiritual')) counts.spiritual++;
      else if (lower.includes('physical')) counts.physical++;
    });

    // 3. Find top category
    let maxCat: keyof typeof counts | null = null;
    let maxVal = 0;

    (Object.keys(counts) as Array<keyof typeof counts>).forEach((cat) => {
      if (counts[cat] > maxVal) {
        maxVal = counts[cat];
        maxCat = cat;
      }
    });

    if (maxCat && maxVal > 0) {
      return NextResponse.json({
        advice: `${ADVICE_TEMPLATES[maxCat]} Remember, your health and peace of mind are just as important as the patient's.`
      });
    }

    // 4. Default advice if no problems selected
    return NextResponse.json({ advice: DEFAULT_WELCOME });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
