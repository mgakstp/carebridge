'use client';

import { useState, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { format, subDays } from 'date-fns';
import PageHeader from '@/components/layout/PageHeader';
import { DatePicker } from '@/components/common/DatePicker';

interface PacketSummary {
  checkinCount: number;
  avgCondition: number;
  avgPain: number;
  topSymptoms: string[];
  aiSummary: string;
  disclaimer: string;
}

interface Packet {
  id: number;
  startDate: string;
  endDate: string;
  summaryJson: PacketSummary | string;
  createdAt: string;
}

export default function PacketPage() {
  const queryClient = useQueryClient();
  const printRef = useRef<HTMLDivElement>(null);
  const today = format(new Date(), 'yyyy-MM-dd');
  const defaultStartDate = format(subDays(new Date(), 7), 'yyyy-MM-dd');
  const [startDate, setStartDate] = useState(defaultStartDate);
  const [endDate, setEndDate] = useState(today);
  const [preview, setPreview] = useState<Packet | null>(null);


  const { data: packets } = useQuery<Packet[]>({
    queryKey: ['packets'],
    queryFn: () => axios.get('/api/packets').then((r) => r.data),
  });

  const createMutation = useMutation({
    mutationFn: (data: { startDate: string; endDate: string }) =>
      axios.post('/api/packets', data).then((r) => r.data),
    onSuccess: (data) => {
      setPreview(data);
      queryClient.invalidateQueries({ queryKey: ['packets'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => axios.delete(`/api/packets/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['packets'] }),
  });

  const handlePrint = () => {
    window.print();
  };

  const getSummaryData = (summaryJson: PacketSummary | Record<string, any> | string): PacketSummary => {
    let data: Record<string, any> = {};
    if (typeof summaryJson === 'string') {
      try {
        data = JSON.parse(summaryJson);
      } catch {
        data = {};
      }
    } else if (summaryJson && typeof summaryJson === 'object') {
      data = summaryJson;
    }

    const checkinCount = data.checkinCount ?? data.goodDaysCount ?? 0;
    const avgCondition = data.avgCondition ?? (data.avgSleepHours ? Math.min(5, Math.round((data.avgSleepHours / 2) * 10) / 10) : 3.5);
    const avgPain = data.avgPain ?? data.avgPainLevel ?? 0;
    const topSymptoms = Array.isArray(data.topSymptoms) ? data.topSymptoms : [];
    const aiSummary = data.aiSummary || 'Weekly summary recorded for healthcare provider consultation.';
    const disclaimer = data.disclaimer || 'This summary is not a medical diagnosis or treatment advice. It is an organized record intended to assist in communication with healthcare providers.';

    return {
      checkinCount,
      avgCondition,
      avgPain,
      topSymptoms,
      aiSummary,
      disclaimer,
    };
  };


  const previewSummary = preview ? getSummaryData(preview.summaryJson) : null;

  return (
    <div className="p-4">
      <PageHeader title="Visit Summary Packet" showBack />

      {/* Create form */}
      <div className="bg-white rounded-2xl p-4 shadow-sm mb-4">
        <h2 className="font-semibold text-gray-800 mb-3">Create New Packet</h2>
        <div className="grid grid-cols-2 gap-3 mb-4">
          <DatePicker 
            label="Start Date"
            value={startDate}
            onChange={setStartDate}
            maxDate={endDate || today}
          />
          <DatePicker 
            label="End Date"
            value={endDate}
            onChange={setEndDate}
            maxDate={today}
          />
        </div>
        <button
          onClick={() => createMutation.mutate({ startDate, endDate })}
          disabled={!startDate || !endDate || createMutation.isPending}
          className="w-full py-3 bg-blue-500 text-white rounded-xl font-medium disabled:opacity-50 transition-colors hover:bg-blue-600"
        >
          {createMutation.isPending ? 'Generating AI summary...' : 'Generate Packet'}
        </button>
        {createMutation.isPending && (
          <p className="text-center text-xs text-gray-400 mt-2">This may take up to 10 seconds</p>
        )}
      </div>

      {/* Preview */}
      {preview && previewSummary && (
        <div ref={printRef} className="print-area bg-white rounded-2xl p-4 shadow-sm mb-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-800">Packet Preview</h2>
            <button
              onClick={handlePrint}
              className="print-hide text-sm text-blue-500 flex items-center gap-1"
            >
              🖨️ Print/Save
            </button>
          </div>

          <div className="text-xs text-gray-400 mb-3">
            {preview.startDate} ~ {preview.endDate}
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-2 mb-4">
            {[
              { label: 'Check-ins', value: `${previewSummary.checkinCount}`, color: 'blue' },
              { label: 'Avg Condition', value: `${previewSummary.avgCondition}/5`, color: 'green' },
              { label: 'Avg Pain', value: `${previewSummary.avgPain}/10`, color: 'red' },
            ].map((stat) => (
              <div
                key={stat.label}
                className={`bg-${stat.color}-50 rounded-xl p-3 text-center`}
              >
                <p className={`text-lg font-bold text-${stat.color}-600`}>{stat.value}</p>
                <p className="text-xs text-gray-500 mt-0.5">{stat.label}</p>
              </div>
            ))}
          </div>

          {/* Top symptoms */}
          {previewSummary.topSymptoms && previewSummary.topSymptoms.length > 0 && (
            <div className="mb-4">
              <p className="text-sm font-medium text-gray-700 mb-2">Top Symptoms</p>
              <div className="flex flex-wrap gap-1.5">
                {previewSummary.topSymptoms.map((s) => (
                  <span key={s} className="px-2.5 py-1 bg-gray-100 rounded-full text-xs text-gray-700">
                    {s}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* AI summary */}
          <div className="mb-3">
            <p className="text-sm font-medium text-gray-700 mb-2">AI Summary</p>
            <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-wrap bg-gray-50 rounded-xl p-3">
              {previewSummary.aiSummary}
            </p>
          </div>

          {/* Disclaimer */}
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl">
            <p className="text-xs text-amber-700">{previewSummary.disclaimer}</p>
          </div>
        </div>
      )}

      {/* Past packets */}
      {packets && packets.length > 0 && (
        <div>
          <h2 className="font-semibold text-gray-800 mb-3">Past Packets</h2>
          <div className="space-y-2">
            {packets.map((p) => {
              const summary = getSummaryData(p.summaryJson);
              return (
                <div
                  key={p.id}
                  className="bg-white rounded-2xl p-4 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-800">
                        {p.startDate ? p.startDate.slice(0, 10) : ''} ~ {p.endDate ? p.endDate.slice(0, 10) : ''}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {summary.checkinCount} check-ins
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setPreview(p)}
                        className="text-sm text-blue-500 px-3 py-1.5 rounded-lg bg-blue-50"
                      >
                        View
                      </button>
                      <button
                        onClick={() => deleteMutation.mutate(p.id)}
                        className="text-sm text-red-400 px-3 py-1.5 rounded-lg bg-red-50"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>

  );
}
