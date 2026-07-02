'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useT } from '@/hooks/useT';

export default function Navbar() {
  const pathname = usePathname();
  const t = useT();

  const navItems = [
    { href: '/dashboard', label: t('navHome'), icon: '🏠' },
    { href: '/checkin', label: t('navCheckin'), icon: '✏️' },
    { href: '/records', label: t('navRecords'), icon: '📋' },
    { href: '/community', label: t('navCommunity'), icon: '💬' },
    { href: '/exercise', label: t('navExercise'), icon: '🤸' },
    { href: '/caregiver', label: t('navCaregiver'), icon: '💜' },
    { href: '/settings', label: t('navSettings'), icon: '⚙️' },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50">
      <div className="max-w-lg mx-auto flex items-stretch">
        {navItems.map((item) => {
          const isActive = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex-1 flex flex-col items-center py-2.5 text-[10px] sm:text-xs transition-colors ${
                isActive ? 'text-blue-600' : 'text-gray-400 hover:text-gray-600'
              }`}
            >
              <span className="text-lg sm:text-xl mb-0.5">{item.icon}</span>
              <span className={`truncate max-w-[56px] text-center ${isActive ? 'font-medium' : ''}`}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
