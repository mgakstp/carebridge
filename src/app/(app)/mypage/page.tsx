'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, subMonths, addMonths } from 'date-fns';
import PageHeader from '@/components/layout/PageHeader';

interface Exercise {
  id: number;
  name: string;
  category: string;
  durationMin: number;
}

interface ExerciseLog {
  id: number;
  completedAt: string;
  exercise: Exercise;
}

interface CheckIn {
  id: number;
  checkinDate: string;
  condition: number;
  painLevel: number;
  symptoms: string[];
}

const CONDITION_EMOJI = ['', '😞', '😔', '😐', '🙂', '😊'];

export default function MyPage() {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const { data: exerciseLogs } = useQuery<ExerciseLog[]>({
    queryKey: ['exercise-logs', format(currentMonth, 'yyyy-MM')],
    queryFn: () => axios.get('/api/exercises/logs?days=90').then((r) => r.data),
  });

  const { data: checkins } = useQuery<CheckIn[]>({
    queryKey: ['checkins-all'],
    queryFn: () => axios.get('/api/checkins?limit=90').then((r) => r.data.checkins),
  });

  const logsForDate = (date: Date) =>
    exerciseLogs?.filter((log) => isSameDay(new Date(log.completedAt), date)) ?? [];

  const checkinForDate = (date: Date) =>
    checkins?.find((c) => isSameDay(new Date(c.checkinDate), date));

  const selectedLogs = selectedDate ? logsForDate(selectedDate) : [];
  const selectedCheckin = selectedDate ? checkinForDate(selectedDate) : null;

  return (
    <div className="p-4">
      <PageHeader title="My Page" showBack />

      {/* Month navigation */}
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={() => setCurrentMonth((m) => subMonths(m, 1))}
          className="w-9 h-9 flex items-center justify-center rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600"
        >
          ←
        </button>
        <span className="font-semibold text-gray-800">
          {format(currentMonth, 'MMMM yyyy')}
        </span>
        <button
          onClick={() => setCurrentMonth((m) => addMonths(m, 1))}
          className="w-9 h-9 flex items-center justify-center rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600"
        >
          →
        </button>
      </div>

      {/* Day headers */}
      <div className="grid grid-cols-7 mb-1">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
          <div key={d} className="text-center text-xs text-gray-400 py-1">{d}</div>
        ))}
      </div>

      {/* Calendar */}
      <div className="grid grid-cols-7 gap-1 mb-5">
        {Array.from({ length: monthStart.getDay() }).map((_, i) => (
          <div key={`empty-${i}`} />
        ))}

        {days.map((day) => {
          const logs = logsForDate(day);
          const checkin = checkinForDate(day);
          const isSelected = selectedDate ? isSameDay(day, selectedDate) : false;
          const isToday = isSameDay(day, new Date());
          const hasActivity = logs.length > 0 || !!checkin;

          return (
            <button
              key={day.toISOString()}
              onClick={() => setSelectedDate(isSelected ? null : day)}
              className={`aspect-square rounded-xl flex flex-col items-center justify-center text-sm transition-all ${
                isSelected
                  ? 'bg-blue-500 text-white'
                  : isToday
                  ? 'bg-blue-50 text-blue-600 font-semibold'
                  : 'hover:bg-gray-100 text-gray-700'
              }`}
            >
              <span>{format(day, 'd')}</span>
              {hasActivity && (
                <div className="flex gap-0.5 mt-0.5">
                  {checkin && (
                    <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-white' : 'bg-blue-400'}`} />
                  )}
                  {logs.length > 0 && (
                    <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-white' : 'bg-green-400'}`} />
                  )}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex gap-4 mb-5 text-xs text-gray-400">
        <div className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-blue-400 inline-block" />
          Check-in
        </div>
        <div className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-green-400 inline-block" />
          Exercise
        </div>
      </div>

      {/* Selected day detail */}
      {selectedDate && (
        <div className="bg-white rounded-2xl shadow-sm p-4">
          <h2 className="font-semibold text-gray-800 mb-3">
            {format(selectedDate, 'MMM d (EEE)')}
          </h2>

          {selectedCheckin ? (
            <div className="bg-blue-50 rounded-xl p-3 mb-3">
              <p className="text-xs text-blue-500 font-medium mb-1">Check-in Record</p>
              <div className="flex gap-4 text-sm">
                <span>Condition {CONDITION_EMOJI[selectedCheckin.condition]} {selectedCheckin.condition}/5</span>
                <span>Pain {selectedCheckin.painLevel}/10</span>
              </div>
              {selectedCheckin.symptoms.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {selectedCheckin.symptoms.map((s) => (
                    <span key={s} className="text-xs px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full">{s}</span>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-gray-400 mb-3">No check-in record</p>
          )}

          {selectedLogs.length > 0 ? (
            <div>
              <p className="text-xs text-green-600 font-medium mb-2">Exercise Records ({selectedLogs.length})</p>
              <div className="space-y-2">
                {selectedLogs.map((log) => (
                  <div key={log.id} className="flex items-center gap-2 text-sm">
                    <span>{log.exercise.category === 'stretch' ? '🤸' : '💪'}</span>
                    <span className="text-gray-700">{log.exercise.name}</span>
                    <span className="text-gray-400 text-xs ml-auto">{log.exercise.durationMin} min</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-400">No exercise record</p>
          )}
        </div>
      )}

      {!selectedDate && (
        <p className="text-center text-sm text-gray-400 py-4">Select a date to view details</p>
      )}
    </div>
  );
}
