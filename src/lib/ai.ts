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
  condition: number = 3
): Promise<AIExercise[]> {
  const poolJson = JSON.stringify(pool.map(ex => ({
    name: ex.name,
    description: ex.description,
    category: ex.category,
    difficulty: ex.difficulty,
    durationMin: ex.durationMin,
  })));

  const conditionGuide =
    condition <= 2
      ? 'Patient condition is VERY POOR (1-2/5). Only recommend "easy" difficulty exercises under 5 minutes. Prefer seated or lying-down stretches.'
      : condition === 3
      ? 'Patient condition is FAIR (3/5). Prefer "easy" difficulty. Duration should be 5-10 minutes max.'
      : 'Patient condition is GOOD (4-5/5). Any difficulty level is acceptable. Normal duration is fine.';

  const result = await callAI([
    {
      role: 'system',
      content:
        'You are an exercise recommendation assistant for cancer patients. ' +
        'Based on the patient\'s cancer type, pain level, symptoms, and available exercise pool, select 2-3 safe, gentle exercises. ' +
        'Consider the specific cancer type when recommending — e.g., avoid intense abdominal exercises for Liver/Stomach/Colorectal/Pancreatic Cancer, ' +
        'avoid heavy upper-body exercises for Breast/Lung Cancer, etc. ' +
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
        `- Overall condition: ${condition}/5 (1=very poor, 5=very good)\n` +
        `- Today's symptoms: ${symptomText || 'None reported'}\n` +
        `- Pain level: ${painLevel}/10\n` +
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
    symptomText?: string | null;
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
        `Symptoms: ${c.symptomText || 'None'}` +
        (c.memo ? `, Note: ${c.memo}` : '')
    )
    .join('\n');

  return callAI([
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
