'use client';

import { useState, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { MEAL_OPTIONS } from '@/lib/constants';
import RedFlagAlert from '@/components/common/RedFlagAlert';
import { useT } from '@/hooks/useT';

const TOTAL_STEPS = 6;

const TREATMENT_STAGES = [
  'During Chemotherapy / Radiation',
  'Post-Treatment Recovery',
  'Survivorship / Maintenance',
] as const;

interface FormData {
  condition: number;
  painLevel: number;
  sleepHours: number;
  mealStatus: string;
  symptomText: string;
  memo: string;
}

export default function CheckInPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const t = useT();
  const [step, setStep] = useState(1);
  const [showRedFlag, setShowRedFlag] = useState(false);
  const [showDone, setShowDone] = useState(false);
  const [treatmentStage, setTreatmentStage] = useState<string>('');
  const [form, setForm] = useState<FormData>({
    condition: 3,
    painLevel: 0,
    sleepHours: 7,
    mealStatus: 'Good',
    symptomText: '',
    memo: '',
  });

  const { data: patient } = useQuery({
    queryKey: ['patient'],
    queryFn: () => axios.get('/api/patients').then((r) => r.data?.[0] ?? null),
  });

  // Pre-select patient's current treatment stage
  useEffect(() => {
    if (patient?.treatmentStage && !treatmentStage) {
      setTreatmentStage(patient.treatmentStage);
    }
  }, [patient, treatmentStage]);

  const today = new Date().toISOString().split('T')[0];
  const { data: todayCheckin } = useQuery({
    queryKey: ['checkin-today'],
    queryFn: () =>
      axios.get('/api/checkins?limit=1').then((r) => {
        const list = r.data.checkins ?? [];
        return list[0]?.checkinDate === today ? list[0] : null;
      }),
  });

  const mutation = useMutation({
    mutationFn: async (data: FormData) => {
      // Update treatment stage on patient profile if changed
      if (patient?.id && treatmentStage && treatmentStage !== patient.treatmentStage) {
        await axios.put('/api/patients', { id: patient.id, treatmentStage });
        queryClient.invalidateQueries({ queryKey: ['patient'] });
      }
      return axios.post('/api/checkins', data);
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['checkins'] });
      queryClient.invalidateQueries({ queryKey: ['checkin-today'] });
      queryClient.invalidateQueries({ queryKey: ['checkin-history'] });
      queryClient.invalidateQueries({ queryKey: ['exercises', 'today'] });
      if (res.data.hasRedFlag) {
        setShowRedFlag(true);
      } else {
        setShowDone(true);
      }
    },
  });

  if (showRedFlag) {
    return <RedFlagAlert onContinue={() => router.push('/dashboard')} />;
  }

  if (showDone) {
    const tips = [
      { id: 1, icon: '💡', text: t('checkinTip1') },
      { id: 2, icon: '📅', text: t('checkinTip2') },
      { id: 3, icon: '👥', text: t('checkinTip3') },
      { id: 4, icon: '🤝', text: t('checkinTip4') },
      { id: 5, icon: '📝', text: t('checkinTip5') },
    ];

    return (
      <div className="min-h-screen bg-gray-50 px-4 py-8 flex flex-col pb-16">
        <div className="flex flex-col items-center text-center mb-6 shrink-0">
          <div className="text-5xl mb-2">✅</div>
          <h1 className="text-xl font-bold text-gray-900">{t('checkinDone') || 'Check-in Complete'}</h1>
          <p className="text-xs text-gray-400 mt-1">Here are some tips for your journey today</p>
        </div>

        <div className="flex-1 space-y-4 pr-1 mb-6">
          <div className="bg-blue-600/5 text-blue-800 border border-blue-100 rounded-2xl p-4 mb-2">
            <h2 className="font-bold text-sm text-blue-900 flex items-center gap-2">
              ✨ {t('checkinTipTitle') || 'Tips for Your Health Journey'}
            </h2>
          </div>

          {tips.map((tip) => (
            <div key={tip.id} className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm flex gap-4 items-start hover:border-blue-100 hover:shadow transition-all duration-300">
              <span className="text-2xl p-2 bg-blue-50/50 rounded-xl shrink-0">{tip.icon}</span>
              <p className="text-gray-700 text-sm leading-relaxed whitespace-pre-wrap">{tip.text}</p>
            </div>
          ))}
        </div>

        <div className="w-full pt-2">
          <button
            onClick={() => router.push('/exercise')}
            className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-semibold shadow-md hover:shadow-lg transition-all duration-300 flex items-center justify-center gap-2"
          >
            {t('confirm') || 'Confirm'} →
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header + progress bar */}
      <div className="bg-white px-4 pt-4 pb-3 border-b border-gray-100">
        <div className="flex items-center gap-3 mb-3">
          <button onClick={() => (step > 1 ? setStep((s) => s - 1) : router.back())} className="text-gray-400">
            ←
          </button>
          <h1 className="font-semibold text-gray-800">{t('checkinTitle')}</h1>
          <span className="ml-auto text-sm text-gray-400">
            {step} / {TOTAL_STEPS}
          </span>
        </div>
        <div className="h-1.5 bg-gray-100 rounded-full">
          <div
            className="h-1.5 bg-blue-500 rounded-full transition-all duration-300"
            style={{ width: `${(step / TOTAL_STEPS) * 100}%` }}
          />
        </div>
      </div>

      {todayCheckin && (
        <div className="bg-amber-50 border-b border-amber-100 px-4 py-2 text-xs text-amber-700 flex items-center gap-2">
          <span>⚠️</span>
          <span>You already checked in today. Saving again will add a new record.</span>
        </div>
      )}

      <div className="flex-1 p-4 overflow-y-auto pb-6">
        {/* Step 1: Treatment Stage */}
        {step === 1 && (
          <div>
            <h2 className="text-xl font-bold text-gray-900 mb-1">{t('checkinStageTitle')}</h2>
            <p className="text-gray-500 text-sm mb-6">{t('checkinStageSub')}</p>
            <div className="space-y-3">
              {([
                { key: 'treatmentStage1', descKey: 'treatmentStage1Desc', value: TREATMENT_STAGES[0], icon: '💊' },
                { key: 'treatmentStage2', descKey: 'treatmentStage2Desc', value: TREATMENT_STAGES[1], icon: '🌱' },
                { key: 'treatmentStage3', descKey: 'treatmentStage3Desc', value: TREATMENT_STAGES[2], icon: '🌟' },
              ] as const).map(({ key, descKey, value, icon }) => (
                <button
                  key={value}
                  onClick={() => setTreatmentStage(value)}
                  className={`w-full flex items-center gap-4 p-4 rounded-2xl border-2 text-left transition-all ${
                    treatmentStage === value
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 bg-white hover:border-gray-300'
                  }`}
                >
                  <span className="text-3xl">{icon}</span>
                  <div>
                    <p className={`font-semibold text-sm ${treatmentStage === value ? 'text-blue-700' : 'text-gray-800'}`}>
                      {t(key)}
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">{t(descKey)}</p>
                  </div>
                  {treatmentStage === value && (
                    <span className="ml-auto text-blue-500 text-lg">✓</span>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 2: Condition (was Step 1) */}
        {step === 2 && (
          <div>
            <h2 className="text-xl font-bold text-gray-900 mb-1">{t('checkinStep1Title')}</h2>
            <p className="text-gray-500 text-sm mb-8">{t('checkinStep1Sub')}</p>
            <div className="flex justify-between gap-2 mb-4">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={`condition-${n}`}
                  onClick={() => setForm((p) => ({ ...p, condition: n }))}
                  className={`flex-1 aspect-square rounded-2xl text-2xl font-bold transition-all ${
                    form.condition === n
                      ? 'bg-blue-500 text-white shadow-lg scale-105'
                      : 'bg-white text-gray-600 border border-gray-200'
                  }`}
                >
                  {['😞', '😔', '😐', '🙂', '😊'][n - 1]}
                </button>
              ))}
            </div>
            <div className="flex justify-between text-xs text-gray-400">
              <span>{t('checkinStep1Bad')}</span>
              <span>{t('checkinStep1Good')}</span>
            </div>
          </div>
        )}

        {/* Step 3: Pain (was Step 2) */}
        {step === 3 && (
          <div>
            <h2 className="text-xl font-bold text-gray-900 mb-1">{t('checkinStep2Title')}</h2>
            <p className="text-gray-500 text-sm mb-8">{t('checkinStep2Sub')}</p>
            <div className="text-center mb-6">
              <span className="text-6xl font-bold text-blue-600">{form.painLevel}</span>
              <span className="text-2xl text-gray-400 ml-1">/ 10</span>
            </div>
            <input
              type="range"
              min={0}
              max={10}
              value={form.painLevel}
              onChange={(e) => setForm((p) => ({ ...p, painLevel: parseInt(e.target.value) }))}
              className="w-full accent-blue-500"
            />
            <div className="flex justify-between text-xs text-gray-400 mt-1">
              <span>{t('checkinStep2None')}</span>
              <span>{t('checkinStep2Severe')}</span>
            </div>
            {form.painLevel >= 9 && (
              <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
                {t('checkinStep2Warning')}
              </div>
            )}
          </div>
        )}

        {/* Step 4: Sleep/Meals (was Step 3) */}
        {step === 4 && (
          <div>
            <h2 className="text-xl font-bold text-gray-900 mb-6">{t('checkinStep3Title')}</h2>
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-3">
                {t('checkinStep3Sleep')}
              </label>
              <div className="bg-white rounded-2xl p-4 border border-gray-200">
                <div className="text-center mb-3">
                  <span className="text-4xl font-bold text-blue-600">{form.sleepHours}</span>
                  <span className="text-lg text-gray-400 ml-1">{t('hours') || 'hours'}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={24}
                  step={0.5}
                  value={form.sleepHours}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, sleepHours: parseFloat(e.target.value) }))
                  }
                  className="w-full accent-blue-500"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">{t('checkinStep3Meal')}</label>
              <div className="grid grid-cols-3 gap-3">
                {MEAL_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    onClick={() => setForm((p) => ({ ...p, mealStatus: opt }))}
                    className={`p-4 rounded-2xl border-2 text-center transition-all ${
                      form.mealStatus === opt
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 bg-white'
                    }`}
                  >
                    <div className="text-sm font-medium text-gray-700">{opt}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Step 5: Symptom input (was Step 4) */}
        {step === 5 && (
          <div>
            <h2 className="text-xl font-bold text-gray-900 mb-1">{t('checkinStep4Title')}</h2>
            <p className="text-gray-500 text-sm mb-4">{t('checkinStep4Sub')}</p>
            <textarea
              value={form.symptomText}
              onChange={(e) => setForm((p) => ({ ...p, symptomText: e.target.value }))}
              placeholder={t('checkinStep4Placeholder')}
              className="w-full h-40 p-4 border border-gray-300 rounded-2xl resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              maxLength={500}
            />
            <p className="text-right text-xs text-gray-400 mt-1">{form.symptomText.length} / 500</p>
          </div>
        )}

        {/* Step 6: Memo (was Step 5) */}
        {step === 6 && (
          <div>
            <h2 className="text-xl font-bold text-gray-900 mb-1">{t('checkinStep5Title')}</h2>
            <p className="text-gray-500 text-sm mb-4">{t('checkinStep5Sub')}</p>
            <textarea
              value={form.memo}
              onChange={(e) => setForm((p) => ({ ...p, memo: e.target.value }))}
              placeholder={t('checkinStep5Placeholder')}
              className="w-full h-56 p-4 border border-gray-300 rounded-2xl resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              maxLength={500}
            />
            <p className="text-right text-xs text-gray-400 mt-1">{form.memo.length} / 500</p>
          </div>
        )}
        <div className="mt-8">
          {step < TOTAL_STEPS ? (
            <button
              onClick={() => setStep((s) => s + 1)}
              className="w-full py-4 bg-blue-500 text-white rounded-2xl font-semibold hover:bg-blue-600 transition-colors"
            >
              {t('next')}
            </button>
          ) : (
            <button
              onClick={() => mutation.mutate(form)}
              disabled={mutation.isPending}
              className="w-full py-4 bg-blue-500 text-white rounded-2xl font-semibold hover:bg-blue-600 disabled:opacity-50 transition-colors"
            >
              {mutation.isPending ? t('saving') : t('checkinDone')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
