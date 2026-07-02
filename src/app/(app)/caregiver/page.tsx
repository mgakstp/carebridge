'use client';

import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { format } from 'date-fns';
import PageHeader from '@/components/layout/PageHeader';
import { useT } from '@/hooks/useT';

interface CaregiverMood {
  id: number;
  moodDate: string;
  mood: number;
  stress: number;
  note: string | null;
  problems?: string[];
}

const MOOD_EMOJI = ['', '😞', '😔', '😐', '🙂', '😊'];

export default function CaregiverPage() {
  const qc = useQueryClient();
  const t = useT();
  const today = format(new Date(), 'yyyy-MM-dd');
  const [mood, setMood] = useState(3);
  const [stress, setStress] = useState(3);
  const [note, setNote] = useState('');
  const [selectedProblems, setSelectedProblems] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  const MOOD_LABEL = ['', t('caregiverMood1'), t('caregiverMood2'), t('caregiverMood3'), t('caregiverMood4'), t('caregiverMood5')];
  const STRESS_LABEL = ['', t('caregiverStress1'), t('caregiverStress2'), t('caregiverStress3'), t('caregiverStress4'), t('caregiverStress5')];
  const RESOURCE_TIPS = [
    { title: t('caregiverTip1Title'), desc: t('caregiverTip1Desc') },
    { title: t('caregiverTip2Title'), desc: t('caregiverTip2Desc') },
    { title: t('caregiverTip3Title'), desc: t('caregiverTip3Desc') },
  ];

  const PROBLEM_CATEGORIES = [
    {
      id: 'practical',
      title: t('caregiverProblemCatPractical') || 'Practical Problems',
      color: 'bg-emerald-50 text-emerald-800 border-emerald-100',
      items: [
        { key: 'caregiverProblemPractical1', label: t('caregiverProblemPractical1') },
        { key: 'caregiverProblemPractical2', label: t('caregiverProblemPractical2') },
        { key: 'caregiverProblemPractical3', label: t('caregiverProblemPractical3') },
        { key: 'caregiverProblemPractical4', label: t('caregiverProblemPractical4') },
        { key: 'caregiverProblemPractical5', label: t('caregiverProblemPractical5') },
        { key: 'caregiverProblemPractical6', label: t('caregiverProblemPractical6') },
      ]
    },
    {
      id: 'family',
      title: t('caregiverProblemCatFamily') || 'Social/Family Problems',
      color: 'bg-blue-50 text-blue-800 border-blue-100',
      items: [
        { key: 'caregiverProblemFamily1', label: t('caregiverProblemFamily1') },
        { key: 'caregiverProblemFamily2', label: t('caregiverProblemFamily2') },
        { key: 'caregiverProblemFamily3', label: t('caregiverProblemFamily3') },
        { key: 'caregiverProblemFamily4', label: t('caregiverProblemFamily4') },
        { key: 'caregiverProblemFamily5', label: t('caregiverProblemFamily5') },
        { key: 'caregiverProblemFamily6', label: t('caregiverProblemFamily6') },
      ]
    },
    {
      id: 'info',
      title: t('caregiverProblemCatInfo') || 'Information Problems',
      color: 'bg-amber-50 text-amber-800 border-amber-100',
      items: [
        { key: 'caregiverProblemInfo1', label: t('caregiverProblemInfo1') },
        { key: 'caregiverProblemInfo2', label: t('caregiverProblemInfo2') },
        { key: 'caregiverProblemInfo3', label: t('caregiverProblemInfo3') },
        { key: 'caregiverProblemInfo4', label: t('caregiverProblemInfo4') },
        { key: 'caregiverProblemInfo5', label: t('caregiverProblemInfo5') },
      ]
    },
    {
      id: 'emotional',
      title: t('caregiverProblemCatEmotional') || 'Emotional Problems',
      color: 'bg-rose-50 text-rose-800 border-rose-100',
      items: [
        { key: 'caregiverProblemEmotional1', label: t('caregiverProblemEmotional1') },
        { key: 'caregiverProblemEmotional2', label: t('caregiverProblemEmotional2') },
        { key: 'caregiverProblemEmotional3', label: t('caregiverProblemEmotional3') },
        { key: 'caregiverProblemEmotional4', label: t('caregiverProblemEmotional4') },
        { key: 'caregiverProblemEmotional5', label: t('caregiverProblemEmotional5') },
        { key: 'caregiverProblemEmotional6', label: t('caregiverProblemEmotional6') },
        { key: 'caregiverProblemEmotional7', label: t('caregiverProblemEmotional7') },
      ]
    },
    {
      id: 'spiritual',
      title: t('caregiverProblemCatSpiritual') || 'Spiritual Problems',
      color: 'bg-indigo-50 text-indigo-800 border-indigo-100',
      items: [
        { key: 'caregiverProblemSpiritual1', label: t('caregiverProblemSpiritual1') },
        { key: 'caregiverProblemSpiritual2', label: t('caregiverProblemSpiritual2') },
      ]
    },
    {
      id: 'physical',
      title: t('caregiverProblemCatPhysical') || 'Physical Problems',
      color: 'bg-purple-50 text-purple-800 border-purple-100',
      items: [
        { key: 'caregiverProblemPhysical1', label: t('caregiverProblemPhysical1') },
        { key: 'caregiverProblemPhysical2', label: t('caregiverProblemPhysical2') },
        { key: 'caregiverProblemPhysical3', label: t('caregiverProblemPhysical3') },
        { key: 'caregiverProblemPhysical4', label: t('caregiverProblemPhysical4') },
        { key: 'caregiverProblemPhysical5', label: t('caregiverProblemPhysical5') },
        { key: 'caregiverProblemPhysical6', label: t('caregiverProblemPhysical6') },
        { key: 'caregiverProblemPhysical7', label: t('caregiverProblemPhysical7') },
        { key: 'caregiverProblemPhysical8', label: t('caregiverProblemPhysical8') },
      ]
    }
  ];

  const { data: moods = [] } = useQuery<CaregiverMood[]>({
    queryKey: ['caregiver-moods'],
    queryFn: () => axios.get('/api/caregiver/mood?days=14').then((r) => r.data),
  });

  const todayRecord = moods.find((m) => m.moodDate.slice(0, 10) === today);

  const { data: aiAdvice, isLoading: isAdviceLoading } = useQuery({
    queryKey: ['caregiver-ai-advice', todayRecord?.id],
    queryFn: () =>
      axios
        .post('/api/caregiver/analyze', {
          problems: todayRecord?.problems ?? [],
          mood: todayRecord?.mood ?? 3,
          stress: todayRecord?.stress ?? 3,
        })
        .then((r) => r.data?.advice as string),
    enabled: !!todayRecord,
  });

  // Sync today's existing record to state when editing
  useEffect(() => {
    if (todayRecord) {
      setMood(todayRecord.mood);
      setStress(todayRecord.stress);
      setNote(todayRecord.note ?? '');
      setSelectedProblems(todayRecord.problems ?? []);
    }
  }, [todayRecord, isEditing]);

  const saveMutation = useMutation({
    mutationFn: () => axios.post('/api/caregiver/mood', { mood, stress, note, problems: selectedProblems }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['caregiver-moods'] });
      setSaved(true);
      setIsEditing(false);
    },
  });

  const toggleProblem = (key: string) => {
    setSelectedProblems((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  return (
    <div className="p-4 pb-28 max-w-lg mx-auto">
      <PageHeader title={t('caregiverTitle')} showBack />

      <div className="bg-purple-50 rounded-2xl p-4 mb-5 text-sm text-purple-700 leading-relaxed">
        {t('caregiverIntro')}
      </div>

      {todayRecord && !isEditing ? (
        <>
          {/* Today Completed Record View */}
          <div className="bg-white rounded-2xl p-4 shadow-sm mb-5 space-y-4">
            <p className="text-xs text-gray-400 font-semibold">{t('caregiverTodayDone')}</p>
            <div className="flex gap-6 pb-2 border-b border-gray-100">
              <div className="text-center">
                <p className="text-4xl">{MOOD_EMOJI[todayRecord.mood]}</p>
                <p className="text-xs text-gray-500 mt-1 font-medium">{MOOD_LABEL[todayRecord.mood]}</p>
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs text-gray-500 shrink-0">{t('caregiverStress')}</span>
                  <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-2 bg-purple-500 rounded-full"
                      style={{ width: `${(todayRecord.stress / 5) * 100}%` }}
                    />
                  </div>
                  <span className="text-xs font-semibold text-purple-600 shrink-0">{STRESS_LABEL[todayRecord.stress]}</span>
                </div>
                {todayRecord.note && (
                  <p className="text-xs text-gray-600 mt-2 bg-gray-50 rounded-xl p-3 leading-relaxed whitespace-pre-wrap">{todayRecord.note}</p>
                )}
              </div>
            </div>

            {/* List of checked problems today */}
            <div>
              <p className="text-xs font-semibold text-gray-700 mb-2">💡 Today&apos;s Difficulties &amp; Concerns</p>
              {todayRecord.problems && todayRecord.problems.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {todayRecord.problems.map((probKey) => (
                    <span key={probKey} className="px-2.5 py-1 bg-purple-50 text-purple-700 border border-purple-100 rounded-full text-xs font-medium">
                      {t(probKey as any) || probKey}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-gray-400 italic">No difficulties selected today.</p>
              )}
            </div>

            {/* AI Coaching Box Section */}
            <div className="mt-4 pt-4 border-t border-purple-100/50 bg-gradient-to-br from-purple-500/5 to-indigo-500/5 rounded-2xl p-4 border border-purple-100">
              <p className="text-xs font-bold text-purple-900 flex items-center gap-1.5 mb-2">
                🤖 AI Caregiver Coach Insights
              </p>
              {isAdviceLoading ? (
                <div className="flex items-center gap-2 py-1">
                  <div className="w-3.5 h-3.5 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
                  <span className="text-xs text-gray-400">AI is analyzing your well-being...</span>
                </div>
              ) : aiAdvice ? (
                <p className="text-xs text-purple-950 leading-relaxed font-semibold">{aiAdvice}</p>
              ) : (
                <p className="text-xs text-gray-400 italic">Could not load advice tips.</p>
              )}
            </div>
          </div>

          <button
            onClick={() => setIsEditing(true)}
            className="w-full py-3.5 mb-5 rounded-2xl border border-purple-300 text-purple-600 text-sm font-semibold hover:bg-purple-50 transition-all duration-300"
          >
            ✏️ {t('caregiverReRecord')}
          </button>
        </>
      ) : saved ? (
        <div className="bg-purple-50 border border-purple-200 rounded-2xl p-6 mb-5 text-center shadow-sm">
          <p className="text-4xl mb-2">💜</p>
          <p className="text-sm font-bold text-purple-700">{t('caregiverSavedTitle')}</p>
          <p className="text-xs text-purple-500 mt-1.5">{t('caregiverSavedSub')}</p>
        </div>
      ) : (
        /* Edit/Create Form View */
        <div className="space-y-5 mb-5">
          <div className="bg-white rounded-2xl p-4 shadow-sm space-y-4">
            <p className="text-sm font-semibold text-gray-800">{t('caregiverTodayState')}</p>

            {/* Mood Input */}
            <div>
              <p className="text-xs text-gray-500 mb-3">{t('caregiverMoodQuestion')}</p>
              <div className="flex justify-between gap-1">
                {[1, 2, 3, 4, 5].map((v) => (
                  <button
                    key={`mood-${v}`}
                    type="button"
                    onClick={() => setMood(v)}
                    className={`flex flex-col items-center flex-1 py-3 rounded-2xl border transition-all ${
                      mood === v
                        ? 'bg-purple-50 border-purple-300 shadow-sm scale-105'
                        : 'border-transparent bg-gray-50/50 hover:bg-gray-50'
                    }`}
                  >
                    <span className="text-2xl">{MOOD_EMOJI[v]}</span>
                    <span className="text-[10px] text-gray-500 mt-1 font-medium">{MOOD_LABEL[v]}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Stress Level Input */}
            <div>
              <p className="text-xs text-gray-500 mb-3">{t('caregiverStressLabel')}</p>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((v) => (
                  <button
                    key={`stress-${v}`}
                    type="button"
                    onClick={() => setStress(v)}
                    className={`flex-1 py-3 rounded-2xl text-xs font-semibold transition-all ${
                      stress === v
                        ? v <= 2
                          ? 'bg-red-500 text-white shadow'
                          : v === 3
                          ? 'bg-amber-400 text-white shadow'
                          : 'bg-emerald-500 text-white shadow'
                        : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-center text-gray-400 mt-2 font-medium">Stress status: {STRESS_LABEL[stress]}</p>
            </div>

            {/* Note Input */}
            <div>
              <p className="text-xs text-gray-500 mb-2">{t('caregiverNoteLabel')}</p>
              <textarea
                placeholder={t('caregiverNotePlaceholder')}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
                className="w-full border border-gray-200 rounded-2xl p-4 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-purple-400 bg-gray-50/30"
              />
            </div>
          </div>

          {/* 2단계 문제 목록 체크리스트 영역 */}
          <div className="space-y-4">
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-purple-100">
              <h2 className="text-sm font-bold text-gray-800">📋 Difficulties &amp; Concerns Checklist</h2>
              <p className="text-xs text-gray-400 mt-1">Please select all the challenges you have experienced over the past week.</p>
            </div>

            {PROBLEM_CATEGORIES.map((cat) => (
              <div key={cat.id} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 space-y-3">
                <div className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full border ${cat.color}`}>
                  {cat.title}
                </div>
                <div className="grid grid-cols-1 gap-2 pt-1">
                  {cat.items.map((item) => {
                    const isChecked = selectedProblems.includes(item.key);
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => toggleProblem(item.key)}
                        className="w-full flex items-center gap-3 py-2 text-left"
                      >
                        <span
                          className={`w-5 h-5 rounded-md border flex items-center justify-center flex-shrink-0 transition-all ${
                            isChecked
                              ? 'bg-purple-600 border-purple-600 text-white'
                              : 'border-gray-300 hover:border-purple-400 bg-white'
                          }`}
                        >
                          {isChecked && <span className="text-[10px]">✓</span>}
                        </span>
                        <span className={`text-sm ${isChecked ? 'text-purple-900 font-semibold' : 'text-gray-700 font-normal'}`}>
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <button
            onClick={() => saveMutation.mutate()}
            disabled={saveMutation.isPending}
            className="w-full py-4 bg-purple-600 hover:bg-purple-700 text-white rounded-2xl font-semibold disabled:opacity-50 transition-colors shadow-md shadow-purple-200"
          >
            {saveMutation.isPending ? t('saving') : t('caregiverSave')}
          </button>
        </div>
      )}

      {/* Past mood graph list */}
      {moods.length > 0 && (
        <div className="bg-white rounded-2xl p-4 shadow-sm mb-5">
          <p className="text-sm font-semibold text-gray-800 mb-3">{t('caregiverRecentTitle')}</p>
          <div className="space-y-2">
            {moods.slice(0, 7).map((m) => (
              <div key={m.id} className="flex items-center gap-3">
                <span className="text-lg">{MOOD_EMOJI[m.mood]}</span>
                <span className="text-xs text-gray-400 w-16 shrink-0">
                  {format(new Date(m.moodDate), 'M/d (EEE)')}
                </span>
                <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-1.5 bg-purple-300 rounded-full"
                    style={{ width: `${(m.mood / 5) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Resource Tips */}
      <div className="space-y-2">
        <p className="text-xs text-gray-400 mb-1">{t('caregiverTipsTitle')}</p>
        {RESOURCE_TIPS.map((tip) => (
          <div key={tip.title} className="bg-gray-50 rounded-2xl p-4">
            <p className="text-sm font-medium text-gray-700 mb-1">{tip.title}</p>
            <p className="text-xs text-gray-500 leading-relaxed">{tip.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
