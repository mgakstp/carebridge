'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import PageHeader from '@/components/layout/PageHeader';
import {
  LineChart,
  Line,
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
          <div className="bg-white rounded-2xl p-4 shadow-sm mb-4">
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

          {/* Top symptoms */}
          {data.topSymptoms?.length > 0 && (
            <div className="bg-white rounded-2xl p-4 shadow-sm">
              <h2 className="font-semibold text-gray-800 mb-3">
                Top {data.topSymptoms.length} Symptoms
              </h2>
              <div className="space-y-2">
                {data.topSymptoms.map(
                  ({ symptom, count }: { symptom: string; count: number }, i: number) => (
                    <div key={symptom} className="flex items-center gap-3">
                      <span className="w-5 h-5 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-xs font-bold">
                        {i + 1}
                      </span>
                      <div className="flex-1">
                        <div className="flex justify-between text-sm mb-1">
                          <span className="text-gray-700">{symptom}</span>
                          <span className="text-gray-400">{count} times</span>
                        </div>
                        <div className="h-1.5 bg-gray-100 rounded-full">
                          <div
                            className="h-1.5 bg-blue-400 rounded-full"
                            style={{
                              width: `${(count / data.topSymptoms[0].count) * 100}%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  )
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
