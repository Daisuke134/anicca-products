import profileImages from '../../public/assets/ai-monk-profiles/profiles.json';
import database from '../../public/data/ai-monk-avatar-database-2026.json';
import AiMonkDatabase from '@/components/AiMonkDatabase';
import { MediaFooter, MediaNav } from '@/components/blog/OwnedMedia';
import type { AiMonkAccount } from '@/lib/ai-monk-directory.mjs';
import JsonLd from '@/components/JsonLd';

export const metadata = {
  title: 'AI Monk Database | Anicca',
  description:
    'Explore monk profiles and research candidates, including evidence-reviewed video avatars like Yang Mun. Compare followers, sampled video views, products, and reported revenue, with dates and sources.',
  openGraph: { title: 'AI Monk Database', images: ['https://aniccaai.com/assets/ai-monk-profiles/yang-mun-youtube.jpg'] },
  twitter: { card: 'summary_large_image', title: 'AI Monk Database', images: ['https://aniccaai.com/assets/ai-monk-profiles/yang-mun-youtube.jpg'] },
  alternates: { canonical: 'https://aniccaai.com/ai-monk-database', types: { 'application/rss+xml': 'https://aniccaai.com/feed.xml' } },
};

export default function AiMonkDatabasePage() {
  return (
    <main className="min-h-screen bg-stone-50 pb-10 font-sans text-[#24251f]">
      <MediaNav />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            { "@type": "WebPage", url: "https://aniccaai.com/ai-monk-database", name: "What is the AI Monk Database?", dateModified: "2026-11-29" },
            {
              "@type": "FAQPage",
              mainEntity: [
                {
                  "@type": "Question",
                  name: "What is the AI Monk Database?",
                  acceptedAnswer: {
                    "@type": "Answer",
                    text: "The AI Monk Database is Anicca’s public directory of monk profiles and research candidates, including evidence-reviewed video avatars such as Yang Mun. It is built so a reader can compare followers, sampled video views, products and reported revenue, each with a date and a source. A figure without a date is not a claim we want repeated.",
                  },
                },
                {
                  "@type": "Question",
                  name: "Is the AI Monk Database a ranking of the best AI monks?",
                  acceptedAnswer: {
                    "@type": "Answer",
                    text: "No. It is a research directory, not a contest. Rows can be incomplete, and reported revenue is only as good as the cited source. Use the dates and sources on the page, and treat the database as a starting point for checking, not as a finished league table.",
                  },
                },
              ],
            },
          ],
        }}
      />
      <section className="mx-auto max-w-[760px] px-5 pb-8 pt-10 font-sans text-[#24251f] sm:px-8">
        <h1 className="text-3xl font-semibold tracking-tight">What is the AI Monk Database?</h1>
        <p className="mt-4 text-base leading-7">
          <strong>Short answer:</strong> It is Anicca’s public directory of monk profiles and research candidates, including evidence-reviewed video avatars such as Yang Mun. You can compare followers, sampled video views, products and reported revenue, each with a date and a source. A figure without a date is not a claim we want repeated.
        </p>
        <h2 className="mt-8 text-xl font-semibold">Is this a ranking of the best AI monks?</h2>
        <p className="mt-3 text-base leading-7">
          No. It is a research directory, not a contest. Rows can be incomplete, and reported revenue is only as good as the cited source. Use the dates and sources on this page, and treat the database as a starting point for checking, not as a finished league table.
        </p>
        <p className="mt-3 text-sm text-stone-500">Last updated <time dateTime="2026-11-29">November 29, 2026</time>.</p>
        <p className="mt-3 text-sm leading-6 text-stone-600"><strong>Freshness note (rechecked December 12, 2026):</strong> the directory snapshot below is dated October 31, 2026. On December 12, @monjechen (listed below at about 1.4M followers in that snapshot) returned “Account unavailable” on Instagram, and @monge.bento measured 570,115 followers. Treat snapshot figures as dated, not current.</p>
      </section>
      <AiMonkDatabase
        accounts={database.accounts as AiMonkAccount[]}
        sources={database.sources}
        sourceCount={database.sources.length}
        updatedAt={database.updated_at}
        profileImages={Object.fromEntries(profileImages.profiles.filter((profile) => profile.local_asset).map((profile) => [profile.account_id, profile.local_asset!]))}
      />
      <section className="mx-auto max-w-[760px] px-5 py-10 text-center sm:px-8">{/* Buddhist free-first ladder (revenue loop 2027-01-02 07:54 JST): this page had no /sit free step. */}<img src="/assets/buddhism/hard-day-practice.svg" alt="Anicca — Buddhist app for hard days" width={160} className="mx-auto" /><h2 className="mt-4 text-2xl">Anicca — Buddhist app for hard days</h2><p className="mt-3 leading-7">Suffering (<em>dukkha</em>) grows when we cling (<em>upādāna</em>) to what is already changing (<em>anicca</em>): &ldquo;all conditioned things are impermanent&rdquo; (Dhammapada 277). Start free, before paying anything: <a href="/sit/?lang=en&ct=ai_monk_database" className="underline underline-offset-2">sit for one minute, free</a>. Everything we make, including the $29 data + book bundle: <a href="/products/" className="underline underline-offset-2">Anicca products</a>.</p></section>
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8"><MediaFooter /></div>
      <p className="mx-auto max-w-[1280px] px-5 pt-4 text-sm sm:px-8"><a href="/about" className="underline">About Anicca</a></p>
    </main>
  );
}
