import type { Metadata } from 'next';
import WorkLanding from '@/components/work/WorkLanding';

export const metadata: Metadata = {
  title: '会社・自治体の方へ｜習慣を手伝う4週間のお試し｜アニッチャ',
  description:
    'いま声をかけるか、そっと待つかを決めて、習慣が続くように手伝います。アプリ、会社、自治体の方の4週間のお試しを受け付けています。',
  alternates: {
    canonical: 'https://aniccaai.com/work/ja',
    languages: { en: 'https://aniccaai.com/work', ja: 'https://aniccaai.com/work/ja' },
  },
};

export default function WorkPage() {
  return <WorkLanding locale="ja" />;
}
