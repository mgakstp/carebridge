'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { format, subDays } from 'date-fns';
import PageHeader from '@/components/layout/PageHeader';
import { DatePicker } from '@/components/common/DatePicker';

type Tab = 'checkin' | 'schedule' | 'med' | 'meal' | 'exercise';
type DateFilter = '7d' | '30d' | 'custom';

// ─── Types ───────────────────────────────────────────────────────────────────

interface Schedule {
  id: number;
  schedDate: string;
  title: string;
  category: string;
  note: string | null;
  isDone: boolean;
}

interface MedLog {
  id: number;
  logDate: string;
  medName: string;
  dosage: string | null;
  taken: boolean;
  sideEffect: string | null;
}

interface MealLog {
  id: number;
  mealDate: string;
  mealType: string;
  appetite: number;
  menu: string | null;
  aiComment: string | null;
  note: string | null;
}

const CATEGORY_LABEL: Record<string, string> = {
  hospital: 'Hospital',
  test: 'Test',
  medication: 'Medication',
  other: 'Other',
};

const CATEGORY_COLOR: Record<string, string> = {
  hospital: 'bg-blue-100 text-blue-700',
  test: 'bg-purple-100 text-purple-700',
  medication: 'bg-green-100 text-green-700',
  other: 'bg-gray-100 text-gray-600',
};

const MEAL_LABEL: Record<string, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
  snack: 'Snack',
};

const APPETITE_LABEL = ['', 'Barely ate', 'A little', 'Average', 'Ate well', 'Ate very well'];

// ─── Tab: Check-in History ────────────────────────────────────────────────────

const CONDITION_EMOJI = ['', '😞', '😔', '😐', '🙂', '😊'];
const MEAL_STATUS_LABEL: Record<string, string> = { good: 'Good', fair: 'Fair', poor: 'Poor' };

function CheckinHistoryTab({ from, to }: { from: string; to: string }) {
  const { data, isLoading } = useQuery<{ checkins: { id: number; checkinDate: string; condition: number; painLevel: number; sleepHours: number | null; mealStatus: string | null; symptomText: string | null; memo: string | null }[]; total: number }>({
    queryKey: ['checkin-history', from, to],
    queryFn: () => axios.get(`/api/checkins?from=${from}&to=${to}&limit=100`).then((r) => r.data),
  });

  const checkins = data?.checkins ?? [];

  if (isLoading) return <div className="text-center py-12 text-gray-400 text-sm">Loading...</div>;

  if (checkins.length === 0) {
    return (
      <div className="text-center py-12 text-gray-400">
        <p className="text-3xl mb-2">✏️</p>
        <p className="text-sm">No check-in records yet</p>
      </div>
    );
  }

  return (
    <div className="overflow-y-auto space-y-3" style={{ height: 'calc(100dvh - 340px)' }}>
      {checkins.map((c) => (
        <div key={c.id} className="bg-white rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700">
              {format(new Date(c.checkinDate), 'MMM d (EEE)')}
            </span>
            <span className="text-xl">{CONDITION_EMOJI[c.condition]}</span>
          </div>
          <div className="flex gap-3 text-xs text-gray-500 mb-2">
            <span>Condition <b className="text-gray-800">{c.condition}/5</b></span>
            <span>Pain <b className="text-gray-800">{c.painLevel}/10</b></span>
            {c.sleepHours != null && <span>Sleep <b className="text-gray-800">{c.sleepHours}h</b></span>}
            {c.mealStatus && <span>Meal <b className="text-gray-800">{MEAL_STATUS_LABEL[c.mealStatus] ?? c.mealStatus}</b></span>}
          </div>
          {c.symptomText && (
            <div className="mb-2">
              <p className="text-xs text-gray-600 bg-red-50/50 rounded-xl px-3 py-2 border border-red-100">
                <span className="font-semibold text-red-700 mr-1">Symptoms:</span>
                {c.symptomText}
              </p>
            </div>
          )}
          {c.memo && <p className="text-xs text-gray-500 bg-gray-50 rounded-xl px-3 py-2">{c.memo}</p>}
        </div>
      ))}
    </div>
  );
}

// ─── Tab: Schedule ────────────────────────────────────────────────────────────

