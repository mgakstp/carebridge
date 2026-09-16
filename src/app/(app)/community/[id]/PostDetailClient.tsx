'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { useSession } from 'next-auth/react';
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
}

interface Comment {
  id: number;
  postId: number;
  content: string;
  createdAt: string;
  updatedAt: string;
  userId: string;
  patientId: number;
  Patient?: {
    nickname: string;
  };
}

function renderMarkdown(text: string) {
  if (!text) return '';
  
  const escaped = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  let html = escaped
    .replace(/^\s*#\s+(.*)$/gm, '<h1 class="text-xl font-extrabold text-gray-900 mt-5 mb-2.5">$1</h1>')
    .replace(/^\s*##\s+(.*)$/gm, '<h2 class="text-lg font-bold text-gray-800 mt-4 mb-2">$1</h2>')
    .replace(/^\s*###\s+(.*)$/gm, '<h3 class="text-base font-semibold text-gray-700 mt-3.5 mb-1.5">$1</h3>');

  html = html.replace(/^\s*&gt;\s+(.*)$/gm, '<blockquote class="border-l-4 border-amber-500 pl-3 py-1 my-2 bg-amber-50/50 text-gray-600 font-medium italic text-xs">$1</blockquote>');

  html = html.replace(/\*\*(.*?)\*\*/g, '<strong class="font-bold text-gray-900">$1</strong>');

  html = html.replace(/^\s*\*\s+(.*)$/gm, '<li class="ml-5 list-disc text-gray-700 my-1">$1</li>');

  html = html.replace(/^\s*---\s*$/gm, '<hr class="my-5 border-gray-100" />');

  const lines = html.split('\n');
  const processed = lines.map((line) => {
    const trimmed = line.trim();
    if (trimmed.startsWith('<h') || trimmed.startsWith('<block') || trimmed.startsWith('<li') || trimmed.startsWith('<hr')) {
      return line;
    }
    if (trimmed === '') {
      return '<div class="h-2"></div>';
    }
    return `<p class="leading-relaxed text-gray-700 text-sm my-1">${line}</p>`;
  });

  return processed.join('\n');
}

export default function PostDetailClient({ id }: { id: string }) {
  const t = useT();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: session } = useSession();

  const [newComment, setNewComment] = useState('');
  const [editingCommentId, setEditingCommentId] = useState<number | null>(null);
  const [editingCommentContent, setEditingCommentContent] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [copied, setCopied] = useState(false);

  // 1. Fetch Post details
  const { data: post, isLoading: isPostLoading } = useQuery<Post>({
    queryKey: ['community-post', id],
    queryFn: () => axios.get(`/api/community/posts/${id}`).then((r) => r.data),
  });

  // 2. Fetch Comments list
  const { data: comments = [], isLoading: isCommentsLoading } = useQuery<Comment[]>({
    queryKey: ['community-post-comments', id],
    queryFn: () => axios.get(`/api/community/posts/${id}/comments`).then((r) => r.data),
  });

  // 3. Delete Post Mutation
  const deletePostMutation = useMutation({
    mutationFn: () => axios.delete(`/api/community/posts/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['community-posts'] });
      router.push('/community');
    },
    onError: (err: any) => {
      setErrorMsg(err.response?.data?.error || 'Failed to delete post.');
    },
  });

  // 4. Create Comment Mutation
  const createCommentMutation = useMutation({
    mutationFn: (content: string) => axios.post(`/api/community/posts/${id}/comments`, { content }),
    onSuccess: () => {
      setNewComment('');
      queryClient.invalidateQueries({ queryKey: ['community-post-comments', id] });
      queryClient.invalidateQueries({ queryKey: ['community-posts'] });
    },
    onError: (err: any) => {
      setErrorMsg(err.response?.data?.error || 'Failed to post comment.');
    },
  });

  // 5. Update Comment Mutation
  const updateCommentMutation = useMutation({
    mutationFn: ({ commentId, content }: { commentId: number; content: string }) =>
      axios.put(`/api/community/comments/${commentId}`, { content }),
    onSuccess: () => {
      setEditingCommentId(null);
      setEditingCommentContent('');
      queryClient.invalidateQueries({ queryKey: ['community-post-comments', id] });
    },
    onError: (err: any) => {
      setErrorMsg(err.response?.data?.error || 'Failed to update comment.');
    },
  });

  // 6. Delete Comment Mutation
  const deleteCommentMutation = useMutation({
    mutationFn: (commentId: number) => axios.delete(`/api/community/comments/${commentId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['community-post-comments', id] });
      queryClient.invalidateQueries({ queryKey: ['community-posts'] });
    },
    onError: (err: any) => {
      setErrorMsg(err.response?.data?.error || 'Failed to delete comment.');
    },
  });

  const handleDeletePost = () => {
    if (confirm(t('communityDeletePostConfirm') || 'Delete this post?')) {
      deletePostMutation.mutate();
    }
  };

  const handleCreateComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    createCommentMutation.mutate(newComment);
  };

  const handleStartEditComment = (comment: Comment) => {
    setEditingCommentId(comment.id);
    setEditingCommentContent(comment.content);
  };

  const handleCancelEditComment = () => {
    setEditingCommentId(null);
    setEditingCommentContent('');
  };

  const handleUpdateComment = (commentId: number) => {
    if (!editingCommentContent.trim()) return;
    updateCommentMutation.mutate({ commentId, content: editingCommentContent });
  };

  const handleDeleteComment = (commentId: number) => {
    if (confirm(t('communityDeleteCommentConfirm') || 'Delete this comment?')) {
      deleteCommentMutation.mutate(commentId);
    }
  };

  const getRelativeTime = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      return formatDistanceToNow(date, { addSuffix: true, locale: enUS });
    } catch {
      return '';
    }
  };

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

  const handleSharePost = async () => {
    if (!post) return;
    const postUrl = typeof window !== 'undefined' ? `${window.location.origin}/community/${post.id}` : '';
    const cleanedTitle = post.title.replace(/^\[Notice\]\s*/i, '');
    const shareText = `[CareBridge Community] ${cleanedTitle}\n${postUrl}`;

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `[CareBridge Community] ${cleanedTitle}`,
          text: `[CareBridge Community] ${cleanedTitle}`,
          url: postUrl,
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
        // Fallback
      }
    }

    copyToClipboardFallback(shareText);
  };

  if (isPostLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-sm text-gray-400 font-medium">{t('loading') || 'Loading...'}</p>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="px-4 py-12 text-center">
        <p className="text-3xl mb-3">⚠️</p>
        <h3 className="text-gray-900 font-semibold mb-2">Post Not Found</h3>
        <button
          onClick={() => router.push('/community')}
          className="mt-6 bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm px-6 py-2.5 rounded-full transition-all"
        >
          Back to Board
        </button>
      </div>
    );
  }

  // Guest sessions share one demo account — hide edit/delete so visitors can't
  // change or remove content left behind by the demo user.
  const isGuest = session?.user?.isGuest === true;
  const isPostAuthor = !isGuest && session?.user?.id === post.userId;
  const postAuthorLabel = post.isPinned
    ? (t('communityAdmin') || 'Administrator')
    : (t('communityCaregiverOf') || 'Guardian of {nickname}').replace('{nickname}', post.Patient?.nickname || 'Patient');

  return (
    <div className="relative px-4 pb-24">
      {copied && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 bg-gray-900/95 backdrop-blur-sm text-white text-xs font-medium px-4 py-2.5 rounded-full shadow-xl flex items-center gap-2 animate-fade-in border border-gray-700 whitespace-nowrap">
          <span>✨</span> Post link copied to clipboard!
        </div>
      )}

      <div className="flex justify-between items-center mb-1 gap-2">
        <PageHeader title={t('communityTitle') || 'Community'} showBack />
        <button
          type="button"
          onClick={handleSharePost}
          title="Share Post"
          className="flex items-center gap-1 bg-gray-100 active:bg-gray-300 hover:bg-gray-200 text-gray-700 font-semibold text-xs px-3.5 py-2 rounded-full transition-all whitespace-nowrap shrink-0"
        >
          <span>🔗</span>
          <span>{copied ? 'Copied!' : 'Share'}</span>
        </button>
      </div>

      {errorMsg && (
        <div className="bg-red-50 text-red-600 text-sm p-4 rounded-2xl border border-red-100 mb-4">
          {errorMsg}
        </div>
      )}

      {/* Main Post Section */}
      <article className={`rounded-3xl p-6 border shadow-sm ${
        post.isPinned 
          ? 'bg-blue-50/20 border-blue-100' 
          : 'bg-white border-gray-100'
      }`}>
        {post.isPinned && (
          <div className="mb-2.5">
            <span className="bg-blue-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
              📌 {t('communityNoticeBadge') || 'Notice'}
            </span>
          </div>
        )}
        <div className="flex justify-between items-start gap-4 mb-4">
          <h1 className="text-lg font-bold text-gray-900 leading-snug">{post.title.replace(/^\[Notice\]\s*/i, '')}</h1>
          <div className="flex items-center gap-1.5 shrink-0">
            {isPostAuthor && (
              <>
                <button
                  onClick={() => router.push(`/community/${post.id}/edit`)}
                  className="text-xs text-gray-500 hover:text-blue-600 font-medium px-2 py-1 hover:bg-blue-50 rounded-lg transition-all"
                >
                  {t('communityEdit') || 'Edit'}
                </button>
                <button
                  onClick={handleDeletePost}
                  disabled={deletePostMutation.isPending}
                  className="text-xs text-gray-400 hover:text-red-600 font-medium px-2 py-1 hover:bg-red-50 rounded-lg transition-all"
                >
                  {t('communityDelete') || 'Delete'}
                </button>
              </>
            )}
          </div>
        </div>

        <div 
          className="text-gray-700 text-sm leading-relaxed mb-6 space-y-1"
          dangerouslySetInnerHTML={{ __html: renderMarkdown(post.content) }}
        />

        <div className="flex justify-between items-center text-xs text-gray-400 border-t border-gray-50 pt-4">
          <span className="font-medium text-gray-500">{postAuthorLabel}</span>
          {!post.isPinned && <span>{getRelativeTime(post.createdAt)}</span>}
        </div>
      </article>

      {/* Comments Section */}
      <section className="mt-6">
        <h2 className="text-sm font-semibold text-gray-800 mb-3 flex items-center gap-1.5 px-1">
          <span>💬</span> {comments.length} Comments
        </h2>

        {/* Comment Input */}
        <form onSubmit={handleCreateComment} className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm mb-4">
          <textarea
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder={t('communityCommentPlaceholder') || 'Write a comment...'}
            rows={3}
            disabled={createCommentMutation.isPending}
            className="w-full text-sm outline-none resize-none placeholder-gray-400 leading-relaxed disabled:bg-transparent"
          />
          <div className="flex justify-end border-t border-gray-50 pt-3 mt-1">
            <button
              type="submit"
              disabled={!newComment.trim() || createCommentMutation.isPending}
              className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2 rounded-full transition-all disabled:opacity-50"
            >
              {createCommentMutation.isPending ? 'Posting...' : t('communityWriteComment') || 'Post Comment'}
            </button>
          </div>
        </form>

        {/* Comments List */}
        {isCommentsLoading ? (
          <div className="flex justify-center py-8">
            <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : comments.length === 0 ? (
          <div className="text-center py-10 bg-white rounded-2xl border border-gray-50 text-gray-400 text-sm">
            No comments yet. Be the first to share!
          </div>
        ) : (
          <div className="space-y-3">
            {comments.map((comment) => {
              const isCommentAuthor = !isGuest && session?.user?.id === comment.userId;
              const commentNickname = comment.Patient?.nickname || 'Patient';
              const commentAuthorLabel = (t('communityCaregiverOf') || 'Guardian of {nickname}').replace('{nickname}', commentNickname);
              const isEditing = editingCommentId === comment.id;

              return (
                <div key={comment.id} className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
                  <div className="flex justify-between items-start gap-4 mb-2">
                    <span className="text-xs font-bold text-gray-700">{commentAuthorLabel}</span>
                    
                    {isCommentAuthor && !isEditing && (
                      <div className="flex items-center gap-1.5 text-[10px] text-gray-400">
                        <button
                          onClick={() => handleStartEditComment(comment)}
                          className="hover:text-blue-600"
                        >
                          {t('edit') || 'Edit'}
                        </button>
                        <span>•</span>
                        <button
                          onClick={() => handleDeleteComment(comment.id)}
                          className="hover:text-red-600"
                        >
                          {t('delete') || 'Delete'}
                        </button>
                      </div>
                    )}
                  </div>

                  {isEditing ? (
                    <div className="space-y-2 mt-1">
                      <textarea
                        value={editingCommentContent}
                        onChange={(e) => setEditingCommentContent(e.target.value)}
                        rows={2}
                        className="w-full text-sm border border-gray-200 focus:border-blue-500 outline-none rounded-xl p-2.5 resize-none leading-relaxed"
                      />
                      <div className="flex justify-end gap-2 text-xs">
                        <button
                          onClick={handleCancelEditComment}
                          className="bg-gray-100 hover:bg-gray-200 text-gray-600 px-3 py-1.5 rounded-lg transition-all"
                        >
                          {t('cancel') || 'Cancel'}
                        </button>
                        <button
                          onClick={() => handleUpdateComment(comment.id)}
                          disabled={!editingCommentContent.trim() || updateCommentMutation.isPending}
                          className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-lg transition-all disabled:opacity-50"
                        >
                          {t('communitySaveComment') || 'Save'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-gray-700 text-sm whitespace-pre-wrap leading-relaxed">
                      {comment.content}
                    </p>
                  )}

                  {!isEditing && (
                    <div className="flex justify-end text-[10px] text-gray-400 mt-2">
                      {getRelativeTime(comment.createdAt)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
