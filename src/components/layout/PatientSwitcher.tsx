'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface Patient {
  id: number;
  nickname: string;
}

export function PatientSwitcher({ 
  patients, 
  activeId 
}: { 
  patients: Patient[]; 
  activeId?: number;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const currentPatient = patients.find((p) => p.id === activeId) || patients[0];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSwitch = (id: number) => {
    document.cookie = `activePatientId=${id}; path=/; max-age=${60 * 60 * 24 * 365}`;
    setIsOpen(false);
    router.refresh();
  };

  if (patients.length <= 1) {
    return (
      <div className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-700 rounded-full text-xs font-semibold">
        <span className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
        {currentPatient?.nickname}
      </div>
    );
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-full shadow-sm hover:border-blue-300 transition-all active:scale-95"
      >
        <span className="flex items-center justify-center w-5 h-5 bg-blue-100 text-blue-600 rounded-full text-[10px] font-bold">
          {currentPatient?.nickname[0]}
        </span>
        <span className="text-sm font-medium text-gray-700">{currentPatient?.nickname}</span>
        <svg
          className={`w-4 h-4 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-48 bg-white border border-gray-100 rounded-2xl shadow-xl z-[100] overflow-hidden py-1">
          <div className="px-3 py-2 text-[10px] font-bold text-gray-400 uppercase tracking-wider">
            Switch Patient
          </div>
          {patients.map((p) => (
            <button
              key={p.id}
              onClick={() => handleSwitch(p.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-left text-sm transition-colors ${
                p.id === currentPatient.id 
                  ? 'bg-blue-50 text-blue-600 font-semibold' 
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${p.id === currentPatient.id ? 'bg-blue-500' : 'bg-transparent'}`} />
              {p.nickname}
            </button>
          ))}
          <div className="border-t border-gray-50 mt-1">
            <button
              onClick={() => {
                setIsOpen(false);
                router.push('/onboarding');
              }}
              className="w-full px-3 py-3 text-left text-xs text-blue-500 hover:bg-blue-50 font-medium transition-colors"
            >
              + Add New Patient
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