function ScheduleTab({ from, to }: { from: string; to: string }) {
  const qc = useQueryClient();
  const today = format(new Date(), 'yyyy-MM-dd');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ schedDate: today, title: '', category: 'hospital', note: '' });

  const { data: schedules = [] } = useQuery<Schedule[]>({
    queryKey: ['schedules', from, to],
    queryFn: () => axios.get(`/api/records/schedules?from=${from}&to=${to}`).then((r) => r.data),
  });

  const addMutation = useMutation({
    mutationFn: (data: typeof form) => axios.post('/api/records/schedules', data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['schedules'] });
      setShowForm(false);
      setForm({ schedDate: today, title: '', category: 'hospital', note: '' });
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, isDone }: { id: number; isDone: boolean }) =>
      axios.patch(`/api/records/schedules/${id}`, { isDone }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['schedules', from, to] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => axios.delete(`/api/records/schedules/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['schedules', from, to] }),
  });

  const upcoming = schedules.filter((s) => !s.isDone);
  const done = schedules.filter((s) => s.isDone);

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-gray-500">Manage hospital visits, tests, and medications</p>
        <button
          onClick={() => setShowForm(!showForm)}
          className="text-sm bg-blue-500 text-white px-3 py-1.5 rounded-lg"
        >
          + Add
        </button>
      </div>

      {showForm && (
        <div className="bg-blue-50 rounded-2xl p-4 mb-4 space-y-3">
          <div>
            <DatePicker
              label="Date"
              value={form.schedDate}
              onChange={(date) => setForm((p) => ({ ...p, schedDate: date }))}
            />
          </div>
          <div>
            <label className="text-xs text-gray-500 mb-1 block">Title</label>
            <input
              type="text"
              placeholder="e.g. Chemo session 3"
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              className="w-full border border-gray-200 rounded-xl p-2.5 text-sm bg-white"
            />
          </div>
          <div>
            <label className="text-xs text-gray-500 mb-1 block">Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
              className="w-full border border-gray-200 rounded-xl p-2.5 text-sm bg-white"
            >
              <option value="hospital">Hospital Visit</option>
              <option value="test">Test</option>
              <option value="medication">Medication</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-500 mb-1 block">Note (optional)</label>
            <input
              type="text"
              placeholder="e.g. Includes blood test"
              value={form.note}
              onChange={(e) => setForm((p) => ({ ...p, note: e.target.value }))}
              className="w-full border border-gray-200 rounded-xl p-2.5 text-sm bg-white"
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setShowForm(false)}
              className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm text-gray-500 bg-white"
            >
              Cancel
            </button>
            <button
              onClick={() => addMutation.mutate(form)}
              disabled={!form.title || addMutation.isPending}
              className="flex-1 py-2.5 bg-blue-500 text-white rounded-xl text-sm disabled:opacity-50"
            >
              Save
            </button>
          </div>
        </div>
      )}

      {upcoming.length === 0 && done.length === 0 && (
        <div className="text-center py-12 text-gray-400">
          <p className="text-3xl mb-2">📅</p>
          <p className="text-sm">No schedules yet</p>
        </div>
      )}

      {upcoming.length > 0 && (
        <div className="overflow-y-auto space-y-2 mb-4" style={{ height: 'calc(100dvh - 400px)' }}>
          {upcoming.map((s) => (
            <div key={s.id} className="bg-white rounded-2xl p-4 shadow-sm">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${CATEGORY_COLOR[s.category]}`}>
                      {CATEGORY_LABEL[s.category]}
                    </span>
                    <span className="text-xs text-gray-400">
                      {format(new Date(s.schedDate), 'MMM d (EEE)')}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-gray-800">{s.title}</p>
                  {s.note && <p className="text-xs text-gray-400 mt-0.5">{s.note}</p>}
                </div>
                <div className="flex items-center gap-2 ml-2">
                  <button
                    onClick={() => toggleMutation.mutate({ id: s.id, isDone: true })}
                    className="text-xs text-green-600 bg-green-50 px-2 py-1 rounded-lg"
                  >
                    Done
                  </button>
                  <button
                    onClick={() => deleteMutation.mutate(s.id)}
                    className="text-xs text-gray-400"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {done.length > 0 && (
        <div>
          <p className="text-xs text-gray-400 mb-2">Completed</p>
          <div className="overflow-y-auto space-y-2" style={{ height: 'calc(100dvh - 400px)' }}>
            {done.map((s) => (
              <div key={s.id} className="bg-gray-50 rounded-2xl p-4 opacity-60">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500 line-through">{s.title}</p>
                    <p className="text-xs text-gray-400">
                      {format(new Date(s.schedDate), 'MMM d')}
                    </p>
                  </div>
                  <button
                    onClick={() => deleteMutation.mutate(s.id)}
                    className="text-xs text-gray-400"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Tab: Medication ──────────────────────────────────────────────────────────

function MedTab({ from, to }: { from: string; to: string }) {
  const qc = useQueryClient();
  const today = format(new Date(), 'yyyy-MM-dd');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ medName: '', dosage: '', sideEffect: '' });

  const { data: logs = [] } = useQuery<MedLog[]>({
    queryKey: ['medlogs', from, to],
    queryFn: () => axios.get(`/api/records/medlogs?from=${from}&to=${to}`).then((r) => r.data),
  });

  const addMutation = useMutation({
    mutationFn: (data: { medName: string; dosage: string; sideEffect: string }) =>
      axios.post('/api/records/medlogs', { ...data, logDate: today, taken: true }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['medlogs', from, to] });
      setShowForm(false);
      setForm({ medName: '', dosage: '', sideEffect: '' });
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, taken }: { id: number; taken: boolean }) =>
      axios.patch(`/api/records/medlogs/${id}`, { taken }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['medlogs', from, to] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => axios.delete(`/api/records/medlogs/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['medlogs', from, to] }),
  });

  // Group logs by date
  const grouped: Record<string, MedLog[]> = {};
  for (const log of logs) {
    if (!grouped[log.logDate]) grouped[log.logDate] = [];
    grouped[log.logDate].push(log);
  }
  const sortedDates = Array.from(new Set([today, ...Object.keys(grouped)])).sort((a, b) => b.localeCompare(a));

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-gray-500">
          {from === to ? format(new Date(from), 'MMM d') : `${format(new Date(from), 'MMM d')} – ${format(new Date(to), 'MMM d')}`} — Medication Log
        </p>
        <button
          onClick={() => setShowForm(!showForm)}
          className="text-sm bg-green-500 text-white px-3 py-1.5 rounded-lg"
        >
          + Add
        </button>
      </div>

      {showForm && (
        <div className="bg-green-50 rounded-2xl p-4 mb-4 space-y-3">
          <div>
            <label className="text-xs text-gray-500 mb-1 block">Medication Name</label>
            <input
              type="text"
              placeholder="e.g. Tylenol"
              value={form.medName}
              onChange={(e) => setForm((p) => ({ ...p, medName: e.target.value }))}
              className="w-full border border-gray-200 rounded-xl p-2.5 text-sm bg-white"
            />
          </div>
          <div>
            <label className="text-xs text-gray-500 mb-1 block">Dosage (optional)</label>
            <input
              type="text"
              placeholder="e.g. 500mg 1 tablet"
              value={form.dosage}
              onChange={(e) => setForm((p) => ({ ...p, dosage: e.target.value }))}
              className="w-full border border-gray-200 rounded-xl p-2.5 text-sm bg-white"
            />
          </div>
          <div>
            <label className="text-xs text-gray-500 mb-1 block">Side Effects (optional)</label>
            <input
              type="text"
              placeholder="e.g. Nausea"
              value={form.sideEffect}
              onChange={(e) => setForm((p) => ({ ...p, sideEffect: e.target.value }))}
              className="w-full border border-gray-200 rounded-xl p-2.5 text-sm bg-white"
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setShowForm(false)}
              className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm text-gray-500 bg-white"
            >
              Cancel
            </button>
            <button
              onClick={() => addMutation.mutate(form)}
              disabled={!form.medName || addMutation.isPending}
              className="flex-1 py-2.5 bg-green-500 text-white rounded-xl text-sm disabled:opacity-50"
            >
              Save
            </button>
          </div>
        </div>
      )}

      <div className="overflow-y-auto space-y-4" style={{ height: 'calc(100dvh - 400px)' }}>
        {sortedDates.map((date) => {
          const isToday = date === today;
          const dayLogs = grouped[date] ?? [];
          if (!isToday && dayLogs.length === 0) return null;
          return (
            <div key={date}>
              <p className="text-xs font-semibold text-gray-500 mb-2">
                {isToday ? `Today · ${format(new Date(date), 'MMM d')}` : format(new Date(date), 'MMM d (EEE)')}
              </p>
              {dayLogs.length === 0 ? (
                <p className="text-xs text-gray-400 text-center py-2">No records</p>
              ) : (
                <div className="space-y-2">
                  {dayLogs.map((log) => (
                    <div key={log.id} className="bg-white rounded-2xl p-4 shadow-sm">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          {isToday ? (
                            <button
                              onClick={() => toggleMutation.mutate({ id: log.id, taken: !log.taken })}
                              className={`w-7 h-7 rounded-full flex items-center justify-center text-sm border-2 transition-colors ${
                                log.taken ? 'bg-green-500 border-green-500 text-white' : 'border-gray-300 text-gray-300'
                              }`}
                            >
                              {log.taken ? '✓' : ''}
                            </button>
                          ) : (
                            <span className={`text-base font-bold ${log.taken ? 'text-green-500' : 'text-red-400'}`}>
                              {log.taken ? '✓' : '✗'}
                            </span>
                          )}
                          <div>
                            <p className={`text-sm font-medium ${log.taken ? 'text-gray-800' : 'text-gray-400'}`}>
                              {log.medName}
                            </p>
                            {log.dosage && <p className="text-xs text-gray-400">{log.dosage}</p>}
                            {log.sideEffect && (
                              <p className="text-xs text-orange-500 mt-0.5">Side effect: {log.sideEffect}</p>
                            )}
                          </div>
                        </div>
                        {isToday && (
                          <button
                            onClick={() => deleteMutation.mutate(log.id)}
                            className="text-xs text-gray-400"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Tab: Meal ────────────────────────────────────────────────────────────────

const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snack'];

function MealTab({ from, to }: { from: string; to: string }) {
  const qc = useQueryClient();
  const today = format(new Date(), 'yyyy-MM-dd');
  const [adding, setAdding] = useState<string | null>(null);
  const [editing, setEditing] = useState<number | null>(null);
  const [note, setNote] = useState('');
  const [menu, setMenu] = useState('');
  const [appetite, setAppetite] = useState(3);
  const [analyzingId, setAnalyzingId] = useState<number | null>(null);
  const [collapsedComments, setCollapsedComments] = useState<Set<number>>(new Set());
  const [dailySummary, setDailySummary] = useState<string | null>(null);
  const [dailySummaryOpen, setDailySummaryOpen] = useState(true);
  const [showTipsModal, setShowTipsModal] = useState(false);

  const { data: logs = [] } = useQuery<MealLog[]>({
    queryKey: ['meallogs', today],
    queryFn: () => axios.get(`/api/records/meallogs?date=${today}`).then((r) => r.data),
  });

  const yesterday = format(subDays(new Date(), 1), 'yyyy-MM-dd');
  const hasHistory = from < today;
  const { data: historyLogs = [] } = useQuery<MealLog[]>({
    queryKey: ['meallogs-history', from, yesterday],
    queryFn: () => axios.get(`/api/records/meallogs?from=${from}&to=${yesterday}`).then((r) => r.data),
    enabled: hasHistory,
  });

  const addMutation = useMutation({
    mutationFn: (data: { mealType: string; appetite: number; menu: string; note: string }) =>
      axios.post('/api/records/meallogs', { ...data, mealDate: today }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['meallogs', today] });
      setAdding(null);
      setNote('');
      setMenu('');
      setAppetite(3);
    },
  });

  const editMutation = useMutation({
    mutationFn: ({ id, ...data }: { id: number; appetite: number; menu: string; note: string }) =>
      axios.put(`/api/records/meallogs/${id}`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['meallogs', today] });
      setEditing(null);
      setNote('');
      setMenu('');
      setAppetite(3);
    },
  });

  const analyzeMutation = useMutation({
    mutationFn: (data: { mealLogId: number; mealType: string; menu: string }) =>
      axios.post('/api/records/meallogs/analyze', data).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['meallogs', today] });
      setAnalyzingId(null);
    },
  });

  const dailyAnalyzeMutation = useMutation({
    mutationFn: () =>
      axios.post('/api/records/meallogs/analyze-daily', { date: today }).then((r) => r.data),
    onSuccess: (data) => {
      setDailySummary(data.aiComment);
      setDailySummaryOpen(true);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => axios.delete(`/api/records/meallogs/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['meallogs', today] }),
  });

  const toggleComment = (id: number) => {
    setCollapsedComments((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const startEdit = (log: MealLog) => {
    setEditing(log.id);
    setMenu(log.menu ?? '');
    setNote(log.note ?? '');
    setAppetite(log.appetite);
  };

  const logsWithMenu = logs.filter((l) => l.menu);

  return (
    <div>
      <p className="text-sm text-gray-500 mb-4">
        Today {format(new Date(), 'MMM d')} — Meal Log
      </p>

      <p className="text-xs text-gray-500 font-semibold mb-2">Today · {format(new Date(), 'MMM d')}</p>
      <div className="overflow-y-auto space-y-2" style={{ height: 'calc(100dvh - 400px)' }}>
        {MEAL_TYPES.map((type) => {
          const log = logs.find((l) => l.mealType === type);
          const isAdding = adding === type;
          const isEditing = editing === log?.id;
          const isCommentCollapsed = log ? collapsedComments.has(log.id) : false;

          return (
            <div key={type} className="bg-white rounded-2xl p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-xl">
                    {type === 'breakfast' ? '🌅' : type === 'lunch' ? '☀️' : type === 'dinner' ? '🌙' : '🍎'}
                  </span>
                  <div>
                    <p className="text-sm font-medium text-gray-800">{MEAL_LABEL[type]}</p>
                    {log && !isEditing && (
                      <>
                        <div className="flex items-center gap-1 mt-0.5">
                          <span className="text-xs text-gray-500">{APPETITE_LABEL[log.appetite]}</span>
                          <span className="flex">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <span key={`appetite-star-${i}`} className={`text-xs ${i < log.appetite ? 'text-yellow-400' : 'text-gray-200'}`}>★</span>
                            ))}
                          </span>
                        </div>
                        {log.menu && <p className="text-xs text-gray-600 mt-0.5">{log.menu}</p>}
                        {log.note && <p className="text-xs text-gray-400">{log.note}</p>}
                      </>
                    )}
                  </div>
                </div>
                {log && !isEditing ? (
                  <div className="flex items-center gap-2">
                    {log.menu && (
                      <button
                        onClick={() => {
                          setAnalyzingId(log.id);
                          analyzeMutation.mutate({ mealLogId: log.id, mealType: type, menu: log.menu! });
                        }}
                        disabled={analyzeMutation.isPending && analyzingId === log.id}
                        className="text-xs text-indigo-500 bg-indigo-50 px-2 py-1 rounded-lg"
                      >
                        {analyzeMutation.isPending && analyzingId === log.id ? 'Analyzing...' : log.aiComment ? 'Re-analyze' : 'AI Analysis'}
                      </button>
                    )}
                    <button
                      onClick={() => startEdit(log)}
                      className="text-xs text-blue-500"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => deleteMutation.mutate(log.id)}
                      className="text-xs text-gray-400"
                    >
                      Delete
                    </button>
                  </div>
                ) : !log ? (
                  <button
                    onClick={() => setAdding(isAdding ? null : type)}
                    className="text-xs text-blue-500 bg-blue-50 px-2 py-1 rounded-lg"
                  >
                    Log
                  </button>
                ) : null}
              </div>

              {log?.aiComment && !isEditing && (
                <div className="mt-3">
                  <button
                    onClick={() => toggleComment(log.id)}
                    className="flex items-center gap-1 text-xs text-indigo-500 mb-1"
                  >
                    <span style={{ transform: isCommentCollapsed ? 'rotate(-90deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}>▼</span>
                    AI Meal Analysis
                  </button>
                  {!isCommentCollapsed && (
                    <div className="p-3 bg-indigo-50 border border-indigo-100 rounded-xl">
                      <p className="text-xs text-indigo-600 leading-relaxed">{log.aiComment}</p>
                    </div>
                  )}
                </div>
              )}

              {/* Edit form */}
              {isEditing && log && (
                <div className="mt-3 pt-3 border-t border-gray-100 space-y-2">
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Appetite</p>
                    <div className="flex gap-2">
                      {[1, 2, 3, 4, 5].map((v) => (
                        <button
                          key={`edit-appetite-${v}`}
                          onClick={() => setAppetite(v)}
                          className={`flex-1 py-2 rounded-xl text-xs transition-colors ${
                            appetite === v ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                    <p className="text-xs text-center text-gray-400 mt-1">{APPETITE_LABEL[appetite]}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Menu</p>
                    <input
                      type="text"
                      placeholder="e.g. Rice, grilled fish, soup"
                      value={menu}
                      onChange={(e) => setMenu(e.target.value)}
                      className="w-full border border-gray-200 rounded-xl p-2 text-sm"
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="Note (optional)"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="w-full border border-gray-200 rounded-xl p-2 text-sm"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => setEditing(null)}
                      className="flex-1 py-2 border border-gray-200 rounded-xl text-sm text-gray-500"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => editMutation.mutate({ id: log.id, appetite, menu, note })}
                      disabled={editMutation.isPending}
                      className="flex-1 py-2 bg-blue-500 text-white rounded-xl text-sm"
                    >
                      {editMutation.isPending ? 'Saving...' : 'Save'}
                    </button>
                  </div>
                </div>
              )}

              {/* Add form */}
              {isAdding && (
                <div className="mt-3 pt-3 border-t border-gray-100 space-y-2">
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Appetite</p>
                    <div className="flex gap-2">
                      {[1, 2, 3, 4, 5].map((v) => (
                        <button
                          key={`appetite-option-${v}`}
                          onClick={() => setAppetite(v)}
                          className={`flex-1 py-2 rounded-xl text-xs transition-colors ${
                            appetite === v ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                    <p className="text-xs text-center text-gray-400 mt-1">{APPETITE_LABEL[appetite]}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Menu</p>
                    <input
                      type="text"
                      placeholder="e.g. Rice, grilled fish, soup"
                      value={menu}
                      onChange={(e) => setMenu(e.target.value)}
                      className="w-full border border-gray-200 rounded-xl p-2 text-sm"
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="Note (optional)"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="w-full border border-gray-200 rounded-xl p-2 text-sm"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => setAdding(null)}
                      className="flex-1 py-2 border border-gray-200 rounded-xl text-sm text-gray-500"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => addMutation.mutate({ mealType: type, appetite, menu, note })}
                      disabled={addMutation.isPending}
                      className="flex-1 py-2 bg-blue-500 text-white rounded-xl text-sm"
                    >
                      Save
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {/* Past meals history */}
        {hasHistory && historyLogs.length > 0 && (
          <div className="mt-2 pt-4 border-t border-gray-200">
            <p className="text-xs text-gray-400 font-semibold mb-3">Past Meals</p>
            {Object.entries(
              historyLogs.reduce<Record<string, MealLog[]>>((acc, log) => {
                if (!acc[log.mealDate]) acc[log.mealDate] = [];
                acc[log.mealDate].push(log);
                return acc;
              }, {})
            )
              .sort(([a], [b]) => b.localeCompare(a))
              .map(([date, dayLogs]) => (
                <div key={date} className="mb-3">
                  <p className="text-xs text-gray-500 font-medium mb-1">{format(new Date(date), 'MMM d (EEE)')}</p>
                  <div className="space-y-1">
                    {dayLogs.map((log) => (
                      <div key={log.id} className="flex items-center gap-2 bg-white rounded-xl px-3 py-2 shadow-sm">
                        <span className="text-base">
                          {log.mealType === 'breakfast' ? '🌅' : log.mealType === 'lunch' ? '☀️' : log.mealType === 'dinner' ? '🌙' : '🍎'}
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium text-gray-700">{MEAL_LABEL[log.mealType]}</p>
                          {log.menu && <p className="text-xs text-gray-400 truncate">{log.menu}</p>}
                        </div>
                        <span className="text-xs text-gray-400">{APPETITE_LABEL[log.appetite]}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
          </div>
        )}
      </div>

      {/* Meal Tips Button */}
      <div className="mt-4">
        <button
          onClick={() => setShowTipsModal(true)}
          className="w-full py-3.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-100 rounded-2xl text-xs font-semibold flex items-center justify-center gap-2 shadow-sm transition-all active:scale-[0.98]"
        >
          🥗 Dietary Tips for Cancer Prevention
        </button>
      </div>

      {/* Daily Summary Analysis */}
      {logsWithMenu.length >= 2 && (
        <div className="mt-3">
          <button
            onClick={() => dailyAnalyzeMutation.mutate()}
            disabled={dailyAnalyzeMutation.isPending}
            className="w-full py-3 bg-gradient-to-r from-indigo-500 to-purple-500 text-white rounded-2xl text-sm font-semibold shadow-md hover:shadow-lg transition-all active:scale-[0.98]"
          >
            {dailyAnalyzeMutation.isPending ? 'Analyzing...' : dailySummary ? '🔄 Re-analyze Daily Summary' : '✨ Analyze Today\'s Meals Overall'}
          </button>
          {dailySummary && (
            <div className="mt-3">
              <button
                onClick={() => setDailySummaryOpen(!dailySummaryOpen)}
                className="flex items-center gap-1 text-xs text-purple-600 mb-1"
              >
                <span style={{ transform: dailySummaryOpen ? 'rotate(0deg)' : 'rotate(-90deg)', transition: 'transform 0.2s' }}>▼</span>
                Daily Nutrition Summary
              </button>
              {dailySummaryOpen && (
                <div className="p-4 bg-purple-50 border border-purple-100 rounded-2xl">
                  <p className="text-xs text-purple-700 leading-relaxed">{dailySummary}</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Meal Tips Modal */}
      {showTipsModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-3xl max-h-[80vh] flex flex-col shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="p-5 border-b border-gray-100 flex items-center justify-between bg-emerald-50/50">
              <h3 className="font-bold text-gray-800 text-sm flex items-center gap-1.5">
                🥗 Dietary Guidelines for Cancer Prevention
              </h3>
              <button
                onClick={() => setShowTipsModal(false)}
                className="text-gray-400 hover:text-gray-600 text-sm font-bold p-1"
              >
                ✕
              </button>
            </div>
            {/* Modal Body */}
            <div className="flex-1 p-5 overflow-y-auto space-y-3 text-xs text-gray-700 leading-relaxed">
              <div className="bg-emerald-50/30 text-emerald-800 border border-emerald-100/50 rounded-xl p-3 font-medium">
                💡 10 essential dietary guidelines to prevent cancer recurrence and restore optimal nutrition.
              </div>
              <ol className="space-y-2.5">
                <li className="flex gap-2">
                  <span className="font-bold text-emerald-600">1.</span>
                  <span>Maintain a healthy body weight.</span>
                </li>
                <li className="flex gap-2">
                  <span className="font-bold text-emerald-600">2.</span>
                  <span>Consume a variety of foods to ensure balanced nutrition.</span>
                </li>
                <li className="flex gap-2">
                  <span className="font-bold text-emerald-600">3.</span>
                  <span>Minimize intake of greasy, processed, sweet, and burnt foods.</span>
                </li>
                <li className="flex gap-2">
                  <span className="font-bold text-emerald-600">4.</span>
                  <span>Reduce consumption of red meat and processed meats (such as ham and sausage).</span>
                </li>
                <li className="flex gap-2">
                  <span className="font-bold text-emerald-600">5.</span>
                  <span>Avoid direct grilling when cooking meat, and remove visible fat before eating.</span>
                </li>
                <li className="flex gap-2">
                  <span className="font-bold text-emerald-600">6.</span>
                  <span>Consume sufficient amounts of whole grains and vegetables.</span>
                </li>
                <li className="flex gap-2">
                  <span className="font-bold text-emerald-600">7.</span>
                  <span>Eat fresh fruit at least once a day.</span>
                </li>
                <li className="flex gap-2">
                  <span className="font-bold text-emerald-600">8.</span>
                  <span>Avoid salty foods and maintain a low-sodium diet.</span>
                </li>
                <li className="flex gap-2">
                  <span className="font-bold text-emerald-600">9.</span>
                  <span>Consume low-fat dairy products once a day.</span>
                </li>
                <li className="flex gap-2">
                  <span className="font-bold text-emerald-600">10.</span>
                  <span>Avoid drinking alcohol.<br /><span className="text-[10px] text-rose-500 font-medium">(Breast cancer patients must completely abstain from alcohol.)</span></span>
                </li>
              </ol>
            </div>
            {/* Modal Footer */}
            <div className="p-4 border-t border-gray-100 bg-gray-50 flex">
              <button
                onClick={() => setShowTipsModal(false)}
                className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold shadow transition-colors text-xs"
              >
                Confirm (Close)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Tab: Mood ────────────────────────────────────────────────────────────────

const EMOTION_EMOJI = ['', '😞', '😔', '😐', '🙂', '😊'];
const STRESS_LABEL = ['', 'Very high', 'High', 'Moderate', 'Low', 'Very low'];

function EmotionTab() {
  const qc = useQueryClient();
  const [mood, setMood] = useState(3);
  const [stress, setStress] = useState(3);
  const [note, setNote] = useState('');

  const { data: existing } = useQuery({
    queryKey: ['caregiver-moods-today'],
    queryFn: () => axios.get('/api/caregiver/mood?days=1').then((r) => r.data[0] ?? null),
  });

  const saveMutation = useMutation({
    mutationFn: () => axios.post('/api/caregiver/mood', { mood, stress, note }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['caregiver-moods-today'] }),
  });

  return (
    <div>
      <div className="bg-purple-50 rounded-2xl p-3 mb-4 text-xs text-purple-700">
        Record how you&apos;re feeling today. You deserve care too.
      </div>

      {existing && (
        <div className="bg-green-50 border border-green-200 rounded-2xl p-3 mb-4 text-sm text-green-700">
          Today&apos;s record saved {EMOTION_EMOJI[existing.mood]} — saving again will overwrite it
        </div>
      )}

      <div className="bg-white rounded-2xl p-4 shadow-sm mb-4">
        <p className="text-sm font-medium text-gray-700 mb-3">My Mood</p>
        <div className="flex justify-between">
          {[1, 2, 3, 4, 5].map((v) => (
            <button
              key={`caregiver-mood-${v}`}
              onClick={() => setMood(v)}
              className={`flex flex-col items-center gap-1 flex-1 py-2 rounded-xl transition-colors ${
                mood === v ? 'bg-blue-50' : ''
              }`}
            >
              <span className="text-2xl">{EMOTION_EMOJI[v]}</span>
              <span className="text-xs text-gray-400">{v}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl p-4 shadow-sm mb-4">
        <p className="text-sm font-medium text-gray-700 mb-3">Stress Level</p>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((v) => (
            <button
              key={`caregiver-stress-${v}`}
              onClick={() => setStress(v)}
              className={`flex-1 py-2 rounded-xl text-xs transition-colors ${
                stress === v ? 'bg-purple-500 text-white' : 'bg-gray-100 text-gray-600'
              }`}
            >
              {v}
            </button>
          ))}
        </div>
        <p className="text-xs text-center text-gray-400 mt-1">{STRESS_LABEL[stress]}</p>
      </div>

      <div className="bg-white rounded-2xl p-4 shadow-sm mb-4">
        <p className="text-sm font-medium text-gray-700 mb-2">Note (optional)</p>
        <textarea
          placeholder="Write freely about how you felt today"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={3}
          className="w-full border border-gray-200 rounded-xl p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {saveMutation.isSuccess ? (
        <div className="bg-green-50 text-green-700 text-sm text-center py-3 rounded-xl">
          Saved 💜
        </div>
      ) : (
        <button
          onClick={() => saveMutation.mutate()}
          disabled={saveMutation.isPending}
          className="w-full py-3 bg-purple-500 text-white rounded-xl font-medium disabled:opacity-50"
        >
          {saveMutation.isPending ? 'Saving...' : 'Save Record'}
        </button>
      )}
    </div>
  );
}

// ─── Tab: Exercise History ────────────────────────────────────────────────────

interface ExerciseLogEntry {
  id: number;
  exerciseId: number;
  completedAt: string;
  exercise: {
    name: string;
    category: string;
    durationMin: number;
    difficulty: string;
  } | null;
}

function ExerciseHistoryTab({ from, to }: { from: string; to: string }) {
  const { data: logs = [], isLoading } = useQuery<ExerciseLogEntry[]>({
    queryKey: ['exercise-history', from, to],
    queryFn: () => axios.get(`/api/exercises/logs?from=${from}&to=${to}`).then((r) => r.data),
  });

  if (isLoading) return <div className="text-center py-12 text-gray-400 text-sm">Loading...</div>;

  if (logs.length === 0) {
    return (
      <div className="text-center py-12 text-gray-400">
        <p className="text-3xl mb-2">💪</p>
        <p className="text-sm">No exercise records yet</p>
      </div>
    );
  }

  // Group by date
  const grouped: Record<string, ExerciseLogEntry[]> = {};
  for (const log of logs) {
    const date = format(new Date(log.completedAt), 'yyyy-MM-dd');
    if (!grouped[date]) grouped[date] = [];
    grouped[date].push(log);
  }

  return (
    <div className="overflow-y-auto space-y-4" style={{ height: 'calc(100dvh - 340px)' }}>
      {Object.entries(grouped).map(([date, dayLogs]) => (
        <div key={date}>
          <p className="text-xs font-medium text-gray-500 mb-2">
            {format(new Date(date), 'MMM d (EEE)')} — {dayLogs.length} exercises
          </p>
          <div className="space-y-2">
            {dayLogs.map((log) => (
              <div key={log.id} className="bg-white rounded-2xl p-4 shadow-sm flex items-center gap-3">
                <span className="text-lg">
                  {log.exercise?.category === 'stretch' ? '🤸' : '💪'}
                </span>
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-800">
                    {log.exercise?.name ?? `Exercise #${log.exerciseId}`}
                  </p>
                  <div className="flex gap-2 text-xs text-gray-400">
                    {log.exercise?.durationMin && <span>{log.exercise.durationMin} min</span>}
                    {log.exercise?.difficulty && (
                      <span className={`px-1.5 py-0.5 rounded-full ${
                        log.exercise.difficulty === 'easy' ? 'bg-emerald-50 text-emerald-600' :
                        log.exercise.difficulty === 'medium' ? 'bg-amber-50 text-amber-600' :
                        'bg-rose-50 text-rose-600'
                      }`}>
                        {log.exercise.difficulty}
                      </span>
                    )}
                  </div>
                </div>
                <span className="text-green-500 text-sm font-medium">✓</span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

const TABS: { key: Tab; label: string; icon: string }[] = [
  { key: 'checkin', label: 'Check-in', icon: '✏️' },
  { key: 'exercise', label: 'Exercise', icon: '💪' },
  { key: 'schedule', label: 'Schedule', icon: '📅' },
  { key: 'med', label: 'Meds', icon: '💊' },
  { key: 'meal', label: 'Meals', icon: '🍽️' },
];

export default function RecordsPage() {
  const [tab, setTab] = useState<Tab>('checkin');
  const [dateFilter, setDateFilter] = useState<DateFilter>('7d');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');

  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const from =
    dateFilter === '7d'
      ? format(subDays(new Date(), 6), 'yyyy-MM-dd')
      : dateFilter === '30d'
      ? format(subDays(new Date(), 29), 'yyyy-MM-dd')
      : customFrom || format(subDays(new Date(), 6), 'yyyy-MM-dd');
  const to = dateFilter === 'custom' ? customTo || todayStr : todayStr;

  return (
    <div className="p-4">
      <PageHeader title="Records" />

      <div className="flex bg-gray-100 rounded-2xl p-1 mb-3">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`flex-1 flex flex-col items-center py-2 rounded-xl text-xs transition-all ${
              tab === t.key ? 'bg-white shadow-sm text-gray-800 font-medium' : 'text-gray-400'
            }`}
          >
            <span className="text-lg mb-0.5">{t.icon}</span>
            {t.label}
          </button>
        ))}
      </div>

      {/* Date range filter */}
      <div className="flex gap-2 mb-3">
        {(['7d', '30d', 'custom'] as DateFilter[]).map((f) => (
          <button
            key={f}
            onClick={() => setDateFilter(f)}
            className={`flex-1 py-1.5 rounded-xl text-xs font-medium transition-colors ${
              dateFilter === f ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-500'
            }`}
          >
            {f === '7d' ? '7 Days' : f === '30d' ? '30 Days' : 'Custom'}
          </button>
        ))}
      </div>
      {dateFilter === 'custom' && (
        <div className="flex items-center gap-2 mb-3">
          <div className="flex-1">
            <DatePicker
              label="From"
              value={customFrom || format(subDays(new Date(), 6), 'yyyy-MM-dd')}
              onChange={setCustomFrom}
            />
          </div>
          <span className="text-gray-400 text-sm">~</span>
          <div className="flex-1">
            <DatePicker
              label="To"
              value={customTo || todayStr}
              onChange={setCustomTo}
            />
          </div>
        </div>
      )}

      {tab === 'checkin' && <CheckinHistoryTab from={from} to={to} />}
      {tab === 'exercise' && <ExerciseHistoryTab from={from} to={to} />}
      {tab === 'schedule' && <ScheduleTab from={from} to={to} />}
      {tab === 'med' && <MedTab from={from} to={to} />}
      {tab === 'meal' && <MealTab from={from} to={to} />}
    </div>
  );
}
