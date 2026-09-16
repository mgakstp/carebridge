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
  const isGuest = session?.user?.isGuest === true;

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
          {/* The guest login resolves to the owner's account row, so never show
              their real name, photo, or email to demo visitors. */}
          {isGuest ? (
            <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-lg">
              🚀
            </div>
          ) : (
            session?.user?.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={session.user.image}
                alt="Profile"
                className="w-10 h-10 rounded-full"
              />
            )
          )}
          <div>
            <p className="font-medium text-gray-800">
              {isGuest ? t('settingsGuestName') : session?.user?.name}
            </p>
            <p className="text-xs text-gray-400">
              {isGuest ? t('settingsGuestMode') : session?.user?.email}
            </p>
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
        {!isGuest && (
          <button
            onClick={() => setShowDeleteConfirm(true)}
            className="w-full flex items-center justify-between p-4 text-red-500 hover:bg-red-50 rounded-b-2xl"
          >
            <span className="text-sm">{t('settingsDeleteAccount')}</span>
            <span className="text-red-300">→</span>
          </button>
        )}
      </div>

      {isGuest && (
        <div className="bg-blue-50 rounded-2xl p-4 text-xs text-blue-700 leading-relaxed mb-4">
          {t('settingsGuestNotice')}
        </div>
      )}

      {/* Disclaimer */}
      <div className="bg-amber-50 rounded-2xl p-4 text-xs text-amber-700 leading-relaxed">
        {t('settingsDisclaimerFull')}
      </div>

      {/* Social links */}
      <div className="flex items-center justify-center gap-4 mt-6 mb-4">
        <a
          href="https://www.instagram.com/YOUR_INSTAGRAM"
          target="_blank"
          rel="noopener noreferrer"
          className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 via-pink-500 to-orange-400 flex items-center justify-center shadow-md hover:scale-110 transition-transform"
          aria-label="Instagram"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="white">
            <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
          </svg>
        </a>
        <a
          href="https://x.com/YOUR_X_HANDLE"
          target="_blank"
          rel="noopener noreferrer"
          className="w-10 h-10 rounded-full bg-black flex items-center justify-center shadow-md hover:scale-110 transition-transform"
          aria-label="X (Twitter)"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="white">
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
          </svg>
        </a>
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
