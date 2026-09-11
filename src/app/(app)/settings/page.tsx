'use client';

import { useState } from 'react';
import { signOut, useSession } from 'next-auth/react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { useRouter } from 'next/navigation';
import PageHeader from '@/components/layout/PageHeader';
import { useT } from '@/hooks/useT';
import { CANCER_TYPES } from '@/lib/constants';

interface Patient {
  id: number;
  nickname: string;
  ageGroup: string | null;
  cancerType: string | null;
  treatmentStage: string | null;
}

export default function SettingsPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const queryClient = useQueryClient();
  const t = useT();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [editing, setEditing] = useState(false);

  const { data: patients = [] } = useQuery<Patient[]>({
    queryKey: ['patients'],
    queryFn: () => axios.get('/api/patients').then((r) => r.data),
  });

  // Select the first patient as 'current patient' (switcher can be added later)
  const patient = patients[0];

  const [form, setForm] = useState<Partial<Patient>>({});

  const updateMutation = useMutation({
    mutationFn: (data: Partial<Patient>) => axios.put('/api/patients', { ...data, id: patient?.id }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patients'] });
      setEditing(false);
    },
  });

  const deleteAccountMutation = useMutation({
    mutationFn: () => axios.delete('/api/users/me'),
    onSuccess: async () => {
      document.cookie = 'activePatientId=; path=/; max-age=0;';
      queryClient.clear();
      await signOut({ redirect: false });
      router.push('/login');
    },
  });

  const handleLogout = async () => {
    document.cookie = 'activePatientId=; path=/; max-age=0;';
    queryClient.clear();
    await signOut({ callbackUrl: '/login' });
  };

  const handleEdit = () => {
    setForm({
      nickname: patient?.nickname,
      ageGroup: patient?.ageGroup ?? '',
      cancerType: patient?.cancerType ?? '',
    });
    setEditing(true);
  };

  return (
    <div className="p-4">
      <PageHeader title={t('settingsTitle')} />

      {/* User info */}
      <div className="bg-white rounded-2xl p-4 shadow-sm mb-4">
        <div className="flex items-center gap-3 mb-3">
          {session?.user?.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={session.user.image}
              alt="Profile"
              className="w-10 h-10 rounded-full"
            />
          )}
          <div>
            <p className="font-medium text-gray-800">{session?.user?.name}</p>
            <p className="text-xs text-gray-400">{session?.user?.email}</p>
          </div>
        </div>
      </div>

      {/* Patient profile */}
      {patient && (
        <div className="bg-white rounded-2xl p-4 shadow-sm mb-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <h2 className="font-semibold text-gray-800">{t('settingsPatientProfile')}</h2>
              {patients.length > 1 && (
                <span className="bg-blue-100 text-blue-600 text-[10px] px-2 py-0.5 rounded-full font-bold">
                  {patients.length}
                </span>
              )}
            </div>
            {!editing && (
              <button onClick={handleEdit} className="text-sm text-blue-500">
                {t('edit')}
              </button>
            )}
          </div>

          {editing ? (
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-gray-500 mb-1">{t('settingsNickname')}</label>
                <input
                  type="text"
                  value={form.nickname ?? ''}
                  onChange={(e) => setForm((p) => ({ ...p, nickname: e.target.value }))}
                  className="w-full border border-gray-200 rounded-xl p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">{t('settingsAgeGroup')}</label>
                <input
                  type="text"
                  placeholder="e.g. 70s, 72 years old"
                  value={form.ageGroup ?? ''}
                  onChange={(e) => setForm((p) => ({ ...p, ageGroup: e.target.value }))}
                  className="w-full border border-gray-200 rounded-xl p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Cancer Type</label>
                <select
                  value={form.cancerType ?? ''}
                  onChange={(e) => setForm((p) => ({ ...p, cancerType: e.target.value }))}
                  className="w-full border border-gray-200 rounded-xl p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  <option value="">Select cancer type</option>
                  {CANCER_TYPES.map((type) => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setEditing(false)}
                  className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm text-gray-600"
                >
                  {t('cancel')}
                </button>
                <button
                  onClick={() => updateMutation.mutate(form)}
                  disabled={updateMutation.isPending}
                  className="flex-1 py-2.5 bg-blue-500 text-white rounded-xl text-sm disabled:opacity-50"
                >
                  {t('save')}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">{t('settingsNickname')}</span>
                <span className="text-gray-800 font-medium">{patient.nickname}</span>
              </div>
              {patient.ageGroup && (
                <div className="flex justify-between">
                  <span className="text-gray-500">{t('settingsAgeGroup')}</span>
                  <span className="text-gray-800">{patient.ageGroup}</span>
                </div>
              )}
              {patient.cancerType && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Cancer Type</span>
                  <span className="text-gray-800 font-medium">{patient.cancerType}</span>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Add patient button */}
      <button
        onClick={() => router.push('/onboarding')}
        className="w-full bg-white border border-dashed border-gray-300 rounded-2xl p-4 text-sm text-gray-500 hover:bg-gray-50 mb-4 flex items-center justify-center gap-2"
      >
        <span>+</span>
        <span>{t('onboardingTitle') || 'Add New Patient'}</span>
      </button>

      {/* Actions */}
      <div className="bg-white rounded-2xl shadow-sm mb-4 divide-y divide-gray-50">
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-between p-4 text-gray-700 hover:bg-gray-50"
        >
          <span className="text-sm">{t('settingsLogout')}</span>
          <span className="text-gray-300">→</span>
        </button>
        <button
          onClick={() => setShowDeleteConfirm(true)}
          className="w-full flex items-center justify-between p-4 text-red-500 hover:bg-red-50 rounded-b-2xl"
        >
          <span className="text-sm">{t('settingsDeleteAccount')}</span>
          <span className="text-red-300">→</span>
        </button>
      </div>

      {/* Disclaimer */}
      <div className="bg-amber-50 rounded-2xl p-4 text-xs text-amber-700 leading-relaxed">
        {t('settingsDisclaimerFull')}
      </div>

      {/* Delete account confirmation modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm">
            <h3 className="font-bold text-gray-900 mb-2">{t('settingsDeleteConfirmTitle')}</h3>
            <p className="text-sm text-gray-600 mb-5">{t('settingsDeleteConfirmMsg')}</p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 py-3 border border-gray-200 rounded-xl text-sm text-gray-600"
              >
                {t('cancel')}
              </button>
              <button
                onClick={() => deleteAccountMutation.mutate()}
                disabled={deleteAccountMutation.isPending}
                className="flex-1 py-3 bg-red-500 text-white rounded-xl text-sm disabled:opacity-50"
              >
                {deleteAccountMutation.isPending ? t('settingsDeleting') : t('delete')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
