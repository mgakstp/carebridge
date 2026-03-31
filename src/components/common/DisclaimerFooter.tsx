'use client';

import { useT } from '@/hooks/useT';

export default function DisclaimerFooter() {
  const t = useT();
  return (
    <div className="fixed bottom-16 left-0 right-0 pointer-events-none z-40">
      <div className="max-w-lg mx-auto px-4 pb-1">
        <p className="text-center text-xs text-gray-400">{t('disclaimer')}</p>
      </div>
    </div>
  );
}
