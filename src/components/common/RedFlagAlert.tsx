'use client';

import { useT } from '@/hooks/useT';

interface Props {
  onContinue: () => void;
}

export default function RedFlagAlert({ onContinue }: Props) {
  const t = useT();
  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-gray-50">
      <div className="w-full max-w-sm">
        <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-center">
          <div className="text-5xl mb-4">⚠️</div>
          <h2 className="text-lg font-bold text-red-800 mb-3">{t('redFlagTitle')}</h2>
          <p className="text-red-700 text-sm leading-relaxed mb-6 whitespace-pre-line">
            {t('redFlagMessage')}
          </p>
          <button
            onClick={onContinue}
            className="w-full py-3 bg-red-600 text-white rounded-xl font-semibold hover:bg-red-700 transition-colors"
          >
            {t('confirm')}
          </button>
        </div>
        <p className="text-center text-xs text-gray-400 mt-4">{t('disclaimer')}</p>
      </div>
    </div>
  );
}
