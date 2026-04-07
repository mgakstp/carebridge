import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { z } from 'zod';

const CANCER_TYPES = ['간암', '갑상선암', '대장암', '위암', '유방암', '자궁암', '폐암', '췌장암', '전립선암'] as const;

const createSchema = z.object({
  nickname: z.string().min(1).max(20),
  ageGroup: z.string().optional(),
  cancerType: z.enum(CANCER_TYPES),
  treatmentStage: z.string().optional(),
  canStrength: z.boolean().default(true),
});

const updateSchema = createSchema.partial();

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data: patients } = await supabase
    .from('Patient')
    .select('*')
    .eq('userId', session.user.id)
    .order('createdAt', { ascending: false });

  return NextResponse.json(patients || []);
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const data = createSchema.parse(body);

    const { data: patient, error: insertError } = await supabase
      .from('Patient')
      .insert({ ...data, userId: session.user.id })
      .select()
      .single();

    if (insertError) {
      console.error('Patient insert error:', insertError);
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }

    return NextResponse.json(patient, { status: 201 });
  } catch (error) {
    console.error('POST /api/patients error:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: '입력 데이터가 올바르지 않습니다', details: error.errors }, { status: 400 });
    }
    return NextResponse.json({ error: '서버 오류가 발생했습니다' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const { id, ...updateData } = body;
  if (!id) return NextResponse.json({ error: '환자 ID가 필요합니다' }, { status: 400 });

  const data = updateSchema.parse(updateData);

  const { data: patient, error } = await supabase
    .from('Patient')
    .update(data)
    .eq('id', id)
    .eq('userId', session.user.id)
    .select()
    .single();
  if (error) {
    console.error('Patient update error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(patient);
}
