import type { Metadata } from 'next';
import WorkLanding from '@/components/work/WorkLanding';

export const metadata: Metadata = {
  title: 'Anicca for work | A four-week habit trial for apps, employers and cities',
  description:
    'Anicca decides when to say one small thing and when to stay quiet, so people keep the habits they chose. Ask about a four-week trial for your app, company or city.',
  alternates: {
    canonical: 'https://aniccaai.com/work',
    languages: { en: 'https://aniccaai.com/work', ja: 'https://aniccaai.com/work/ja' },
  },
};

export default function WorkPage() {
  return <WorkLanding locale="en" />;
}
