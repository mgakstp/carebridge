'use client';

import { useState, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { format, subDays } from 'date-fns';
import html2canvas from 'html2canvas';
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

  const [isCopyingImage, setIsCopyingImage] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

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

  // 1. Copy Packet as Image to Clipboard
  const handleCopyImage = async () => {
    if (!printRef.current) return;
    setIsCopyingImage(true);

    try {
      const canvas = await html2canvas(printRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
        ignoreElements: (element) => element.classList.contains('print-hide'),
      });

      canvas.toBlob(async (blob) => {
        if (!blob) {
          showToast('Failed to create image blob.');
          setIsCopyingImage(false);
          return;
        }

        try {
          if (navigator.clipboard && typeof ClipboardItem !== 'undefined') {
            await navigator.clipboard.write([
              new ClipboardItem({
                [blob.type]: blob,
              }),
            ]);
            showToast('📸 Packet image copied to clipboard!');
          } else {
            showToast('Clipboard image copy not supported in this browser.');
          }
        } catch {
          // Fallback to text copy if image clipboard fails
          handleCopyFormattedText();
          showToast('Image copy restricted. Summary text copied instead!');
        } finally {
          setIsCopyingImage(false);
        }
      }, 'image/png');
    } catch {
      setIsCopyingImage(false);
      showToast('Failed to capture packet image.');
    }
  };

  // 2. Copy Formatted Summary Text to Clipboard
  const handleCopyFormattedText = async () => {
    if (!preview || !previewSummary) return;
    const mainUrl = typeof window !== 'undefined' ? window.location.origin : '';
    const formattedDateRange = `${preview.startDate ? preview.startDate.slice(0, 10) : ''} ~ ${preview.endDate ? preview.endDate.slice(0, 10) : ''}`;
    const symptomsStr = previewSummary.topSymptoms.length > 0 ? previewSummary.topSymptoms.join(', ') : 'None recorded';

    const textToCopy = [
      `📋 [CareBridge] Visit Summary Packet`,
      `📅 Period: ${formattedDateRange}`,
      `----------------------------------------`,
      `• Total Check-ins: ${previewSummary.checkinCount}`,
      `• Avg Condition: ${previewSummary.avgCondition} / 5`,
      `• Avg Pain Level: ${previewSummary.avgPain} / 10`,
      `• Top Symptoms: ${symptomsStr}`,
      ``,
      `📝 AI Clinical Summary:`,
      `${previewSummary.aiSummary}`,
      ``,
      `⚠️ Disclaimer:`,
      `${previewSummary.disclaimer}`,
      ``,
      `🔗 Visit CareBridge: ${mainUrl}`,
    ].join('\n');

    if (typeof navigator !== 'undefined' && navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(textToCopy);
        showToast('📋 Summary text & link copied to clipboard!');
        return;
      } catch {
        // Fallback
      }
    }

    try {
      const textArea = document.createElement('textarea');
      textArea.value = textToCopy;
      textArea.style.position = 'fixed';
      textArea.style.left = '-999999px';
      textArea.style.top = '-999999px';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      showToast('📋 Summary text & link copied to clipboard!');
    } catch {
      showToast('Failed to copy to clipboard.');
    }
  };

  return (
    <div className="relative p-4 pb-20">
      {toastMessage && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 bg-gray-900/95 backdrop-blur-sm text-white text-xs font-medium px-4 py-2.5 rounded-full shadow-xl flex items-center gap-2 animate-fade-in border border-gray-700">
          <span>✨</span> {toastMessage}
        </div>
      )}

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
        <div ref={printRef} className="print-area bg-white rounded-2xl p-4 shadow-sm mb-4 border border-gray-100">
          <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
            <h2 className="font-semibold text-gray-800">Packet Preview</h2>
            
            {/* Action Buttons */}
            <div className="print-hide flex items-center gap-1.5 flex-wrap">
              <button
                onClick={handleCopyImage}
                disabled={isCopyingImage}
                title="Copy Packet as Image to Clipboard"
                className="text-xs bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold px-2.5 py-1.5 rounded-lg transition-colors flex items-center gap-1 disabled:opacity-50"
              >
                <span>📷</span>
                <span>{isCopyingImage ? 'Capturing...' : 'Copy Image'}</span>
              </button>

              <button
                onClick={handleCopyFormattedText}
                title="Copy Formatted Summary with CareBridge Link"
                className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold px-2.5 py-1.5 rounded-lg transition-colors flex items-center gap-1"
              >
                <span>📋</span>
                <span>Copy Summary</span>
              </button>

              <button
                onClick={handlePrint}
                className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold px-2.5 py-1.5 rounded-lg transition-colors flex items-center gap-1"
              >
                <span>🖨️</span>
                <span>Print</span>
              </button>
            </div>
          </div>

          <div className="text-xs text-gray-400 mb-3">
            {preview.startDate ? preview.startDate.slice(0, 10) : ''} ~ {preview.endDate ? preview.endDate.slice(0, 10) : ''}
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
