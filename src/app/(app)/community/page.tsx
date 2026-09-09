'use client';

import { useState } from 'react';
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
    .replace(/^#+.*$/gm, '') // Remove markdown header lines entirely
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
  const [currentPage, setCurrentPage] = useState(1);
  const postsPerPage = 6;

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

  // Pagination calculations
  const totalPages = Math.max(1, Math.ceil(posts.length / postsPerPage));
  const currentPostIndex = (currentPage - 1) * postsPerPage;
  const displayedPosts = posts.slice(currentPostIndex, currentPostIndex + postsPerPage);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const [copied, setCopied] = useState(false);

  const copyToClipboardFallback = (text: string) => {
    try {
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.left = '-999999px';
      textArea.style.top = '-999999px';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore
    }
  };

  const handleShare = async () => {
    const shareUrl = typeof window !== 'undefined' ? `${window.location.origin}/community` : '';
    const shareText = `Check out the CareBridge Community!\n${shareUrl}`;

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'CareBridge Community',
          text: 'Check out the CareBridge Community!',
          url: shareUrl,
        });
        return;
      } catch (err: any) {
        if (err.name === 'AbortError') return;
      }
    }

    if (typeof navigator !== 'undefined' && navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(shareText);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
        return;
      } catch {
        // Fallback to legacy copy
      }
    }

    copyToClipboardFallback(shareText);
  };

  return (
    <div className="relative min-h-[calc(100vh-140px)] px-4 pb-20">
      {copied && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 bg-gray-900/95 backdrop-blur-sm text-white text-xs font-medium px-4 py-2.5 rounded-full shadow-xl flex items-center gap-2 animate-fade-in border border-gray-700 whitespace-nowrap">
          <span>✨</span> Link & message copied to clipboard!
        </div>
      )}

      <div className="flex justify-between items-center mb-3 gap-2 flex-nowrap">
        <div className="min-w-0 shrink">
          <PageHeader title={t('communityTitle') || 'Community'} />
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleShare}
            title="Share Community"
            className="flex items-center gap-1 bg-gray-100 active:bg-gray-300 hover:bg-gray-200 text-gray-700 font-semibold text-xs px-3 py-2 rounded-full transition-all duration-200 whitespace-nowrap shrink-0"
          >
            <span>🔗</span>
            <span>{copied ? 'Copied!' : 'Share'}</span>
          </button>
          <Link
            href="/community/new"
            className="inline-flex items-center gap-1 bg-blue-600 active:bg-blue-800 hover:bg-blue-700 text-white font-semibold text-xs px-3.5 py-2 rounded-full shadow-sm hover:shadow transition-all duration-200 whitespace-nowrap shrink-0"
          >
            <span>+</span>
            <span>{t('communityNewPost') || 'Write'}</span>
          </Link>
        </div>
      </div>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-32">
          <div className="w-9 h-9 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="mt-4 text-xs text-gray-400 font-semibold tracking-wide">{t('loading') || 'Loading...'}</p>
        </div>
      ) : posts.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center bg-white rounded-3xl p-8 border border-gray-100 shadow-sm mt-4">
          <span className="text-4xl mb-4">💬</span>
          <h3 className="text-gray-900 font-bold text-base mb-1.5">{t('communityNoPosts') || 'No posts yet.'}</h3>
          <p className="text-gray-400 text-xs max-w-[240px] leading-relaxed">
            {t('communityPostContentPlaceholder') || 'Share your experience or ask questions...'}
          </p>
          <Link
            href="/community/new"
            className="mt-6 inline-block bg-blue-50 hover:bg-blue-100 text-blue-600 font-bold text-xs px-6 py-3 rounded-full transition-all duration-200"
          >
            {t('communityNewPost') || 'Write Post'}
          </Link>
        </div>
      ) : (
        <>
          <div className="mt-2 space-y-4">
            {displayedPosts.map((post) => {
              const commentsCount = post.Comment?.length ?? 0;
              const isPinned = !!post.isPinned;
              const authorLabel = isPinned
                ? (t('communityAdmin') || 'Administrator')
                : (t('communityCaregiverOf') || 'Guardian of {nickname}').replace('{nickname}', post.Patient?.nickname || 'Patient');

              const cleanedTitle = post.title.replace(/^\[Notice\]\s*/i, '');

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
                        {cleanedTitle}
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

          {/* Pagination controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-1.5 mt-8">
              <button
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className="px-3 py-1.5 rounded-lg border border-gray-200 text-gray-500 text-xs font-semibold hover:bg-gray-50 disabled:opacity-50 disabled:hover:bg-transparent transition-all"
              >
                {t('prev') || 'Prev'}
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <button
                  key={page}
                  onClick={() => handlePageChange(page)}
                  className={`w-8 h-8 rounded-lg text-xs font-bold transition-all ${
                    currentPage === page
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'border border-gray-200 text-gray-500 hover:bg-gray-50'
                  }`}
                >
                  {page}
                </button>
              ))}

              <button
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="px-3 py-1.5 rounded-lg border border-gray-200 text-gray-500 text-xs font-semibold hover:bg-gray-50 disabled:opacity-50 disabled:hover:bg-transparent transition-all"
              >
                {t('next') || 'Next'}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
