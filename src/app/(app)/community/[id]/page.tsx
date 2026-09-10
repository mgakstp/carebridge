import type { Metadata } from 'next';
import { supabase } from '@/lib/supabase';
import PostDetailClient from './PostDetailClient';

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;

  try {
    const { data: post } = await supabase
      .from('Post')
      .select('id, title, content, isPinned')
      .eq('id', id)
      .single();

    if (!post) {
      return {
        title: 'Community Post | CareBridge',
        description: 'Check out the CareBridge Community!',
      };
    }

    const cleanedTitle = post.title.replace(/^\[Notice\]\s*/i, '');
    const cleanContent = post.content
      .replace(/<[^>]*>/g, ' ')
      .replace(/&[a-z0-9]+;/gi, ' ')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/[#*`_~>[\]()\-]/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    const snippet = cleanContent.slice(0, 160) || 'Check out this post on the CareBridge Community.';
    const displayTitle = post.isPinned
      ? `[Notice] ${cleanedTitle}`
      : cleanedTitle;

    const siteUrl = process.env.NEXTAUTH_URL || 'https://www.cured-cancer.com';
    const postUrl = `${siteUrl}/community/${id}`;

    return {
      title: displayTitle,
      description: snippet,
      openGraph: {
        title: `${displayTitle} | CareBridge`,
        description: snippet,
        url: postUrl,
        siteName: 'CareBridge',
        type: 'article',
      },
      twitter: {
        card: 'summary',
        title: `${displayTitle} | CareBridge`,
        description: snippet,
      },
    };
  } catch {
    return {
      title: 'Community Post | CareBridge',
      description: 'Check out the CareBridge Community!',
    };
  }
}

export default async function PostDetailPage({ params }: PageProps) {
  const { id } = await params;
  return <PostDetailClient id={id} />;
}
