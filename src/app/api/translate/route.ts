import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { callZai } from '@/lib/ai';
import { z } from 'zod';

const schema = z.object({
  texts: z.array(z.string()).min(1).max(20),
  targetLang: z.enum(['en', 'ko']),
});

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  const { texts, targetLang } = parsed.data;

  const langLabel = targetLang === 'en' ? 'English' : 'Korean';
  const numbered = texts.map((t, i) => `${i + 1}. ${t}`).join('\n');

  let result: string;
  try {
    result = await callZai([
      {
        role: 'system',
        content:
          `You are a translator. Translate the following numbered list into ${langLabel}. ` +
          'Return ONLY the translated lines in the same numbered format. No explanations.',
      },
      {
        role: 'user',
        content: numbered,
      },
    ]);
  } catch (e) {
    console.error('translate callZai error:', e);
    // AI 실패 시 원문 그대로 반환
    return NextResponse.json({ translations: texts });
  }

  // 번호 제거하고 배열로 파싱
  const lines = result
    .split('\n')
    .map((l) => l.replace(/^\d+\.\s*/, '').trim())
    .filter((l) => l.length > 0);

  // 파싱 결과 수가 맞지 않으면 원문 반환
  if (lines.length !== texts.length) {
    return NextResponse.json({ translations: texts });
  }

  return NextResponse.json({ translations: lines });
}
