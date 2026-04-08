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
        <p className="text-gray-500 text-sm">{t('dashboardGreeting')}</p>
        <h1 className="text-xl font-bold text-gray-900">{data.patient.nickname}{t('dashboardCaregiverSuffix')}</h1>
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
        <div className="bg-white rounded-2xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <p className="font-semibold text-gray-800">{t('dashboardPacket')}</p>
            <p className="text-xs text-gray-500 mt-0.5">{t('dashboardPacketDesc')}</p>
          </div>
          <span className="text-2xl">📋</span>
        </div>
      </Link>
    </div>
  );
}
