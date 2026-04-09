interface Message {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function callAI(messages: Message[]): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error('OPENAI_API_KEY is not set');

  const model = 'gpt-4o';
  const maxRetries = 3;
  const baseDelayMs = 500;

  for (let attempt = 1; attempt <= maxRetries + 1; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 60000);

    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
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
  reason?: string;
}

export async function recommendExercises(
  cancerType: string,
  painLevel: number,
  symptomText: string,
  pool: AIExercise[],
  condition: number = 3,
  treatmentStage: string = ''
): Promise<AIExercise[]> {
  const poolJson = JSON.stringify(pool.map((ex: any) => ({
    name: ex.name,
    description: ex.description,
    category: ex.category,
    difficulty: ex.difficulty,
    durationMin: ex.durationMin,
    targetStage: ex.targetStage,
  })));

  const conditionGuide =
    condition <= 2
      ? 'Patient condition is VERY POOR (1-2/5). Only recommend "easy" difficulty exercises under 5 minutes. Prefer seated or lying-down stretches.'
      : condition === 3
      ? 'Patient condition is FAIR (3/5). Prefer "easy" to "medium" difficulty. Duration should be 6-10 minutes.'
      : 'Patient condition is GOOD (4-5/5). "Medium" difficulty is acceptable. Normal duration is fine.';

  const stageGuide = treatmentStage.includes('Chemotherapy') || treatmentStage.includes('Radiation')
    ? 'TREATMENT STAGE — During Chemotherapy/Radiation: Patient is in active treatment. Prioritize gentle stretches only. Avoid any exercise that raises heart rate or causes fatigue. Maximum 8 minutes per exercise. Prefer seated or supine positions. Do NOT recommend strength exercises unless condition is 4+.'
    : treatmentStage.includes('Post-Treatment')
    ? 'TREATMENT STAGE — Post-Treatment Recovery: Patient has completed primary treatment. A balanced mix of stretches and light strength exercises is appropriate. Avoid high-intensity movements. Gradually increasing duration (up to 10 minutes) is fine.'
    : treatmentStage.includes('Survivorship')
    ? 'TREATMENT STAGE — Survivorship/Maintenance: Patient is in long-term recovery. Medium-difficulty exercises are appropriate. Focus on rebuilding strength and endurance. Normal exercise duration is acceptable.'
    : '';

  const result = await callAI([
    {
      role: 'system',
      content:
        'You are an exercise recommendation assistant for cancer patients. ' +
        'Based on the patient\'s cancer type, treatment stage, pain level, symptoms, and available exercise pool, select 2-3 safe exercises. ' +
        'Consider the specific cancer type when recommending — e.g., avoid intense abdominal exercises for Liver/Stomach/Colorectal/Pancreatic Cancer, ' +
        'avoid heavy upper-body exercises for Breast/Lung Cancer, etc. ' +
        'The treatment stage is the most important factor — always follow the stage guideline first, then adjust for condition and pain. ' +
        'Strictly prohibited: making diagnoses, claiming treatment effects, mentioning medications, suggesting alternatives to medical treatment, or recommending commercial products. ' +
        'These are complementary activities only. ' +
        'Respond ONLY with the JSON array containing the selected exercise objects from the pool. Include a "reason" field explaining why this exercise is suitable for the patient\'s current condition (1 sentence).\n' +
        'Output format: [{"name":"...","description":"...","category":"...","durationMin":...,"difficulty":"...","reason":"..."}]',
    },
    {
      role: 'user',
      content:
        `Exercise Pool (Select from these ONLY):\n${poolJson}\n\n` +
        `Patient status:\n` +
        `- Cancer type: ${cancerType}\n` +
        `- Treatment stage: ${treatmentStage || 'Not specified'}\n` +
        `- Overall condition: ${condition}/5 (1=very poor, 5=very good)\n` +
        `- Today's symptoms: ${symptomText || 'None reported'}\n` +
        `- Pain level: ${painLevel}/10\n` +
        (stageGuide ? `\n${stageGuide}\n` : '') +
        `Condition guideline: ${conditionGuide}\n\n` +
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
    symptomText?: string | null;
    memo: string | null;
  }[],
  startDate: string,
  endDate: string
): Promise<{ summary: string; symptoms: string[] }> {
  const dataText = checkins
    .map(
      (c) =>
        `Date: ${new Date(c.checkinDate).toISOString().split('T')[0]}, ` +
        `Condition: ${c.condition}/5, ` +
        `Pain: ${c.painLevel}/10, ` +
        `Sleep: ${c.sleepHours != null ? `${c.sleepHours}h` : 'not recorded'}, ` +
        `Symptoms: ${c.symptomText || 'None'}` +
        (c.memo ? `, Note: ${c.memo}` : '')
    )
    .join('\n');

  const raw = await callAI([
    {
      role: 'system',
      content:
        'You are an assistant that helps organize health records for caregivers of patients. ' +
        'Strictly prohibited: making diagnoses, suggesting treatment methods, recommending medication changes, suggesting specific therapies, or mentioning commercial products or services. ' +
        'Your only role is to objectively summarize recorded data to help prepare for healthcare provider consultations. ' +
        'Write all content in factual terms such as "according to the records" or "observed pattern". ' +
        'Do not include any judgment about treatment effects or prognosis. ' +
        'Respond ONLY with a JSON object in this exact format: {"summary":"...","symptoms":["keyword1","keyword2",...]}',
    },
    {
      role: 'user',
      content:
        `The following are health records from ${startDate} to ${endDate}:\n\n${dataText}\n\n` +
        'Based on these records, produce a JSON response with:\n' +
        '1. "summary": A factual summary (3-5 sentences) covering overall condition trend, frequently observed symptoms, and key observations to share with the healthcare provider.\n' +
        '2. "symptoms": An array of up to 5 distinct symptom keywords extracted from the records (short phrases only, e.g. "fatigue", "nausea"). Empty array if none.\n\n' +
        'Strictly prohibited in summary: diagnostic assumptions, treatment recommendations, medication references, prognosis judgments, or commercial content.',
    },
  ]);

  try {
    const json = raw.match(/\{[\s\S]*\}/)?.[0];
    if (!json) throw new Error('no json');
    const parsed = JSON.parse(json);
    return {
      summary: parsed.summary ?? raw,
      symptoms: Array.isArray(parsed.symptoms) ? parsed.symptoms.slice(0, 5) : [],
    };
  } catch {
    return { summary: raw, symptoms: [] };
  }
}

export async function analyzeMeal(
  cancerType: string,
  painLevel: number,
  symptomText: string,
  mealType: string,
  menuDescription: string
): Promise<string> {
  return callAI([
    {
      role: 'system',
      content:
        'You are a nutrition analysis assistant for cancer patients. ' +
        'Analyze the patient\'s meal and provide helpful feedback considering their cancer type and current condition. ' +
        'Focus on: nutritional balance, hydration, foods that may help or hinder recovery, and portion appropriateness. ' +
        'Strictly prohibited: making diagnoses, prescribing diets, recommending specific supplements or commercial products. ' +
        'Respond in English. Keep the response concise (3-5 sentences).',
    },
    {
      role: 'user',
      content:
        `Patient info:\n` +
        `- Cancer type: ${cancerType}\n` +
        `- Current pain level: ${painLevel}/10\n` +
        `- Current symptoms: ${symptomText || 'None reported'}\n\n` +
        `Meal info:\n` +
        `- Meal type: ${mealType}\n` +
        `- Menu: ${menuDescription}\n\n` +
        'Please analyze this meal and provide feedback appropriate for this patient\'s condition.',
    },
  ]);
}

export async function analyzeDaileMeals(
  cancerType: string,
  painLevel: number,
  symptomText: string,
  meals: { mealType: string; menu: string; appetite: number }[]
): Promise<string> {
  const mealsText = meals
    .map((m) => `- ${m.mealType}: ${m.menu} (appetite: ${m.appetite}/5)`)
    .join('\n');

  return callAI([
    {
      role: 'system',
      content:
        'You are a nutrition analysis assistant for cancer patients. ' +
        'Analyze all of today\'s meals together and provide a comprehensive daily nutrition summary. ' +
        'Focus on: overall calorie/protein adequacy, nutritional gaps, hydration, meal timing, and suggestions for improvement. ' +
        'Strictly prohibited: making diagnoses, prescribing diets, recommending specific supplements or commercial products. ' +
        'Respond in English. Keep the response concise (4-6 sentences).',
    },
    {
      role: 'user',
      content:
        `Patient info:\n` +
        `- Cancer type: ${cancerType}\n` +
        `- Current pain level: ${painLevel}/10\n` +
        `- Current symptoms: ${symptomText || 'None reported'}\n\n` +
        `Today's meals:\n${mealsText}\n\n` +
        'Please provide a comprehensive analysis of today\'s overall nutrition.',
    },
  ]);
}
