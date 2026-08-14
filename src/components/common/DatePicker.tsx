'use client';

import { useState, useRef, useEffect } from 'react';
import { 
  format, 
  addMonths, 
  subMonths, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  eachDayOfInterval, 
  isSameMonth, 
  isSameDay, 
  parseISO 
} from 'date-fns';

interface DatePickerProps {
  value: string;
  onChange: (date: string) => void;
  label: string;
  maxDate?: string;
}

function safeParseISO(dateStr: string | null | undefined): Date | null {
  if (!dateStr || typeof dateStr !== 'string' || !dateStr.trim()) return null;
  try {
    const parsed = parseISO(dateStr);
    return isNaN(parsed.getTime()) ? null : parsed;
  } catch {
    return null;
  }
}

export function DatePicker({ value, onChange, label, maxDate }: DatePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const parsedValue = safeParseISO(value);
  const parsedMaxDate = safeParseISO(maxDate);
  
  const [currentMonth, setCurrentMonth] = useState<Date>(() => parsedValue || new Date());
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart);
  const endDate = endOfWeek(monthEnd);
  
  const calendarDays = eachDayOfInterval({
    start: startDate,
    end: endDate,
  });

  const handleDateClick = (day: Date) => {
    if (parsedMaxDate && day > parsedMaxDate) return;
    onChange(format(day, 'yyyy-MM-dd'));
    setIsOpen(false);
  };

  return (
    <div className="relative w-full" ref={containerRef}>
      <label className="block text-xs text-gray-500 mb-1">{label}</label>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full border border-gray-200 rounded-xl p-2.5 text-sm bg-white text-left flex items-center justify-between"
      >
        <span className={parsedValue ? 'text-gray-800' : 'text-gray-400'}>
          {parsedValue ? format(parsedValue, 'MMM dd, yyyy') : 'Select Date'}
        </span>
        <span className="text-gray-400">📅</span>
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 mt-2 bg-white border border-gray-100 rounded-2xl shadow-xl z-50 p-4 w-[280px]">
          {/* Header */}
          <div className="flex items-center justify-between mb-4">
            <button
              type="button"
              onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
              className="p-1 hover:bg-gray-50 rounded"
            >
              <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <span className="font-semibold text-gray-700">
              {format(currentMonth, 'MMMM yyyy')}
            </span>
            <button
              type="button"
              onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
              className="p-1 hover:bg-gray-50 rounded"
            >
              <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>

          {/* Days of week */}
          <div className="grid grid-cols-7 gap-1 mb-2">
            {daysOfWeek.map((day) => (
              <span key={day} className="text-[10px] font-bold text-gray-400 text-center uppercase">
                {day}
              </span>
            ))}
          </div>

          {/* Grid */}
          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map((day, i) => {
              const isSelected = parsedValue ? isSameDay(day, parsedValue) : false;
              const isCurrentMonth = isSameMonth(day, monthStart);
              const isDisabled = !!(parsedMaxDate && day > parsedMaxDate);

              return (
                <button
                  key={i}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => handleDateClick(day)}
                  className={`
                    h-8 w-8 flex items-center justify-center rounded-lg text-xs transition-colors
                    ${isSelected ? 'bg-blue-500 text-white font-bold' : ''}
                    ${!isSelected && isCurrentMonth ? 'text-gray-700 hover:bg-blue-50' : ''}
                    ${!isSelected && !isCurrentMonth ? 'text-gray-300' : ''}
                    ${isDisabled ? 'opacity-20 cursor-not-allowed' : ''}
                  `}
                >
                  {format(day, 'd')}
                </button>
              );
            })}
          </div>
          
          <div className="mt-4 pt-4 border-t border-gray-50 flex justify-center">
            <button
              type="button"
              onClick={() => {
                const today = new Date();
                setCurrentMonth(today);
                handleDateClick(today);
              }}
              className="text-[10px] font-bold text-blue-500 uppercase tracking-wider hover:underline"
            >
              Set to Today
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

