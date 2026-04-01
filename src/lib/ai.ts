interface Message {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function callZai(messages: Message[]): Promise<string> {
  const model = process.env.ZAI_MODEL || 'glm-4.5-flash';
  const maxRetries = 3;
  const baseDelayMs = 500;

  for (let attempt = 1; attempt <= maxRetries + 1; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 60000); // 60초 타임아웃

    try {
      const response = await fetch('https://open.bigmodel.cn/api/paas/v4/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.ZAI_API_KEY}`,
        },
        body: JSON.stringify({ model, messages }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      const status = response.status;
      if (response.ok) {
        const data = await response.json();
        return data.choices[0].message.content as string;
      }

      const text = await response.text().catch(() => response.statusText);
      console.error(`[AI API Error] Status: ${status}, Response: ${text}`);

      const retryAfter = response.headers.get('Retry-After');
      const retryAfterMs = retryAfter ? Number(retryAfter) * 1000 : NaN;

      const isRetryable = status === 429 || [500, 502, 503, 504].includes(status);
      if (isRetryable && attempt <= maxRetries) {
        const jitter = Math.floor(Math.random() * 200);
        const backoff = retryAfterMs && !Number.isNaN(retryAfterMs) ? retryAfterMs : baseDelayMs * 2 ** (attempt - 1);
        await delay(backoff + jitter);
        continue;
      }

      throw new Error(`AI API error: ${status} ${response.statusText} - ${text}`);
    } catch (error: any) {
      clearTimeout(timeoutId);
      const isTimeout =
        error.name === 'AbortError' ||
        error.code === 'UND_ERR_HEADERS_TIMEOUT' ||
        error.code === 'UND_ERR_CONNECT_TIMEOUT';

      if (isTimeout) {
        console.warn(`[AI API] Attempt ${attempt} failed (${error.code ?? error.name}). Retrying...`);
        if (attempt <= maxRetries) {
          await delay(baseDelayMs * 2 ** (attempt - 1));
          continue;
        }
        throw new Error('AI API request timed out after multiple attempts');
      }
      throw error;
    }
  }

  throw new Error('AI API error: max retries exceeded');
}

export interface AIExercise {
  name: string;
  description: string;
  category: 'stretch' | 'strength';
  durationMin: number;
  difficulty: 'easy' | 'medium' | 'hard';
  targetSymptoms: string[];
}

export async function recommendExercises(
  symptoms: string[],
  painLevel: number,
  canStrength: boolean,
  pool: AIExercise[],
  condition: number = 3
): Promise<AIExercise[]> {
  const poolJson = JSON.stringify(pool.map(ex => ({
    name: ex.name,
    description: ex.description,
    category: ex.category,
    difficulty: ex.difficulty,
    durationMin: ex.durationMin,
    targetSymptoms: ex.targetSymptoms,
  })));

  // 컨디션 기반 강도 가이드라인
  const conditionGuide =
    condition <= 2
      ? 'Patient condition is VERY POOR (1-2/5). Only recommend "easy" difficulty exercises under 5 minutes. Prefer seated or lying-down stretches.'
      : condition === 3
      ? 'Patient condition is FAIR (3/5). Prefer "easy" difficulty. Duration should be 5-10 minutes max.'
      : 'Patient condition is GOOD (4-5/5). Any difficulty level is acceptable. Normal duration is fine.';

  const result = await callZai([
    {
      role: 'system',
      content:
        'You are an exercise recommendation assistant helping caregivers of cancer patients. ' +
        'Based on the provided list of exercises, select 2-3 safe, gentle exercises best suited to the patient\'s current condition. ' +
        'Strictly prohibited: making diagnoses, claiming treatment effects, mentioning medications, suggesting alternatives to medical treatment, or recommending commercial products. ' +
        'Reflect that these are complementary activities. ' +
        'Respond ONLY with the JSON array containing the selected exercise objects from the pool.\n' +
        'Output format: [{"name":"...","description":"...","category":"...","durationMin":...,"difficulty":"...","targetSymptoms":[...]}]',
    },
    {
      role: 'user',
      content:
        `Exercise Pool (Select from these ONLY):\n${poolJson}\n\n` +
        `Patient status:\n` +
        `- Overall condition: ${condition}/5 (1=very poor, 5=very good)\n` +
        `- Symptoms: ${symptoms.length > 0 ? symptoms.join(', ') : 'None'}\n` +
        `- Pain level: ${painLevel}/10\n` +
        `- Strength training capable: ${canStrength ? 'Yes' : 'No (stretching only)'}\n\n` +
        `Intensity guideline: ${conditionGuide}\n\n` +
        'Select the 2-3 most suitable exercises from the pool and return as a JSON array.',
    },
  ]);

  const json = result.match(/\[[\s\S]*\]/)?.[0];
  if (!json) throw new Error('Failed to parse AI response');
  return JSON.parse(json) as AIExercise[];
}

export async function generatePacketSummary(
  checkins: {
    checkinDate: Date;
    condition: number;
    painLevel: number;
    sleepHours: number | null;
    symptoms: string[];
    memo: string | null;
  }[],
  startDate: string,
  endDate: string
): Promise<string> {
  const dataText = checkins
    .map(
      (c) =>
        `Date: ${new Date(c.checkinDate).toISOString().split('T')[0]}, ` +
        `Condition: ${c.condition}/5, ` +
        `Pain: ${c.painLevel}/10, ` +
        `Sleep: ${c.sleepHours != null ? `${c.sleepHours}h` : 'not recorded'}, ` +
        `Symptoms: ${c.symptoms.length > 0 ? c.symptoms.join(', ') : 'None'}` +
        (c.memo ? `, Note: ${c.memo}` : '')
    )
    .join('\n');

  return callZai([
    {
      role: 'system',
      content:
        'You are an assistant that helps organize health records for caregivers of patients. ' +
        'Strictly prohibited: making diagnoses, suggesting treatment methods, recommending medication changes, suggesting specific therapies, or mentioning commercial products or services. ' +
        'Your only role is to objectively summarize recorded data to help prepare for healthcare provider consultations. ' +
        'Write all content in factual terms such as "according to the records" or "observed pattern". ' +
        'Do not include any judgment about treatment effects or prognosis.',
    },
    {
      role: 'user',
      content:
        `The following are health records from ${startDate} to ${endDate}:\n\n${dataText}\n\n` +
        'Based on these records, please write a summary to prepare for a healthcare provider consultation.\n\n' +
        'Include:\n' +
        '1. Overall condition trend (2-3 sentences, factual only)\n' +
        '2. Frequently observed symptoms and frequency patterns\n' +
        '3. Key observations to share with the healthcare provider\n\n' +
        'Strictly prohibited: diagnostic assumptions, treatment recommendations, medication references, prognosis judgments, or commercial content.',
    },
  ]);
}
