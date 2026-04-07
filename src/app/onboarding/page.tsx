'use client';

import { useState } from 'react';
import { signOut } from 'next-auth/react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { CANCER_TYPES } from '@/lib/constants';

export default function OnboardingPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    nickname: '',
    ageGroup: '',
    cancerType: '' as string,
    canStrength: true,
  });

  const { data: patients, isLoading } = useQuery({
    queryKey: ['patients'],
    queryFn: () => axios.get('/api/patients').then((r) => r.data),
  });

  const mutation = useMutation({
    mutationFn: (data: typeof form) => axios.post('/api/patients', data),
    onSuccess: () => router.push('/dashboard'),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nickname.trim() || !form.cancerType) return;
    mutation.mutate(form);
  };

  const hasPatients = patients && patients.length > 0;

  if (isLoading) return null;

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-6 bg-gray-50">
      <div className="w-full max-w-sm">
        <div className="flex justify-between items-center mb-6">
          {hasPatients ? (
            <button
              onClick={() => router.push('/dashboard')}
              className="flex items-center text-sm text-gray-500 hover:text-gray-800 transition-colors"
            >
              <svg 
                className="w-4 h-4 mr-1" 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              <span>Back</span>
            </button>
          ) : (
            <span />
          )}
          <button
            onClick={() => signOut({ callbackUrl: '/login' })}
            className="text-sm text-gray-400 hover:text-gray-600"
          >
            Log Out
          </button>
        </div>

        <div className="text-center mb-8">
          <div className="text-4xl mb-3">{hasPatients ? '🏥' : '👋'}</div>
          <h1 className="text-2xl font-bold text-gray-900">
            {hasPatients ? 'Add Another Patient' : 'Patient Profile Setup'}
          </h1>
          <p className="text-gray-500 text-sm mt-2">
            Enter basic information about the person you care for
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Nickname */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Patient Nickname <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. Mom, Dad, Grandma"
              value={form.nickname}
              onChange={(e) => setForm((p) => ({ ...p, nickname: e.target.value }))}
              className="w-full border border-gray-300 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
              maxLength={20}
            />
          </div>

          {/* Age group */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Age Group (optional)
            </label>
            <input
              type="text"
              placeholder="e.g. 70s, 72 years old"
              value={form.ageGroup}
              onChange={(e) => setForm((p) => ({ ...p, ageGroup: e.target.value }))}
              className="w-full border border-gray-300 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
            />
          </div>

          {/* Cancer Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Cancer Type <span className="text-red-500">*</span>
            </label>
            <select
              value={form.cancerType}
              onChange={(e) => setForm((p) => ({ ...p, cancerType: e.target.value }))}
              className="w-full border border-gray-300 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm bg-white"
            >
              <option value="">Select cancer type</option>
              {CANCER_TYPES.map((type) => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>

          {/* Strength training toggle */}
          <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-gray-800 text-sm">Strength Training Capable</p>
                <p className="text-[10px] text-gray-400 mt-0.5">
                  If disabled, only stretching will be recommended
                </p>
              </div>
              <button
                type="button"
                onClick={() => setForm((p) => ({ ...p, canStrength: !p.canStrength }))}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  form.canStrength ? 'bg-blue-500' : 'bg-gray-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    form.canStrength ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={!form.nickname.trim() || !form.cancerType || mutation.isPending}
            className="w-full py-4 bg-blue-500 text-white rounded-xl font-semibold hover:bg-blue-600 disabled:opacity-50 transition-colors shadow-sm"
          >
            {mutation.isPending ? 'Saving...' : hasPatients ? 'Add Patient' : 'Get Started'}
          </button>
        </form>

        <p className="text-center text-xs text-gray-400 mt-6 pt-4 border-t border-gray-100">
          CareBridge is a support tool, not a medical device. <br />
          Do not enter real names or sensitive medical identifiers.
        </p>
      </div>
    </div>
  );
}
