'use client';

import { useState } from 'react';

interface Props {
  src: string;
  isYouTube: boolean;
}

export default function CreditsVideo({ src, isYouTube }: Props) {
  const [failed, setFailed] = useState(false);

  if (isYouTube) {
    return (
      <div className="relative w-full overflow-hidden rounded-xl bg-black aspect-video">
        <iframe
          src={src}
          title="Why we built CareBridge"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="absolute inset-0 w-full h-full"
        />
      </div>
    );
  }

  if (failed) {
    return (
      <p className="text-sm text-gray-500 leading-relaxed">
        The video is on its way — check back soon.
      </p>
    );
  }

  return (
    <video
      src={src}
      controls
      playsInline
      preload="metadata"
      onError={() => setFailed(true)}
      className="w-full rounded-xl bg-black aspect-video"
    />
  );
}
