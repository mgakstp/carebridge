'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { formatDistanceToNow } from 'date-fns';
import { enUS } from 'date-fns/locale';
import PageHeader from '@/components/layout/PageHeader';
import { useT } from '@/hooks/useT';

interface Post {
  id: number;
  title: string;
  content: string;
  isPinned?: boolean;
  createdAt: string;
  updatedAt: string;
  userId: string;
  patientId: number;
  Patient?: {
    nickname: string;
  };
  Comment?: { id: number }[];
}

function stripMarkdown(text: string): string {
  if (!text) return '';
  return text
    .replace(/#+\s+/g, '') // Remove headers (#)
    .replace(/\*\*([^*]+)\*\*/g, '$1') // Remove bold
    .replace(/^\s*[*+-]\s+/gm, '') // Remove list bullets
    .replace(/^\s*&gt;\s+/gm, '') // Remove blockquote markers
    .replace(/^\s*>\s+/gm, '')
    .replace(/---\n/g, '') // Remove horizontal rules
    .replace(/\n+/g, ' ') // Merge newlines to spaces for a single paragraph preview
    .trim();
}

export default function CommunityPage() {
  const t = useT();

  const { data: posts = [], isLoading } = useQuery<Post[]>({
    queryKey: ['community-posts'],
    queryFn: () => axios.get('/api/community/posts').then((r) => r.data),
  });

  const getRelativeTime = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      return formatDistanceToNow(date, { addSuffix: true, locale: enUS });
    } catch {
      return '';
    }
  };

  return (
    <div className="relative min-h-[calc(100vh-140px)] px-4 pb-16">
      <div className="flex justify-between items-center">
        <PageHeader title={t('communityTitle') || 'Community'} />
        <Link
          href="/community/new"
          className="bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm px-4 py-2 rounded-full shadow-sm transition-all"
        >
          + {t('communityNewPost') || 'Write'}
        </Link>
      </div>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-24">
          <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="mt-4 text-sm text-gray-400 font-medium">{t('loading') || 'Loading...'}</p>
        </div>
      ) : posts.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center bg-white rounded-3xl p-8 border border-gray-100 shadow-sm mt-4">
          <span className="text-4xl mb-4">💬</span>
          <h3 className="text-gray-900 font-semibold mb-1">{t('communityNoPosts') || 'No posts yet.'}</h3>
          <p className="text-gray-400 text-sm max-w-[240px]">
            {t('communityPostContentPlaceholder') || 'Share your experience or ask questions...'}
          </p>
          <Link
            href="/community/new"
            className="mt-6 inline-block bg-blue-50 hover:bg-blue-100 text-blue-600 font-semibold text-sm px-5 py-2.5 rounded-full transition-all"
          >
            {t('communityNewPost') || 'Write Post'}
          </Link>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {posts.map((post) => {
            const commentsCount = post.Comment?.length ?? 0;
            const isPinned = !!post.isPinned;
            const authorLabel = isPinned
              ? (t('communityAdmin') || 'Administrator')
              : (t('communityCaregiverOf') || 'Guardian of {nickname}').replace('{nickname}', post.Patient?.nickname || 'Patient');

            return (
              <Link
                key={post.id}
                href={`/community/${post.id}`}
                className={`block rounded-2xl p-5 border hover:shadow-md transition-all shadow-sm group ${
                  isPinned
                    ? 'bg-blue-50/30 border-blue-100 hover:border-blue-200'
                    : 'bg-white border-gray-100 hover:border-blue-100'
                }`}
              >
                <div className="flex justify-between items-start gap-4 mb-2.5">
                  <div className="flex items-center gap-2 min-w-0">
                    {isPinned && (
                      <span className="bg-blue-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0">
                        📌 {t('communityNoticeBadge') || 'Notice'}
                      </span>
                    )}
                    <h2 className="text-base font-bold text-gray-900 group-hover:text-blue-600 transition-colors line-clamp-1">
                      {post.title}
                    </h2>
                  </div>
                  {commentsCount > 0 && (
                    <span className="bg-blue-50 text-blue-600 text-xs font-semibold px-2 py-0.5 rounded-full shrink-0">
                      💬 {commentsCount}
                    </span>
                  )}
                </div>
                
                <p className="text-gray-600 text-sm line-clamp-2 mb-4 leading-relaxed whitespace-normal">
                  {stripMarkdown(post.content)}
                </p>

                <div className="flex items-center justify-between border-t border-gray-50 pt-3 text-xs text-gray-400">
                  <span className="font-medium text-gray-500">{authorLabel}</span>
                  {!isPinned && <span>{getRelativeTime(post.createdAt)}</span>}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
