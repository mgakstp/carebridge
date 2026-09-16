'use client';

import Link from 'next/link';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { useT } from '@/hooks/useT';

interface Props {
  data: {
    patient: { id: number; nickname: string };
    todayDone: boolean;
    recentCheckins: { date: string; condition: number; painLevel: number }[];
    upcomingSchedules: { id: number; schedDate: string; title: string; category: string; isDone: boolean }[];
  };
}

export default function DashboardClient({ data }: Props) {
  const t = useT();

  const conditionLabel = t('trendsCondition');
  const painLabel = t('trendsPain');

  const chartData = data.recentCheckins.map((c) => ({
    date: c.date.slice(5),
    [conditionLabel]: c.condition,
    [painLabel]: c.painLevel,
  }));

  return (
    <div className="p-4">
      {/* Header */}
      <div className="mb-6 pt-2">
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
          How is <span className="text-blue-600 font-extrabold">{data.patient.nickname}</span> today?
        </h1>
      </div>


      {/* Today's check-in card */}
      <Link href="/checkin">
        <div
          className={`rounded-2xl p-5 mb-4 ${
            data.todayDone
              ? 'bg-green-50 border border-green-200'
              : 'bg-blue-500 text-white shadow-lg'
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p
                className={`text-sm font-medium ${data.todayDone ? 'text-green-700' : 'text-blue-100'}`}
              >
                {t('dashboardTodayCheckin')}
              </p>
              <p
                className={`text-lg font-bold mt-1 ${data.todayDone ? 'text-green-800' : 'text-white'}`}
              >
                {data.todayDone ? t('dashboardCheckinDone') : t('dashboardCheckinPending')}
              </p>
            </div>
            <span className="text-3xl">{data.todayDone ? '✅' : '✏️'}</span>
          </div>
        </div>
      </Link>

      {/* 7-day trend mini chart */}
      {chartData.length > 1 && (
        <div className="bg-white rounded-2xl p-4 shadow-sm mb-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-gray-800">{t('dashboardTrend')}</h2>
            <Link href="/trends" className="text-sm text-blue-500">{t('viewAll')}</Link>
          </div>
          <ResponsiveContainer width="100%" height={120}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} />
              <YAxis domain={[0, 10]} tick={{ fontSize: 10 }} />
              <Tooltip />
              <Line
                type="monotone"
                dataKey={conditionLabel}
                stroke="#3b82f6"
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey={painLabel}
                stroke="#ef4444"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Quick packet creation */}
      <Link href="/packet">
        <div className="bg-white rounded-2xl p-4 shadow-sm flex items-center justify-between mb-4">
          <div>
            <p className="font-semibold text-gray-800">{t('dashboardPacket')}</p>
            <p className="text-xs text-gray-500 mt-0.5">{t('dashboardPacketDesc')}</p>
          </div>
          <span className="text-2xl">📋</span>
        </div>
      </Link>

      {/* Upcoming schedules */}
      {data.upcomingSchedules.length > 0 && (
        <div className="bg-white rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-gray-800">📅 {t('scheduleTitle') || 'Schedule'}</h2>
            <Link href="/records" className="text-sm text-blue-500">{t('viewAll')}</Link>
          </div>
          <div className="space-y-2">
            {data.upcomingSchedules.map((s) => {
              const isToday = s.schedDate === new Date().toISOString().split('T')[0];
              return (
                <div key={s.id} className="flex items-center gap-3">
                  <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${isToday ? 'bg-blue-500' : 'bg-gray-300'}`} />
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm truncate ${s.isDone ? 'line-through text-gray-400' : 'text-gray-700'}`}>
                      {s.title}
                    </p>
                  </div>
                  <span className={`text-xs flex-shrink-0 ${isToday ? 'text-blue-500 font-semibold' : 'text-gray-400'}`}>
                    {isToday ? 'Today' : s.schedDate.slice(5)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {/* Credits — why we built CareBridge */}
      <Link href="/credits">
        <div className="mt-4 rounded-2xl p-4 bg-gradient-to-r from-indigo-50 to-blue-50 border border-blue-100 flex items-center justify-between hover:shadow-sm transition-shadow">
          <div>
            <p className="font-semibold text-gray-800">Why did we build this?</p>
            <p className="text-xs text-gray-500 mt-0.5">The story &amp; video behind CareBridge</p>
          </div>
          <span className="text-2xl">🌉</span>
        </div>
      </Link>

    </div>
  );
}
