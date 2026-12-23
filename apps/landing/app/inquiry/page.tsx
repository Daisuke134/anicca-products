import type { Metadata } from 'next';
import InquiryForm from './InquiryForm';

export const metadata: Metadata = {
  title: 'Request a quote | Anicca Enterprise',
  description:
    'Request a quote for an Anicca paid simulation diagnostic, a diagnostic with an optional consent-based live test, a ManagerBench paid comparison, or the ManagerBench Enterprise Pilot.',
  alternates: {
    canonical: 'https://aniccaai.com/inquiry',
    types: { 'application/rss+xml': 'https://aniccaai.com/feed.xml' },
  },
};

export default function InquiryPage() {
  return (
    <main className="mx-auto w-full max-w-[760px] px-4 py-16 md:py-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'WebPage',
            name: 'Request a quote | Anicca Enterprise',
            url: 'https://aniccaai.com/inquiry',
            dateModified: '2026-12-23',
            author: { '@type': 'Organization', name: 'Anicca', url: 'https://aniccaai.com' },
            publisher: { '@type': 'Organization', name: 'Anicca', url: 'https://aniccaai.com' },
          }),
        }}
      />
      <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-[hsl(var(--gold))]">Anicca Enterprise</p>
      <h1 className="mt-3 font-display text-3xl font-semibold leading-tight text-[hsl(var(--text-primary))] md:text-4xl">
        Request a quote
      </h1>
      <p className="mt-4 text-base leading-relaxed text-[hsl(var(--text-secondary))]">
        Tell us the decision you want to evaluate. We read every request and reply by email. An inquiry records interest
        only: it does not place an order or authorize a live test. Do not include personal or confidential data.
      </p>
      <p className="mt-2 text-sm leading-relaxed text-[hsl(var(--text-secondary))]">
        見積もりのご依頼は下のフォームからも送れます。内容を確認し、メールで返信します。お問い合わせは関心の記録であり、注文や
        ライブテストの許可ではありません。個人情報や機密情報は書かないでください。
      </p>
      <InquiryForm />
    </main>
  );
}
