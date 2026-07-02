'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import PageHeader from '@/components/layout/PageHeader';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

type Period = '7' | '30';

export default function TrendsPage() {
  const [period, setPeriod] = useState<Period>('7');

  const { data, isLoading } = useQuery({
    queryKey: ['trends', period],
    queryFn: () => axios.get(`/api/checkins/trends?days=${period}`).then((r) => r.data),
  });

  const { data: caregiverMoods = [] } = useQuery<any[]>({
    queryKey: ['trends-caregiver', period],
    queryFn: () => axios.get(`/api/caregiver/mood?days=${period}`).then((r) => r.data),
  });

  return (
    <div className="p-4">
      <PageHeader title="Trend Analysis" showBack />

      {/* Period selector */}
      <div className="flex gap-2 mb-5">
        {(['7', '30'] as Period[]).map((p) => (
          <button
            key={p}
            onClick={() => setPeriod(p)}
            className={`px-5 py-2 rounded-full text-sm font-medium transition-colors ${
              period === p ? 'bg-blue-500 text-white' : 'bg-white text-gray-600 border border-gray-200'
            }`}
          >
            {p} days
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16">
          <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : !data?.trends?.length ? (
        <div className="text-center py-16 text-gray-400">
          <p className="text-4xl mb-3">📊</p>
          <p>No check-in records yet</p>
        </div>
      ) : (
        <>
          {/* Condition & Pain chart */}
          <div className="bg-white rounded-2xl p-4 shadow-sm mb-4">
            <h2 className="font-semibold text-gray-800 mb-3">Condition &amp; Pain</h2>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={data.trends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 10]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="condition"
                  name="Condition"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="painLevel"
                  name="Pain"
                  stroke="#ef4444"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Sleep chart */}
          <div className="bg-white rounded-2xl p-4 shadow-sm mb-6">
            <h2 className="font-semibold text-gray-800 mb-3">Sleep Hours</h2>
            <ResponsiveContainer width="100%" height={150}>
              <LineChart data={data.trends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 12]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="sleepHours"
                  name="Sleep (hrs)"
                  stroke="#8b5cf6"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Caregiver Report Divider */}
          <div className="border-t border-purple-100 pt-6 mb-5">
            <h2 className="text-lg font-bold text-purple-900 flex items-center gap-2">
              💜 Caregiver Well-being Report
            </h2>
            <p className="text-xs text-gray-400 mt-1">Analysis of caregiver state and recorded difficulties</p>
          </div>

          {!caregiverMoods.length ? (
            <div className="bg-white rounded-2xl p-8 text-center text-gray-400 shadow-sm mb-6">
              <p className="text-3xl mb-2">💜</p>
              <p className="text-xs">No caregiver records found for this period</p>
            </div>
          ) : (
            <>
              {/* Caregiver Mood & Stress chart */}
              <div className="bg-white rounded-2xl p-4 shadow-sm mb-4 border border-purple-50">
                <h3 className="font-semibold text-gray-800 text-sm mb-3">Caregiver Mood &amp; Stress Trend</h3>
                <ResponsiveContainer width="100%" height={180}>
                  <LineChart data={[...caregiverMoods].reverse().map((m: any) => ({
                    date: m.moodDate.slice(5, 10),
                    Mood: m.mood,
                    Stress: m.stress,
                  }))}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f9f5ff" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 5]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="Mood"
                      name="Mood"
                      stroke="#8b5cf6"
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="Stress"
                      name="Stress"
                      stroke="#ec4899"
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {/* Caregiver Problems frequency chart */}
              <div className="bg-white rounded-2xl p-4 shadow-sm mb-8 border border-purple-50">
                <h3 className="font-semibold text-gray-800 text-sm mb-3">Recorded Difficulties by Category</h3>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart
                    data={[
                      {
                        name: 'Practical',
                        count: caregiverMoods.reduce((acc: number, m: any) => acc + (m.problems ?? []).filter((p: string) => p.includes('Practical')).length, 0),
                        fill: '#10b981',
                      },
                      {
                        name: 'Family',
                        count: caregiverMoods.reduce((acc: number, m: any) => acc + (m.problems ?? []).filter((p: string) => p.includes('Family')).length, 0),
                        fill: '#3b82f6',
                      },
                      {
                        name: 'Info',
                        count: caregiverMoods.reduce((acc: number, m: any) => acc + (m.problems ?? []).filter((p: string) => p.includes('Info')).length, 0),
                        fill: '#f59e0b',
                      },
                      {
                        name: 'Emotional',
                        count: caregiverMoods.reduce((acc: number, m: any) => acc + (m.problems ?? []).filter((p: string) => p.includes('Emotional')).length, 0),
                        fill: '#f43f5e',
                      },
                      {
                        name: 'Spiritual',
                        count: caregiverMoods.reduce((acc: number, m: any) => acc + (m.problems ?? []).filter((p: string) => p.includes('Spiritual')).length, 0),
                        fill: '#6366f1',
                      },
                      {
                        name: 'Physical',
                        count: caregiverMoods.reduce((acc: number, m: any) => acc + (m.problems ?? []).filter((p: string) => p.includes('Physical')).length, 0),
                        fill: '#a855f7',
                      },
                    ]}
                    margin={{ top: 10, right: 10, left: -20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Bar dataKey="count" name="Frequency" radius={[4, 4, 0, 0]}>
                      {[1, 2, 3, 4, 5, 6].map((entry, index) => {
                        const colors = ['#10b981', '#3b82f6', '#f59e0b', '#f43f5e', '#6366f1', '#a855f7'];
                        return <Cell key={`cell-${index}`} fill={colors[index]} />;
                      })}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </>
          )}

        </>
      )}
    </div>
  );
}
