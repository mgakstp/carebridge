'use client';

import { useRouter } from 'next/navigation';

interface Props {
  title: string;
  showBack?: boolean;
}

export default function PageHeader({ title, showBack = false }: Props) {
  const router = useRouter();

  return (
    <div className="flex items-center pt-4 pb-3 mb-2">
      <div className="flex items-center gap-2">
        {showBack && (
          <button
            onClick={() => router.back()}
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 text-gray-500 transition-colors"
            aria-label="Go back"
          >
            ←
          </button>
        )}
        <h1 className="text-xl font-bold text-gray-900">{title}</h1>
      </div>
    </div>
  );
}
