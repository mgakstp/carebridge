'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { SYMPTOMS } from '@/lib/constants';
import { useT } from '@/hooks/useT';
import { useAutoTranslate } from '@/hooks/useAutoTranslate';
import PageHeader from '@/components/layout/PageHeader';

interface Exercise {
  id: number;
  name: string;
  description: string;
  category: string;
  targetSymptoms: string[];
  durationMin: number;
  difficulty: string;
}

type Category = 'all' | 'strength' | 'stretch';

function ExerciseCard({
  exercise,
  onComplete,
  isPending,
  isFavorite,
  onToggleFavorite,
  onEdit,
  onDelete,
  defaultExpanded,
  tr,
}: {
  exercise: Exercise;
  onComplete: () => void;
  isPending: boolean;
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  defaultExpanded?: boolean;
  tr: (text: string | null | undefined) => string;
}) {
  const [expanded, setExpanded] = useState(defaultExpanded ?? false);
  const [done, setDone] = useState(false);
  const t = useT();

  const displayName = tr(exercise.name);
  const displayDesc = tr(exercise.description);

  return (
    <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
      <div className="w-full p-4 cursor-pointer" onClick={() => setExpanded(!expanded)}>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-lg">{exercise.category === 'stretch' ? '🤸' : '💪'}</span>
              <p className="font-medium text-gray-800">{displayName}</p>
              {done && <span className="text-green-500 text-sm">✓</span>}
            </div>
            <div className="flex gap-2 ml-7">
              <span
                className={`text-xs px-2 py-0.5 rounded-full ${
                  exercise.category === 'stretch'
                    ? 'bg-green-100 text-green-700'
                    : 'bg-blue-100 text-blue-700'
                }`}
              >
                {tr(exercise.category === 'stretch' ? t('exerciseStretch') : t('exerciseStrength'))}
              </span>
              <span className="text-xs text-gray-400">{exercise.durationMin} {tr(t('exerciseDuration'))}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 ml-2">
            {onToggleFavorite && (
              <button
                onClick={(e) => { e.stopPropagation(); onToggleFavorite(); }}
                className="p-1"
                aria-label="Favorite"
              >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="w-5 h-5" fill={isFavorite ? '#ef4444' : 'none'} stroke={isFavorite ? '#ef4444' : '#9ca3af'} strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
                </svg>
              </button>
            )}
            <span className="text-gray-300">{expanded ? '▲' : '▼'}</span>
          </div>
        </div>
      </div>

      {expanded && (
        <div className="px-4 pb-4 border-t border-gray-50">
          <p className="text-sm text-gray-600 my-3 leading-relaxed">{displayDesc}</p>
          {exercise.targetSymptoms.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-3">
              {exercise.targetSymptoms.map((s) => (
                <span key={s} className="text-xs px-2 py-0.5 bg-gray-100 text-gray-500 rounded-full">
                  {tr(s)}
                </span>
              ))}
            </div>
          )}
          <button
            onClick={() => {
              onComplete();
              setDone(true);
            }}
            disabled={done || isPending}
            className={`w-full py-2.5 rounded-xl text-sm font-medium transition-colors ${
              done
                ? 'bg-green-100 text-green-700'
                : 'bg-blue-500 text-white hover:bg-blue-600 disabled:opacity-50'
            }`}
          >
            {done ? t('exerciseCompleted') : t('exerciseComplete')}
          </button>
          {(onEdit || onDelete) && (
            <div className="flex gap-3 mt-2 justify-end">
              {onEdit && (
                <button
                  onClick={(e) => { e.stopPropagation(); onEdit(); }}
                  className="text-xs text-blue-500 py-1"
                >
                  {t('edit')}
                </button>
              )}
              {onDelete && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (confirm(t('exerciseDeleteConfirm'))) onDelete();
                  }}
                  className="text-xs text-red-400 py-1"
                >
                  {t('delete')}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

interface NewExerciseForm {
  name: string;
  description: string;
  category: 'strength' | 'stretch';
  targetSymptoms: string[];
  durationMin: number;
  difficulty: 'easy' | 'medium' | 'hard';
}

function ExerciseModal({ onClose, editTarget }: { onClose: () => void; editTarget?: Exercise }) {
  const queryClient = useQueryClient();
  const t = useT();
  const [form, setForm] = useState<NewExerciseForm>({
    name: editTarget?.name ?? '',
    description: editTarget?.description ?? '',
    category: (editTarget?.category as 'strength' | 'stretch') ?? 'stretch',
    targetSymptoms: editTarget?.targetSymptoms ?? [],
    durationMin: editTarget?.durationMin ?? 5,
    difficulty: (editTarget?.difficulty as 'easy' | 'medium' | 'hard') ?? 'easy',
  });

  const mutation = useMutation({
    mutationFn: (data: NewExerciseForm) =>
      editTarget
        ? axios.put(`/api/exercises/${editTarget.id}`, data)
        : axios.post('/api/exercises', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['exercises'] });
      onClose();
    },
  });

  const toggleSymptom = (s: string) =>
    setForm((p) => ({
      ...p,
      targetSymptoms: p.targetSymptoms.includes(s)
        ? p.targetSymptoms.filter((x) => x !== s)
        : [...p.targetSymptoms, s],
    }));

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-end justify-center">
      <div className="bg-white rounded-t-3xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white flex items-center justify-between p-4 border-b border-gray-100">
          <h2 className="font-bold text-gray-900">{editTarget ? t('exerciseEditTitle') : t('exerciseAddTitle')}</h2>
          <button onClick={onClose} className="text-gray-400 text-xl">✕</button>
        </div>

        <div className="p-4 space-y-4">
          {/* 이름 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('exerciseNameLabel')} *</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder={t('exerciseNamePlaceholder')}
              className="w-full border border-gray-200 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              maxLength={50}
            />
          </div>

          {/* 설명 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('exerciseDescLabel')} *</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder={t('exerciseDescPlaceholder')}
              className="w-full border border-gray-200 rounded-xl p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows={3}
              maxLength={300}
            />
          </div>

          {/* 분류 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">{t('exerciseCategoryLabel')}</label>
            <div className="flex gap-2">
              {[
                { value: 'stretch', label: t('exerciseStretch') },
                { value: 'strength', label: t('exerciseStrength') },
              ].map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setForm((p) => ({ ...p, category: opt.value as 'strength' | 'stretch' }))}
                  className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    form.category === opt.value
                      ? 'bg-blue-500 text-white'
                      : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* 시간 + 난이도 */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('exerciseDurationLabel')}</label>
              <input
                type="number"
                min={1}
                max={60}
                value={form.durationMin}
                onChange={(e) => setForm((p) => ({ ...p, durationMin: parseInt(e.target.value) || 5 }))}
                className="w-full border border-gray-200 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('exerciseDifficultyLabel')}</label>
              <select
                value={form.difficulty}
                onChange={(e) => setForm((p) => ({ ...p, difficulty: e.target.value as 'easy' | 'medium' | 'hard' }))}
                className="w-full border border-gray-200 rounded-xl p-3 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="easy">{t('exerciseDifficultyEasy')}</option>
                <option value="medium">{t('exerciseDifficultyMedium')}</option>
                <option value="hard">{t('exerciseDifficultyHard')}</option>
              </select>
            </div>
          </div>

          {/* 관련 증상 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {t('exerciseSymptomsLabel')}
            </label>
            <div className="flex flex-wrap gap-2">
              {SYMPTOMS.map((s) => (
                <button
                  key={s}
                  onClick={() => toggleSymptom(s)}
                  className={`px-3 py-1.5 rounded-full text-xs border transition-colors ${
                    form.targetSymptoms.includes(s)
                      ? 'bg-blue-500 text-white border-blue-500'
                      : 'bg-white text-gray-600 border-gray-200'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={() => mutation.mutate(form)}
            disabled={!form.name.trim() || !form.description.trim() || mutation.isPending}
            className="w-full py-3.5 bg-blue-500 text-white rounded-xl font-semibold disabled:opacity-50 transition-colors hover:bg-blue-600"
          >
            {mutation.isPending ? t('saving') : editTarget ? t('exerciseEditSubmit') : t('exerciseAddSubmit')}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ExercisePage() {
  const queryClient = useQueryClient();
  const [category, setCategory] = useState<Category>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const t = useT();

  const { data: todayRec, isFetching: todayLoading, refetch: refetchToday } = useQuery({
    queryKey: ['exercises', 'today'],
    queryFn: ({ signal }) => axios.get('/api/exercises/today', { signal }).then((r) => r.data),
    retry: 0,
  });

  const { data: exercises } = useQuery<Exercise[]>({
    queryKey: ['exercises', 'list', category],
    queryFn: () =>
      axios
        .get(`/api/exercises${category !== 'all' ? `?category=${category}` : ''}`)
        .then((r) => r.data),
  });


  const { data: favorites } = useQuery<Exercise[]>({
    queryKey: ['exercises', 'favorites'],
    queryFn: () => axios.get('/api/exercises/favorites').then((r) => r.data),
  });

  const favoriteIds = new Set(favorites?.map((f) => f.id) ?? []);
  const favoriteNames = new Set(favorites?.map((f) => f.name) ?? []);
  const favoriteNameToId = new Map(favorites?.map((f) => [f.name, f.id]) ?? []);

  // 모든 운동 텍스트를 한 번에 번역 (카드별로 개별 요청하면 동시 호출로 실패)
  const allExerciseTexts = [
    t('exerciseStretch'),   // '스트레칭'
    t('exerciseStrength'),  // '근력운동'
    t('exerciseDuration'),  // '분'
    ...[
      ...(todayRec?.exercises ?? []),
      ...(exercises ?? []),
      ...(favorites ?? []),
    ].flatMap((ex: Exercise) => [ex.name, ex.description, ...ex.targetSymptoms]),
  ];
  const tr = useAutoTranslate(allExerciseTexts);

  const toggleFavoriteMutation = useMutation({
    mutationFn: ({ id, isFav, exercise }: { id: number; isFav: boolean; exercise?: Exercise }) =>
      isFav
        ? axios.delete(`/api/exercises/${id}/favorite`)
        : axios.post(`/api/exercises/${id}/favorite`, id === 0 ? { exercise } : {}),
    onMutate: async ({ id, isFav, exercise }) => {
      await queryClient.cancelQueries({ queryKey: ['exercises', 'favorites'] });
      const prev = queryClient.getQueryData<Exercise[]>(['exercises', 'favorites']);
      queryClient.setQueryData<Exercise[]>(['exercises', 'favorites'], (old = []) =>
        isFav
          ? old.filter((f) => f.id !== id && f.name !== exercise?.name)
          : exercise ? [...old, { ...exercise, id: id === 0 ? -Date.now() : id }] : old
      );
      return { prev };
    },
    onError: (err, _, context) => {
      queryClient.setQueryData(['exercises', 'favorites'], context?.prev);
      console.error('즐겨찾기 오류:', err);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['exercises', 'favorites'] }),
  });

  const completeMutation = useMutation({
    mutationFn: ({ id, exercise }: { id: number; exercise?: Exercise }) =>
      axios.post(`/api/exercises/${id}/complete`, id === 0 ? { exercise } : {}),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['exercises', 'logs'] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => axios.delete(`/api/exercises/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['exercises'] });
      queryClient.invalidateQueries({ queryKey: ['exercises', 'favorites'] });
    },
  });

  return (
    <div className="p-4">
      <PageHeader title={t('exerciseTitle')} showBack />
      <div className="flex justify-end mb-3">
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-600 rounded-xl text-sm font-medium"
        >
          {t('exerciseAddBtn')}
        </button>
      </div>

      {showAddModal && (
        <ExerciseModal onClose={() => setShowAddModal(false)} />
      )}

      {/* 오늘의 추천 */}
      <div className="mb-5">
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-semibold text-gray-700">{t('exerciseTodayTitle')}</h2>
          <button
            onClick={() => {
              if (todayLoading) {
                queryClient.cancelQueries({ queryKey: ['exercises', 'today'] });
              } else {
                refetchToday();
              }
            }}
            className={`flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-medium ${
              todayLoading
                ? 'bg-red-50 text-red-500'
                : 'bg-blue-50 text-blue-600'
            }`}
          >
            {todayLoading ? '✕ Cancel' : '✨ AI Recommend'}
          </button>
        </div>

        {todayLoading ? (
          <div className="bg-gray-50 rounded-2xl p-4 text-center text-gray-400 text-sm">AI is recommending exercises...</div>
        ) : todayRec?.hasRedFlag ? (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
            <p className="text-amber-800 font-medium text-sm">{t('exerciseRestMessage')}</p>
            <p className="text-amber-600 text-xs mt-1">{t('exerciseRestSub')}</p>
          </div>
        ) : todayRec?.noCheckin ? (
          <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 text-sm text-blue-700">
            Complete today&apos;s check-in to get AI exercise recommendations.
          </div>
        ) : todayRec?.aiError ? (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-sm text-red-700">
            Could not load AI recommendations. Please try again later.
          </div>
        ) : todayRec?.exercises?.length > 0 ? (
          <>
            <p className="text-xs text-gray-400 mb-3">{t('exerciseTodayHint')}</p>
            <div className="space-y-3">
              {todayRec.exercises.filter((ex: Exercise) => !favoriteNames.has(ex.name)).map((ex: Exercise, i: number) => {
                const isFav = ex.id === 0 ? favoriteNames.has(ex.name) : favoriteIds.has(ex.id);
                const realId = ex.id === 0 && isFav ? (favoriteNameToId.get(ex.name) ?? 0) : ex.id;
                return (
                  <ExerciseCard
                    key={ex.id || `ai-${i}`}
                    exercise={ex}
                    onComplete={() => completeMutation.mutate({ id: ex.id, exercise: ex.id === 0 ? ex : undefined })}
                    isPending={completeMutation.isPending}
                    isFavorite={isFav}
                    onToggleFavorite={() => toggleFavoriteMutation.mutate({ id: realId, isFav, exercise: !isFav && ex.id === 0 ? ex : undefined })}
                    defaultExpanded
                    tr={tr}
                  />
                );
              })}
            </div>
          </>
        ) : (
          <div className="bg-gray-50 rounded-2xl p-4 text-center text-gray-400 text-sm">
            {t('exerciseNoCheckin')}
          </div>
        )}
      </div>

      {/* 즐겨찾기 */}
      {favorites && favorites.length > 0 && (
        <div className="mb-5">
          <h2 className="font-semibold text-gray-700 mb-2">{t('exerciseFavorites')}</h2>
          <div className="space-y-3">
            {favorites.map((ex) => (
              <ExerciseCard
                key={ex.id}
                exercise={ex}
                onComplete={() => completeMutation.mutate({ id: ex.id })}
                isPending={completeMutation.isPending}
                isFavorite
                onToggleFavorite={() => toggleFavoriteMutation.mutate({ id: ex.id, isFav: true })}
                onDelete={() => deleteMutation.mutate(ex.id)}
                tr={tr}
              />
            ))}
          </div>
        </div>
      )}

      {/* 전체 운동 목록 */}
      <div>
        <h2 className="font-semibold text-gray-700 mb-3">{t('exerciseAllTitle')}</h2>
        <div className="flex gap-2 mb-4">
          {[
            { value: 'all', label: t('exerciseAll') },
            { value: 'stretch', label: t('exerciseStretch') },
            { value: 'strength', label: t('exerciseStrength') },
          ].map((opt) => (
            <button
              key={opt.value}
              onClick={() => setCategory(opt.value as Category)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
                category === opt.value
                  ? 'bg-blue-500 text-white'
                  : 'bg-white text-gray-600 border border-gray-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          {exercises?.map((ex) => (
            <ExerciseCard
              key={ex.id}
              exercise={ex}
              onComplete={() => completeMutation.mutate({ id: ex.id })}
              isPending={completeMutation.isPending}
              isFavorite={favoriteIds.has(ex.id)}
              onToggleFavorite={() => toggleFavoriteMutation.mutate({ id: ex.id, isFav: favoriteIds.has(ex.id) })}
              onDelete={() => deleteMutation.mutate(ex.id)}
              tr={tr}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
