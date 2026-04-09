'use client';

import { useState } from 'react';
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
}

const MOOD_EMOJI = ['', '😞', '😔', '😐', '🙂', '😊'];

export default function CaregiverPage() {
  const qc = useQueryClient();
  const t = useT();
  const today = format(new Date(), 'yyyy-MM-dd');
  const [mood, setMood] = useState(3);
  const [stress, setStress] = useState(3);
  const [note, setNote] = useState('');
  const [checked, setChecked] = useState<Set<number>>(new Set());
  const [saved, setSaved] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  const MOOD_LABEL = ['', t('caregiverMood1'), t('caregiverMood2'), t('caregiverMood3'), t('caregiverMood4'), t('caregiverMood5')];
  const STRESS_LABEL = ['', t('caregiverStress1'), t('caregiverStress2'), t('caregiverStress3'), t('caregiverStress4'), t('caregiverStress5')];
  const CAREGIVER_CHECKLIST = [t('caregiverCheck1'), t('caregiverCheck2'), t('caregiverCheck3'), t('caregiverCheck4'), t('caregiverCheck5')];
  const RESOURCE_TIPS = [
    { title: t('caregiverTip1Title'), desc: t('caregiverTip1Desc') },
    { title: t('caregiverTip2Title'), desc: t('caregiverTip2Desc') },
    { title: t('caregiverTip3Title'), desc: t('caregiverTip3Desc') },
  ];

  const { data: moods = [] } = useQuery<CaregiverMood[]>({
    queryKey: ['caregiver-moods'],
    queryFn: () => axios.get('/api/caregiver/mood?days=14').then((r) => r.data),
  });

  const saveMutation = useMutation({
    mutationFn: () => axios.post('/api/caregiver/mood', { mood, stress, note }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['caregiver-moods'] });
      setSaved(true);
      setIsEditing(false);
    },
  });

  const toggleCheck = (i: number) =>
    setChecked((prev) => {
      const next = new Set(prev);
      next.has(i) ? next.delete(i) : next.add(i);
      return next;
    });

  const todayRecord = moods.find((m) => m.moodDate.slice(0, 10) === today);

  return (
    <div className="p-4">
      <PageHeader title={t('caregiverTitle')} showBack />

      <div className="bg-purple-50 rounded-2xl p-4 mb-5 text-sm text-purple-700 leading-relaxed">
        {t('caregiverIntro')}
      </div>

      {todayRecord && !isEditing ? (
        <>
          <div className="bg-white rounded-2xl p-4 shadow-sm mb-3">
            <p className="text-xs text-gray-400 mb-2">{t('caregiverTodayDone')}</p>
            <div className="flex gap-6">
              <div className="text-center">
                <p className="text-3xl">{MOOD_EMOJI[todayRecord.mood]}</p>
                <p className="text-xs text-gray-500 mt-1">{MOOD_LABEL[todayRecord.mood]}</p>
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs text-gray-500">{t('caregiverStress')}</span>
                  <div className="flex-1 h-2 bg-gray-100 rounded-full">
                    <div
                      className="h-2 bg-purple-400 rounded-full"
                      style={{ width: `${(todayRecord.stress / 5) * 100}%` }}
                    />
                  </div>
                  <span className="text-xs text-purple-600">{STRESS_LABEL[todayRecord.stress]}</span>
                </div>
                {todayRecord.note && (
                  <p className="text-sm text-gray-600 mt-2 bg-gray-50 rounded-xl p-2">{todayRecord.note}</p>
                )}
              </div>
            </div>
          </div>
          <button
            onClick={() => setIsEditing(true)}
            className="w-full py-2.5 mb-5 rounded-xl border border-purple-300 text-purple-600 text-sm font-medium hover:bg-purple-50 transition-colors"
          >
            ✏️ {t('caregiverReRecord')}
          </button>
        </>
      ) : saved ? (
        <div className="bg-purple-50 border border-purple-200 rounded-2xl p-4 mb-5 text-center">
          <p className="text-2xl mb-1">💜</p>
          <p className="text-sm font-medium text-purple-700">{t('caregiverSavedTitle')}</p>
          <p className="text-xs text-purple-500 mt-1">{t('caregiverSavedSub')}</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl p-4 shadow-sm mb-5 space-y-4">
          <p className="text-sm font-semibold text-gray-800">{t('caregiverTodayState')}</p>

          <div>
            <p className="text-xs text-gray-500 mb-2">{t('caregiverMoodQuestion')}</p>
            <div className="flex justify-between">
              {[1, 2, 3, 4, 5].map((v) => (
                <button
                  key={`mood-${v}`}
                  onClick={() => setMood(v)}
                  className={`flex flex-col items-center flex-1 py-2 rounded-xl transition-all ${
                    mood === v ? 'bg-purple-50 scale-110' : ''
                  }`}
                >
                  <span className="text-2xl">{MOOD_EMOJI[v]}</span>
                  <span className="text-xs text-gray-400 mt-0.5">{MOOD_LABEL[v]}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs text-gray-500 mb-2">{t('caregiverStressLabel')}</p>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((v) => (
                <button
                  key={`stress-${v}`}
                  onClick={() => setStress(v)}
                  className={`flex-1 py-2 rounded-xl text-xs font-medium transition-colors ${
                    stress === v
                      ? v <= 2 ? 'bg-red-500 text-white' : v === 3 ? 'bg-yellow-400 text-white' : 'bg-green-500 text-white'
                      : 'bg-gray-100 text-gray-500'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
            <p className="text-xs text-center text-gray-400 mt-1">{STRESS_LABEL[stress]}</p>
          </div>

          <div>
            <p className="text-xs text-gray-500 mb-2">{t('caregiverNoteLabel')}</p>
            <textarea
              placeholder={t('caregiverNotePlaceholder')}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
              className="w-full border border-gray-200 rounded-xl p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-purple-400"
            />
          </div>

          <button
            onClick={() => saveMutation.mutate()}
            disabled={saveMutation.isPending}
            className="w-full py-3 bg-purple-500 text-white rounded-xl font-medium disabled:opacity-50"
          >
            {saveMutation.isPending ? t('saving') : t('caregiverSave')}
          </button>
        </div>
      )}

      {/* Caregiver checklist */}
      <div className="bg-white rounded-2xl p-4 shadow-sm mb-5">
        <p className="text-sm font-semibold text-gray-800 mb-3">{t('caregiverChecklistTitle')}</p>
        <div className="space-y-2">
          {CAREGIVER_CHECKLIST.map((item, i) => (
            <button
              key={`checklist-${i}`}
              onClick={() => toggleCheck(i)}
              className="w-full flex items-center gap-3 py-2 text-left"
            >
              <span
                className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors ${
                  checked.has(i) ? 'bg-purple-500 border-purple-500 text-white' : 'border-gray-300'
                }`}
              >
                {checked.has(i) && <span className="text-xs">✓</span>}
              </span>
              <span className={`text-sm ${checked.has(i) ? 'text-gray-400 line-through' : 'text-gray-700'}`}>
                {item}
              </span>
            </button>
          ))}
        </div>
        {checked.size > 0 && (
          <p className="text-xs text-purple-500 text-center mt-2">
            {checked.size}/{CAREGIVER_CHECKLIST.length} done — {t('caregiverChecklistDone')}
          </p>
        )}
      </div>

      {/* Past records */}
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
                <div className="flex-1 h-1.5 bg-gray-100 rounded-full">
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

      {/* Help tips */}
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
