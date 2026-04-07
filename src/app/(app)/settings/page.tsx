'use client';

import { useState } from 'react';
import { signOut, useSession } from 'next-auth/react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { useRouter } from 'next/navigation';
import PageHeader from '@/components/layout/PageHeader';
import { useT } from '@/hooks/useT';
import { CANCER_TYPES } from '@/lib/constants';

interface Symptom {
  id: number;
  name: string;
}

interface Patient {
  id: number;
  nickname: string;
  ageGroup: string | null;
  cancerType: string | null;
  canStrength: boolean;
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

  // 임시로 첫 번째 환자를 '현재 환자'로 선택 (추후 스위처 연동 가능)
  const patient = patients[0];

  const [form, setForm] = useState<Partial<Patient>>({});

  const { data: symptoms = [] } = useQuery<Symptom[]>({
    queryKey: ['symptoms'],
    queryFn: () => axios.get('/api/symptoms').then((r) => r.data),
    enabled: !!patient,
  });

  const [newSymptom, setNewSymptom] = useState('');
  const [editingSymptom, setEditingSymptom] = useState<{ id: number; name: string } | null>(null);

  const addSymptomMutation = useMutation({
    mutationFn: (name: string) => axios.post('/api/symptoms', { name }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['symptoms'] });
      setNewSymptom('');
    },
  });

  const updateSymptomMutation = useMutation({
    mutationFn: ({ id, name }: { id: number; name: string }) =>
      axios.put(`/api/symptoms/${id}`, { name }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['symptoms'] });
      setEditingSymptom(null);
    },
  });

  const deleteSymptomMutation = useMutation({
    mutationFn: (id: number) => axios.delete(`/api/symptoms/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['symptoms'] }),
  });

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
      await signOut({ redirect: false });
      router.push('/login');
    },
  });

  const handleEdit = () => {
    setForm({
      nickname: patient?.nickname,
      ageGroup: patient?.ageGroup ?? '',
      cancerType: patient?.cancerType ?? '',
      canStrength: patient?.canStrength,
    });
    setEditing(true);
  };

  return (
    <div className="p-4">
      <PageHeader title={t('settingsTitle')} />

      {/* 사용자 정보 */}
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

      {/* 환자 프로필 */}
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
              <div className="flex items-center justify-between py-2">
                <div>
                  <p className="text-sm text-gray-700">{t('settingsStrength')}</p>
                  <p className="text-xs text-gray-400">{t('onboardingStrengthDesc')}</p>
                </div>
                <button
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
              <div className="flex justify-between">
                <span className="text-gray-500">{t('settingsStrength')}</span>
                <span className={patient.canStrength ? 'text-green-600' : 'text-gray-400'}>
                  {patient.canStrength ? t('settingsStrengthOn') : t('settingsStrengthOff')}
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 환자 추가 등록 버튼 */}
      <button
        onClick={() => router.push('/onboarding')}
        className="w-full bg-white border border-dashed border-gray-300 rounded-2xl p-4 text-sm text-gray-500 hover:bg-gray-50 mb-4 flex items-center justify-center gap-2"
      >
        <span>+</span>
        <span>{t('onboardingTitle') || 'Add New Patient'}</span>
      </button>

      {/* 증상 목록 관리 */}
      {patient && (
        <div className="bg-white rounded-2xl p-4 shadow-sm mb-4">
          <h2 className="font-semibold text-gray-800 mb-3">Symptom List</h2>

          {/* Add */}
          <div className="flex gap-2 mb-3">
            <input
              type="text"
              placeholder="Enter new symptom"
              value={newSymptom}
              onChange={(e) => setNewSymptom(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && newSymptom.trim()) {
                  addSymptomMutation.mutate(newSymptom.trim());
                }
              }}
              className="flex-1 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              onClick={() => { if (newSymptom.trim()) addSymptomMutation.mutate(newSymptom.trim()); }}
              disabled={!newSymptom.trim() || addSymptomMutation.isPending}
              className="px-4 py-2 bg-blue-500 text-white rounded-xl text-sm disabled:opacity-50"
            >
              Add
            </button>
          </div>

          {/* 목록 */}
          <div className="space-y-1.5">
            {symptoms.map((s) => (
              <div key={s.id} className="flex items-center gap-2">
                {editingSymptom?.id === s.id ? (
                  <>
                    <input
                      type="text"
                      value={editingSymptom.name}
                      onChange={(e) => setEditingSymptom({ ...editingSymptom, name: e.target.value })}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && editingSymptom.name.trim()) {
                          updateSymptomMutation.mutate({ id: s.id, name: editingSymptom.name.trim() });
                        }
                        if (e.key === 'Escape') setEditingSymptom(null);
                      }}
                      className="flex-1 border border-blue-400 rounded-lg px-2 py-1 text-sm focus:outline-none"
                      autoFocus
                    />
                    <button
                      onClick={() => { if (editingSymptom.name.trim()) updateSymptomMutation.mutate({ id: s.id, name: editingSymptom.name.trim() }); }}
                      className="text-xs text-blue-500 px-2"
                    >
                      Save
                    </button>
                    <button onClick={() => setEditingSymptom(null)} className="text-xs text-gray-400 px-2">
                      Cancel
                    </button>
                  </>
                ) : (
                  <>
                    <span className="flex-1 text-sm text-gray-700 px-1">{s.name}</span>
                    <button
                      onClick={() => setEditingSymptom({ id: s.id, name: s.name })}
                      className="text-xs text-gray-400 hover:text-blue-500 px-2"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => deleteSymptomMutation.mutate(s.id)}
                      className="text-xs text-gray-400 hover:text-red-500 px-2"
                    >
                      Delete
                    </button>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="bg-white rounded-2xl shadow-sm mb-4 divide-y divide-gray-50">
        <button
          onClick={() => { window.location.href = '/api/users/export'; }}
          className="w-full flex items-center justify-between p-4 text-gray-700 hover:bg-gray-50 rounded-t-2xl"
        >
          <span className="text-sm">Export My Data (JSON)</span>
          <span className="text-gray-300">↓</span>
        </button>
        <button
          onClick={() => signOut({ callbackUrl: '/login' })}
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

      {/* 면책 문구 */}
      <div className="bg-amber-50 rounded-2xl p-4 text-xs text-amber-700 leading-relaxed">
        {t('settingsDisclaimerFull')}
      </div>

      {/* 계정 삭제 확인 모달 */}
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
