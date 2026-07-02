'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { useSession } from 'next-auth/react';
import PageHeader from '@/components/layout/PageHeader';
import { useT } from '@/hooks/useT';

export default function NewPostPage() {
  const t = useT();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: session } = useSession();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const adminEmails = (process.env.NEXT_PUBLIC_ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase());
  const isAdmin = session?.user?.email
    ? adminEmails.includes(session.user.email.toLowerCase())
    : false;

  const mutation = useMutation({
    mutationFn: (newPost: { title: string; content: string; isPinned: boolean }) =>
      axios.post('/api/community/posts', newPost),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['community-posts'] });
      router.push('/community');
    },
    onError: (err: any) => {
      setErrorMsg(err.response?.data?.error || 'Failed to create post. Please try again.');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      setErrorMsg('Title and content are required');
      return;
    }
    setErrorMsg('');
    mutation.mutate({ title, content, isPinned });
  };

  return (
    <div className="px-4 pb-16">
      <PageHeader title={t('communityNewPost') || 'Write Post'} showBack />

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        {errorMsg && (
          <div className="bg-red-50 text-red-600 text-sm p-4 rounded-2xl border border-red-100">
            {errorMsg}
          </div>
        )}

        <div className="space-y-1">
          <label htmlFor="title" className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">
            {t('communityPostTitlePlaceholder') || 'Title'}
          </label>
          <input
            id="title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            disabled={mutation.isPending}
            className="w-full bg-white border border-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none rounded-2xl px-4 py-3.5 text-sm transition-all"
            placeholder={t('communityPostTitlePlaceholder') || 'Title'}
            maxLength={100}
          />
          {isAdmin && (
            <div className="flex items-center gap-2 pt-2 px-1">
              <input
                type="checkbox"
                id="isPinned"
                checked={isPinned}
                onChange={(e) => setIsPinned(e.target.checked)}
                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500 transition-all cursor-pointer"
              />
              <label htmlFor="isPinned" className="text-xs font-semibold text-gray-600 cursor-pointer select-none">
                {t('communityPinPost') || 'Pin to top (Notice)'}
              </label>
            </div>
          )}
        </div>

        <div className="space-y-1">
          <label htmlFor="content" className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">
            {t('communityPostContentPlaceholder') || 'Content'}
          </label>
          <textarea
            id="content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            disabled={mutation.isPending}
            rows={10}
            className="w-full bg-white border border-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none rounded-2xl px-4 py-3.5 text-sm transition-all resize-none leading-relaxed"
            placeholder={t('communityPostContentPlaceholder') || 'Share your experience...'}
          />
        </div>

        <div className="flex gap-3 pt-4">
          <button
            type="button"
            onClick={() => router.back()}
            disabled={mutation.isPending}
            className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold text-sm py-3.5 rounded-2xl transition-all"
          >
            {t('cancel') || 'Cancel'}
          </button>
          <button
            type="submit"
            disabled={mutation.isPending}
            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm py-3.5 rounded-2xl shadow-sm hover:shadow transition-all disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {mutation.isPending ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                {t('saving') || 'Saving...'}
              </>
            ) : (
              t('communitySavePost') || 'Save Post'
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
