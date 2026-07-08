'use client';

import { useState, useRef } from 'react';
import { useSession } from 'next-auth/react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { useT } from '@/hooks/useT';
import { useAutoTranslate } from '@/hooks/useAutoTranslate';
import PageHeader from '@/components/layout/PageHeader';

interface Exercise {
  id: number;
  name: string;
  description: string;
  category: string;
  durationMin: number;
  difficulty: string;
  videoUrl?: string;
  reason?: string;
  targetStage?: string;
  caregiverTip?: string;
  precaution?: string;
}

type Category = 'all' | 'strength' | 'stretch';

function ExerciseCard({
  exercise,
  isCompleted,
  onToggle,
  isPending,
  isFavorite,
  onToggleFavorite,
  onEdit,
  onDelete,
  defaultExpanded,
  tr,
  onPlayVideo,
}: {
  exercise: Exercise;
  isCompleted: boolean;
  onToggle: () => void;
  isPending: boolean;
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  defaultExpanded?: boolean;
  tr: (text: string | null | undefined) => string;
  onPlayVideo: (url: string) => void;
}) {
  const [expanded, setExpanded] = useState(defaultExpanded ?? false);
  const t = useT();

  const displayName = tr(exercise.name);
  const displayDesc = tr(exercise.description);

  return (
    <div className="bg-white rounded-2xl shadow-sm overflow-hidden border border-gray-100">
      <div className="w-full p-4 cursor-pointer" onClick={() => setExpanded(!expanded)}>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-lg">{exercise.category === 'stretch' ? '🤸' : '💪'}</span>
              <p className="font-semibold text-gray-800">{displayName}</p>
              {isCompleted && <span className="text-green-500 text-sm">✓</span>}
            </div>
            <div className="flex gap-2 ml-7 flex-wrap">
              <span
                className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                  exercise.category === 'stretch'
                    ? 'bg-emerald-50 text-emerald-600'
                    : 'bg-indigo-50 text-indigo-600'
                }`}
              >
                {tr(exercise.category === 'stretch' ? t('exerciseStretch') : t('exerciseStrength'))}
              </span>
              <span className="text-[10px] text-gray-400 font-medium bg-gray-50 px-2 py-0.5 rounded-full">
                {exercise.durationMin} {tr(t('exerciseDuration'))}
              </span>
              {exercise.targetStage && (
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                  exercise.targetStage === 'all'
                    ? 'bg-green-50 text-green-600'
                    : exercise.targetStage === 'recovery'
                    ? 'bg-yellow-50 text-yellow-600'
                    : 'bg-red-50 text-red-500'
                }`}>
                  {exercise.targetStage === 'all' ? '🟢 All Stages' : exercise.targetStage === 'recovery' ? '🟡 Recovery+' : '🔴 Late Recovery+'}
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 ml-2">
            {onToggleFavorite && (
              <button
                onClick={(e) => { e.stopPropagation(); onToggleFavorite(); }}
                className="p-1"
                aria-label="Favorite"
              >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="w-5 h-5" fill={isFavorite ? '#ef4444' : 'none'} stroke={isFavorite ? '#ef4444' : '#d1d5db'} strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
                </svg>
              </button>
            )}
            <span className="text-gray-300 transition-transform duration-200" style={{ transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)' }}>
              ▼
            </span>
          </div>
        </div>
      </div>

      {expanded && (
        <div className="px-4 pb-4 bg-gray-50/30">
          {exercise.videoUrl && (() => {
            const ytId = getYoutubeId(exercise.videoUrl);
            const thumbnailUrl = ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : null;
            return (
              <div 
                className="relative aspect-video bg-gray-900 rounded-xl mb-3 flex items-center justify-center overflow-hidden group cursor-pointer"
                onClick={() => onPlayVideo(exercise.videoUrl!)}
              >
                {thumbnailUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img 
                    src={thumbnailUrl} 
                    alt={exercise.name} 
                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-br from-slate-800 to-slate-900" />
                )}
                <div className="absolute inset-0 bg-black/30 group-hover:bg-black/20 transition-colors" />
                <div className="z-10 bg-white/20 backdrop-blur-md p-3 rounded-full group-hover:scale-110 transition-transform">
                  <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </div>
                <p className="absolute bottom-2 left-2 text-[10px] text-white font-medium bg-black/40 px-2 py-0.5 rounded-md backdrop-blur-sm">{t('exerciseWatchVideo')}</p>
              </div>
            );
          })()}
          {exercise.reason && (
            <div className="bg-blue-50 border border-blue-100 rounded-xl px-3 py-2 mb-3">
              <p className="text-xs text-blue-700">💡 {tr(exercise.reason)}</p>
            </div>
          )}
          <p className="text-sm text-gray-600 mb-3 leading-relaxed">{displayDesc}</p>
          {exercise.caregiverTip && (
            <div className="bg-purple-50 border border-purple-100 rounded-xl px-3 py-2 mb-2">
              <p className="text-[10px] font-semibold text-purple-500 mb-1">👥 Caregiver Tips</p>
              <p className="text-xs text-purple-700 leading-relaxed">{tr(exercise.caregiverTip)}</p>
            </div>
          )}
          {exercise.precaution && (
            <div className="bg-orange-50 border border-orange-100 rounded-xl px-3 py-2 mb-3">
              <p className="text-[10px] font-semibold text-orange-500 mb-1">⚠️ Precautions</p>
              <p className="text-xs text-orange-700 leading-relaxed">{tr(exercise.precaution)}</p>
            </div>
          )}
          <button
            onClick={(e) => { e.stopPropagation(); onToggle(); }}
            disabled={isPending}
            className={`w-full py-3 rounded-xl text-sm font-semibold transition-all active:scale-[0.98] ${
              isCompleted
                ? 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                : 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-md shadow-blue-200'
            }`}
          >
            {isCompleted ? (
              <span className="flex items-center justify-center gap-2">
                <span>✓ {t('exerciseCompleted')}</span>
                <span className="text-xs font-normal text-emerald-400">· tap to undo</span>
              </span>
            ) : t('exerciseComplete')}
          </button>
          {(onEdit || onDelete) && (
            <div className="flex gap-4 mt-3 justify-end px-1">
              {onEdit && (
                <button
                  onClick={(e) => { e.stopPropagation(); onEdit(); }}
                  className="text-xs text-blue-500 font-medium"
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
                  className="text-xs text-red-400 font-medium"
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
  durationMin: number;
  difficulty: 'easy' | 'medium' | 'hard';
  videoUrl?: string;
}

function ExerciseModal({ onClose, editTarget, tr }: { onClose: () => void; editTarget?: Exercise; tr: (text: string | null | undefined) => string }) {
  const queryClient = useQueryClient();
  const t = useT();
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const isYoutube = editTarget?.videoUrl ? getYoutubeId(editTarget.videoUrl) !== null : false;
  const [videoSource, setVideoSource] = useState<'upload' | 'youtube'>(isYoutube ? 'youtube' : 'upload');

  const [form, setForm] = useState<NewExerciseForm>({
    name: editTarget?.name ?? '',
    description: editTarget?.description ?? '',
    category: (editTarget?.category as 'strength' | 'stretch') ?? 'stretch',
    durationMin: editTarget?.durationMin ?? 5,
    difficulty: (editTarget?.difficulty as 'easy' | 'medium' | 'hard') ?? 'easy',
    videoUrl: editTarget?.videoUrl ?? '',
  });

  const mutation = useMutation({
    mutationFn: async (data: NewExerciseForm) => {
      let finalVideoUrl = videoSource === 'youtube' ? data.videoUrl : '';

      // Handle video upload
      if (videoSource === 'upload') {
        if (videoFile) {
          setUploading(true);
          try {
            const formData = new FormData();
            formData.append('file', videoFile);

            const uploadRes = await fetch('/api/exercises/upload', {
              method: 'POST',
              body: formData,
            });

            if (!uploadRes.ok) {
              const err = await uploadRes.json();
              throw new Error(err.error ?? 'Upload failed');
            }

            const { url } = await uploadRes.json();
            finalVideoUrl = url;
          } finally {
            setUploading(false);
          }
        } else {
          finalVideoUrl = editTarget?.videoUrl && !isYoutube ? editTarget.videoUrl : '';
        }
      }

      const payload = { ...data, videoUrl: finalVideoUrl || undefined };
      return editTarget
        ? axios.put(`/api/exercises/${editTarget.id}`, payload)
        : axios.post('/api/exercises', payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['exercises'] });
      onClose();
    },
  });

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center backdrop-blur-sm p-4">
      <div className="bg-white rounded-3xl w-full max-w-lg max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200">
        <div className="sticky top-0 bg-white/80 backdrop-blur-md flex items-center justify-between p-5 border-b border-gray-100 z-10">
          <h2 className="font-bold text-gray-900 text-lg">{editTarget ? t('exerciseEditTitle') : t('exerciseAddTitle')}</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-400">✕</button>
        </div>

        <div className="p-5 space-y-6">
          {/* Name */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">{t('exerciseNameLabel')} *</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder={t('exerciseNamePlaceholder')}
              className="w-full border border-gray-200 rounded-xl p-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all bg-gray-50"
              maxLength={50}
            />
          </div>

          {/* Category & Duration */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">{t('exerciseCategoryLabel')}</label>
              <div className="flex border border-gray-100 rounded-xl p-1 bg-gray-50">
                {(['stretch', 'strength'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, category: cat }))}
                    className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
                      form.category === cat 
                        ? 'bg-blue-600 text-white shadow-md' 
                        : 'text-gray-400 hover:text-gray-600'
                    }`}
                  >
                    {tr(cat === 'stretch' ? t('exerciseStretch') : t('exerciseStrength'))}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">{t('exerciseDurationLabel')} *</label>
              <div className="flex items-center border border-gray-200 rounded-xl p-2 bg-gray-50">
                <input
                  type="number"
                  value={form.durationMin}
                  onChange={(e) => setForm((p) => ({ ...p, durationMin: parseInt(e.target.value) || 0 }))}
                  className="w-full bg-transparent text-sm focus:outline-none text-right pr-1"
                  min={1}
                  max={60}
                />
                <span className="text-xs text-gray-400 font-bold shrink-0">{tr(t('exerciseDuration'))}</span>
              </div>
            </div>
          </div>

          {/* Difficulty */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">{t('exerciseDifficultyLabel')}</label>
            <div className="flex border border-gray-100 rounded-xl p-1 bg-gray-50">
              {(['easy', 'medium', 'hard'] as const).map((diff) => (
                <button
                  key={diff}
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, difficulty: diff }))}
                  className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
                    form.difficulty === diff 
                      ? diff === 'easy' ? 'bg-emerald-500 text-white shadow-md' 
                      : diff === 'medium' ? 'bg-amber-500 text-white shadow-md'
                      : 'bg-rose-500 text-white shadow-md'
                      : 'text-gray-400 hover:text-gray-600'
                  }`}
                >
                  {tr(diff === 'easy' ? t('exerciseDifficultyEasy') : diff === 'medium' ? t('exerciseDifficultyMedium') : t('exerciseDifficultyHard'))}
                </button>
              ))}
            </div>
          </div>

          {/* Demo video attachment */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2 text-indigo-600 font-bold">🎥 {t('exerciseVideoLabel')}</label>
            
            {/* Tab Header */}
            <div className="flex border border-gray-100 rounded-xl p-1 bg-gray-50 mb-3">
              <button
                type="button"
                onClick={() => setVideoSource('upload')}
                className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${
                  videoSource === 'upload' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                File Upload
              </button>
              <button
                type="button"
                onClick={() => setVideoSource('youtube')}
                className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${
                  videoSource === 'youtube' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                YouTube Link
              </button>
            </div>

            {videoSource === 'upload' ? (
              <div className="relative">
                <input
                  key="video-file-input"
                  type="file"
                  accept="video/*"
                  onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
                  className="hidden"
                  id="video-upload"
                />
                <label 
                  htmlFor="video-upload"
                  className="flex items-center justify-center p-6 border-2 border-dashed border-gray-200 rounded-2xl cursor-pointer hover:bg-indigo-50 hover:border-indigo-200 transition-all group"
                >
                  {videoFile ? (
                    <div className="text-center">
                      <p className="text-sm font-bold text-indigo-600 mb-1">✅ {videoFile.name}</p>
                      <p className="text-[10px] text-gray-400">{t('exerciseVideoSelected')}</p>
                    </div>
                  ) : (
                    <div className="text-center group-hover:scale-105 transition-transform">
                      <div className="w-8 h-8 bg-indigo-50 text-indigo-500 rounded-full flex items-center justify-center mx-auto mb-2">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" /></svg>
                      </div>
                      <p className="text-xs font-bold text-gray-600">{t('exerciseVideoClick')}</p>
                      <p className="text-[10px] text-gray-400 mt-1">{t('exerciseVideoHint')}</p>
                    </div>
                  )}
                </label>
              </div>
            ) : (
              <div>
                <input
                  key="youtube-url-input"
                  type="text"
                  value={form.videoUrl ?? ''}
                  onChange={(e) => setForm((p) => ({ ...p, videoUrl: e.target.value }))}
                  placeholder="e.g. https://www.youtube.com/watch?v=... or https://youtube.com/shorts/..."
                  className="w-full border border-gray-200 rounded-xl p-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all bg-gray-50"
                />
              </div>
            )}
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">{t('exerciseDescLabel')} *</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder={t('exerciseDescPlaceholder')}
              className="w-full border border-gray-200 rounded-xl p-3.5 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all bg-gray-50"
              rows={3}
              maxLength={300}
            />
          </div>

          <button
            onClick={() => mutation.mutate(form)}
            disabled={!form.name.trim() || !form.description.trim() || mutation.isPending || uploading}
            className="w-full py-4 bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-white rounded-2xl font-bold shadow-xl shadow-indigo-100 disabled:opacity-50 transition-all hover:translate-y-[-1px] active:scale-[0.98] mt-2 mb-4"
          >
            {mutation.isPending || uploading ? (
              <div className="flex items-center justify-center gap-2">
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                {uploading ? t('exerciseVideoUploading') : t('saving')}
              </div>
            ) : editTarget ? t('exerciseEditSubmit') : t('exerciseAddSubmit')}
          </button>

        </div>
      </div>
    </div>
  );
}

function getYoutubeId(url: string): string | null {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=|shorts\/)([^#\&\?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? match[2] : null;
}

function isYoutubeShorts(url: string): boolean {
  if (!url) return false;
  return url.includes('youtube.com/shorts/') || url.includes('/shorts/');
}

function ExerciseVideoModal({ url, onClose }: { url: string; onClose: () => void }) {
  const t = useT();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [showSpeed, setShowSpeed] = useState(false);

  const youtubeId = getYoutubeId(url);
  const isShorts = isYoutubeShorts(url);

  const fmt = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  const togglePlay = () => {
    if (youtubeId) return;
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) { v.play(); setPlaying(true); }
    else { v.pause(); setPlaying(false); }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (youtubeId) return;
    const v = videoRef.current;
    if (!v) return;
    const t = Number(e.target.value);
    v.currentTime = t;
    setCurrentTime(t);
  };

  const handleSpeed = (s: number) => {
    if (youtubeId) return;
    if (videoRef.current) videoRef.current.playbackRate = s;
    setSpeed(s);
    setShowSpeed(false);
  };

  const handleFullscreen = () => {
    if (youtubeId) return;
    const v = videoRef.current;
    if (!v) return;
    if (document.fullscreenElement) document.exitFullscreen();
    else v.requestFullscreen?.();
  };

  return (
    <div className="fixed inset-0 bg-black/90 z-[60] flex flex-col items-center justify-center p-4 backdrop-blur-md animate-in fade-in duration-300">
      <button
        onClick={onClose}
        className="absolute top-6 right-6 text-white/50 hover:text-white p-2 transition-colors z-10"
      >
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
      </button>

      <div className={`w-full bg-black rounded-3xl overflow-hidden shadow-2xl ring-1 ring-white/10 ${
        isShorts ? 'max-w-sm aspect-[9/16]' : 'max-w-4xl aspect-video'
      }`}>
        {/* Video or YouTube */}
        <div className="relative w-full h-full cursor-pointer" onClick={togglePlay}>
          {youtubeId ? (
            <iframe
              src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1&rel=0`}
              className="w-full h-full object-contain border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          ) : (
            <>
              <video
                ref={videoRef}
                src={url}
                className="w-full h-full object-contain"
                autoPlay
                playsInline
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onLoadedMetadata={() => setDuration(videoRef.current?.duration ?? 0)}
                onTimeUpdate={() => {
                  const v = videoRef.current;
                  if (!v) return;
                  setCurrentTime(v.currentTime);
                }}
                onEnded={() => setPlaying(false)}
              />
              {/* Play overlay */}
              {!playing && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                  <div className="bg-white/20 backdrop-blur-md p-5 rounded-full">
                    <svg className="w-10 h-10 text-white" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                  </div>
                </div>
              )}
            </>
          )}
          {/* Badge */}
          <div className="absolute top-4 left-4 pointer-events-none">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-white/10 backdrop-blur-md rounded-full border border-white/10">
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
              <span className="text-[10px] text-white font-medium uppercase tracking-wider">
                {youtubeId ? (isShorts ? 'YouTube Shorts' : 'YouTube Video') : 'Demo Video'}
              </span>
            </div>
          </div>
        </div>

        {/* Control bar */}
        {!youtubeId && (
          <div className="px-4 pb-4 pt-2 bg-black">
            {/* Progress */}
            <input
              type="range"
              min={0}
              max={duration || 100}
              value={currentTime}
              step={0.1}
              onChange={handleSeek}
              className="w-full h-1 accent-blue-500 mb-2 cursor-pointer"
            />
            <div className="flex items-center justify-between gap-3">
              {/* Play/Pause */}
              <button onClick={togglePlay} className="text-white hover:text-blue-400 transition-colors">
                {playing ? (
                  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>
                ) : (
                  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
                )}
              </button>

              {/* Time */}
              <span className="text-white/60 text-xs font-mono tabular-nums">
                {fmt(currentTime)} / {fmt(duration)}
              </span>

              <div className="flex-1" />

              {/* Speed */}
              <div className="relative">
                <button
                  onClick={() => setShowSpeed(!showSpeed)}
                  className="text-white/60 hover:text-white text-xs font-medium px-2 py-1 rounded border border-white/20 hover:border-white/40 transition-colors"
                >
                  {speed}x
                </button>
                {showSpeed && (
                  <div className="absolute bottom-full right-0 mb-2 bg-gray-900 rounded-xl overflow-hidden shadow-xl border border-white/10">
                    {[0.5, 0.75, 1, 1.25, 1.5, 2].map((s) => (
                      <button
                        key={s}
                        onClick={() => handleSpeed(s)}
                        className={`block w-full px-4 py-2 text-sm text-left hover:bg-white/10 transition-colors ${speed === s ? 'text-blue-400 font-semibold' : 'text-white/80'}`}
                      >
                        {s}x {speed === s ? '✓' : ''}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Fullscreen */}
              <button onClick={handleFullscreen} className="text-white/60 hover:text-white transition-colors">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5v-4m0 4h-4m4 0l-5-5"/>
                </svg>
              </button>
            </div>
          </div>
        )}
      </div>

      <p className="mt-6 text-white/40 text-sm font-medium">{t('exerciseVideoInstruction')}</p>
    </div>
  );
}

const DIFFICULTY_ORDER: Record<string, number> = { easy: 0, medium: 1, hard: 2 };

export default function ExercisePage() {
  const queryClient = useQueryClient();
  const { data: session } = useSession();
  
  const adminEmails = (process.env.NEXT_PUBLIC_ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase());
  const isAdmin = session?.user?.email
    ? adminEmails.includes(session.user.email.toLowerCase())
    : false;

  const [category, setCategory] = useState<Category>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingExercise, setEditingExercise] = useState<Exercise | null>(null);
  const [playingVideoUrl, setPlayingVideoUrl] = useState<string | null>(null);
  const t = useT();

  const { data: todayRec, isFetching: todayLoading, refetch: refetchToday } = useQuery({
    queryKey: ['exercises', 'today'],
    queryFn: ({ signal }) => axios.get('/api/exercises/today', { signal }).then((r) => r.data),
    retry: 0,
    enabled: false,  // Only run manually on button click
    staleTime: Infinity, // No auto-refresh once fetched
  });

  const { data: exercises } = useQuery<Exercise[]>({
    queryKey: ['exercises', 'list', category],
    queryFn: () =>
      axios
        .get(`/api/exercises${category !== 'all' ? `?category=${category}` : ''}`)
        .then((r) => r.data),
  });

  const sortedExercises = exercises?.slice().sort((a, b) => {
    const diffA = DIFFICULTY_ORDER[a.difficulty] ?? 0;
    const diffB = DIFFICULTY_ORDER[b.difficulty] ?? 0;
    if (diffA !== diffB) return diffA - diffB;
    return a.name.localeCompare(b.name);
  });

  const { data: todayLogs } = useQuery<any[]>({
    queryKey: ['exercises', 'logs', 'today'],
    queryFn: () => axios.get('/api/exercises/logs?days=1').then((r) => r.data),
  });

  const completedTodayIds = new Set(todayLogs?.map((l) => l.exerciseId) ?? []);
  const completedTodayNames = new Set(todayLogs?.map((l) => l.exercise?.name) ?? []);


  const { data: favorites } = useQuery<Exercise[]>({
    queryKey: ['exercises', 'favorites'],
    queryFn: () => axios.get('/api/exercises/favorites').then((r) => r.data),
  });

  const favoriteIds = new Set(favorites?.map((f) => f.id) ?? []);
  const favoriteNames = new Set(favorites?.map((f) => f.name) ?? []);
  const favoriteNameToId = new Map(favorites?.map((f) => [f.name, f.id]) ?? []);

  // Translate all exercise texts at once (individual per-card requests cause concurrent call failures)
  const allExerciseTexts = [
    t('exerciseStretch'),
    t('exerciseStrength'),
    t('exerciseDuration'),
    ...[
      ...(todayRec?.exercises ?? []),
      ...(exercises ?? []),
      ...(favorites ?? []),
    ].flatMap((ex: Exercise) => [ex.name, ex.description]),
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
      console.error('Favorite toggle error:', err);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['exercises', 'favorites'] }),
  });

  const completeMutation = useMutation({
    mutationFn: ({ id, exercise }: { id: number; exercise?: Exercise }) =>
      axios.post(`/api/exercises/${id}/complete`, id === 0 ? { exercise } : {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['exercises', 'logs'] });
      queryClient.invalidateQueries({ queryKey: ['exercises', 'logs', 'today'] });
    },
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
      {isAdmin && (
        <div className="flex justify-end items-center mb-3">
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-blue-50 text-blue-600 rounded-xl text-sm font-semibold shadow-sm hover:bg-blue-100 transition-colors"
          >
            {t('exerciseAddBtn')}
          </button>
        </div>
      )}

      {showAddModal && (
        <ExerciseModal onClose={() => setShowAddModal(false)} tr={tr} />
      )}

      {editingExercise && (
        <ExerciseModal onClose={() => setEditingExercise(null)} editTarget={editingExercise} tr={tr} />
      )}

      {/* Today's recommendations */}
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
              {todayRec.exercises.map((ex: Exercise, i: number) => {
                const isFav = ex.id === 0 ? favoriteNames.has(ex.name) : favoriteIds.has(ex.id);
                const realId = ex.id === 0 && isFav ? (favoriteNameToId.get(ex.name) ?? 0) : ex.id;
                const isDone = ex.id === 0 ? completedTodayNames.has(ex.name) : completedTodayIds.has(ex.id);
                return (
                  <ExerciseCard
                    key={ex.id || `ai-${i}`}
                    exercise={ex}
                    isCompleted={isDone}
                    onToggle={() => completeMutation.mutate({ id: ex.id, exercise: ex.id === 0 ? ex : undefined })}
                    isPending={completeMutation.isPending}
                    isFavorite={isFav}
                    onToggleFavorite={() => toggleFavoriteMutation.mutate({ id: realId, isFav, exercise: !isFav && ex.id === 0 ? ex : undefined })}
                    defaultExpanded
                    tr={tr}
                    onPlayVideo={setPlayingVideoUrl}
                  />
                );
              })}
            </div>
            <p className="text-xs text-gray-400 mt-3 text-center italic">
              * Reduce intensity if fatigue increases suddenly
            </p>
          </>
        ) : (
          <div className="bg-gray-50 rounded-2xl p-4 text-center text-gray-400 text-sm">
            {t('exerciseNoCheckin')}
          </div>
        )}
      </div>

      {/* Favorites */}
      {favorites && favorites.length > 0 && (
        <div className="mb-5">
          <h2 className="font-semibold text-gray-700 mb-2">{t('exerciseFavorites')}</h2>
          <div className="space-y-3">
            {favorites.map((ex) => (
            <ExerciseCard
                key={ex.id}
                exercise={ex}
                isCompleted={completedTodayIds.has(ex.id)}
                onToggle={() => completeMutation.mutate({ id: ex.id })}
                isPending={completeMutation.isPending}
                isFavorite
                onToggleFavorite={() => toggleFavoriteMutation.mutate({ id: ex.id, isFav: true })}
                tr={tr}
                onPlayVideo={setPlayingVideoUrl}
              />
            ))}
          </div>
        </div>
      )}

      {/* All exercises */}
      <div id="all-exercises">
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

        <div className="overflow-y-auto space-y-3" style={{ maxHeight: '340px' }}>
          {sortedExercises?.map((ex) => (
            <ExerciseCard
              key={ex.id}
              exercise={ex}
              isCompleted={completedTodayIds.has(ex.id)}
              onToggle={() => completeMutation.mutate({ id: ex.id })}
              isPending={completeMutation.isPending}
              isFavorite={favoriteIds.has(ex.id)}
              onToggleFavorite={() => toggleFavoriteMutation.mutate({ id: ex.id, isFav: favoriteIds.has(ex.id) })}
              onEdit={isAdmin ? () => setEditingExercise(ex) : undefined}
              onDelete={isAdmin ? () => deleteMutation.mutate(ex.id) : undefined}
              tr={tr}
              onPlayVideo={setPlayingVideoUrl}
            />
          ))}
        </div>
      </div>
      {playingVideoUrl && (
        <ExerciseVideoModal 
          url={playingVideoUrl} 
          onClose={() => setPlayingVideoUrl(null)} 
        />
      )}
    </div>
  );
}
