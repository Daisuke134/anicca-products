'use client';

import {useEffect, useRef} from 'react';
import {watchArticleEnd} from '../../lib/blog-end';

export default function ArticleEnd({slug}: {slug: string}) {
  const marker = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (marker.current) return watchArticleEnd(marker.current, slug);
  }, [slug]);
  return <div ref={marker} aria-hidden="true" />;
}
