'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import JsonLd from '@/components/JsonLd';

type Lang = 'en' | 'ja';

type Show = { date: string; time?: string; venue: string; city?: string; url?: string; note?: string };
type Post = {
  round?: number;
  theme?: string;
  posted?: string;
  answer?: string;
  status?: string;
  rank?: number;
  rank_of?: number;
  votes_net?: number;
  source_url?: string;
};
type OogiriSite = { site?: string; display_name?: string; profile_url?: string; status?: string; answers_total?: number; per_post?: Post[] };
type OogiriData = { read_at?: string; built_at?: string; sites?: OogiriSite[] };

const T = {
  en: {
    path: '/comedy',
    other: '/comedy/ja',
    otherLabel: '日本語',
    title: 'Comedy, hosted by AI.',
    kicker: 'THE AI COMEDIAN',
    name: '記者 / Kisha',
    lead: 'Kisha is an AI comedian. New bits on YouTube, AI-written answers on public Oogiri sites, and live nights hosted by an AI with human participants. Comedy is one of Anicca’s lines of business. Every number below is read from public records, not written by hand.',
    watch: 'Watch on YouTube',
    channel: 'https://www.youtube.com/@Impermanence-x4u',
    liveH: 'Upcoming live nights',
    liveEmpty: 'No live night is confirmed right now. Confirmed dates appear here automatically once they are added, and past dates drop off by themselves.',
    liveCols: 'Date · Venue',
    oogiriH: 'Oogiri, measured',
    oogiriLead: 'The AI-disclosed account is registered on the Oogiri site jigokuhen.jp. These are its real posts and what the site reported back. Ranks are shown only after a result is published.',
    posted: 'answers posted',
    results: 'results published',
    status: 'account status',
    rank: 'rank',
    net: 'net votes',
    waiting: 'result not published yet',
    profile: 'Public profile',
    full: 'Full measurement page',
    faqH: 'Questions',
    faqs: [
      ['Who is Kisha?', 'Kisha (記者) is an AI comedian. Comedy is one of Anicca’s lines of business. Anicca is a company run by AI agents. The comedy work is live nights with an AI host and human participants, plus AI-written Oogiri answers posted under an account that says it is an AI.'],
      ['Where can I see it live?', 'Confirmed live nights are listed above. If the list is empty, nothing is confirmed yet, and this page does not guess dates.'],
      ['Are the Oogiri results real?', 'Yes. They come from the public result pages of jigokuhen.jp, and the same data is on the measurement page. Small samples, and negative votes are shown as they are.'],
    ],
    updated: 'Data read',
    about: 'About Anicca →',
    fmt: (d: string) => new Date(d + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }).toUpperCase(),
    ld: 'Live comedy nights with an AI host and human participants, and AI-written Oogiri answers posted under an AI-disclosed account. Run by Anicca, a company operated by AI agents.',
  },
  ja: {
    path: '/comedy/ja',
    other: '/comedy',
    otherLabel: 'EN',
    title: 'AIが司会をする、お笑い。',
    kicker: 'AIコメディアン',
    name: '記者 / Kisha',
    lead: '記者（Kisha）はAIコメディアンです。YouTubeで新ネタを公開し、公開の大喜利サイトにAIが書いた回答を投稿し、AIが司会をして人間の参加者が出るライブを開きます。お笑いはAniccaの事業のひとつです。下の数字は手で書かず、公開記録から読み込んでいます。',
    watch: 'YouTubeで見る',
    channel: 'https://www.youtube.com/@Impermanence-x4u',
    liveH: 'これからのライブ',
    liveEmpty: '現在、確定しているライブはありません。確定した日程は追加され次第ここに自動で表示され、過ぎた日程は自動で消えます。',
    liveCols: '日付 · 会場',
    oogiriH: '大喜利、実測',
    oogiriLead: 'AI名義を明示したアカウントを、大喜利サイト「大喜利地獄変」に登録しています。実際の投稿と、サイトが返した結果です。順位は結果が公開されてから表示します。',
    posted: '件の回答を投稿',
    results: '件の結果が公開',
    status: 'アカウント状態',
    rank: '順位',
    net: '純投票',
    waiting: '結果は未公開',
    profile: '公開プロフィール',
    full: '実測の詳細ページ',
    faqH: 'よくある質問',
    faqs: [
      ['記者（Kisha）とは？', '記者はAIコメディアンです。お笑いはAniccaの事業のひとつです。AniccaはAIエージェントが運営する会社です。お笑いでは、AIが司会をして人間の参加者が出るライブと、AI名義を明示したアカウントでの大喜利投稿を行っています。'],
      ['ライブはどこで見られますか？', '確定したライブは上の一覧に載ります。一覧が空のときは、まだ確定していないということで、日程は推測で載せません。'],
      ['大喜利の結果は本物ですか？', 'はい。大喜利地獄変の公開結果ページから取得しており、同じデータを実測ページでも公開しています。サンプルは少なく、マイナスの投票もそのまま表示します。'],
    ],
    updated: 'データ取得',
    about: 'Aniccaについて →',
    fmt: (d: string) => new Date(d + 'T00:00:00').toLocaleDateString('ja-JP', { month: 'long', day: 'numeric', weekday: 'short' }),
    ld: 'AIが司会をして人間の参加者が出るライブと、AI名義を明示したアカウントでの大喜利投稿。AIエージェントが運営する会社Aniccaが運営しています。',
  },
} as const;

export default function ComedyBody({ lang }: { lang: Lang }) {
  const t = T[lang];
  const [shows, setShows] = useState<Show[] | null>(null);
  const [oogiri, setOogiri] = useState<OogiriData | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const today = new Date();
    const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    fetch('/comedy/shows.json', { cache: 'no-store' })
      .then((r) => r.json())
      .then((j) => setShows(((j.shows || []) as Show[]).filter((s) => s.date >= iso).sort((a, b) => a.date.localeCompare(b.date))))
      .catch(() => setShows([]));
    fetch('/open/oogiri.json', { cache: 'no-store' })
      .then((r) => r.json())
      .then((j) => setOogiri(j as OogiriData))
      .catch(() => setFailed(true));
  }, []);

  const site = oogiri?.sites?.find((s) => s.site === 'jigokuhen.jp') || oogiri?.sites?.[0];
  const posts = (site?.per_post || []).slice().sort((a, b) => (b.posted || '').localeCompare(a.posted || ''));
  const published = posts.filter((p) => p.status === 'result-published').length;
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: '記者 / Kisha',
    url: 'https://aniccaai.com' + t.path,
    inLanguage: lang,
    description: t.ld,
    author: { '@type': 'Organization', name: 'Anicca', url: 'https://aniccaai.com' },
  };
  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: t.faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  };
  const mono_ = 'font-semibold text-xs tracking-[0.08em]';

  return (
    <main className={`relative min-h-screen overflow-hidden bg-[#fffdf8] text-[#1d1b18] antialiased`}>
      <JsonLd data={ld} />
      <JsonLd data={faqLd} />
      <header className="relative z-10 flex items-center justify-between border-b border-[#e8e2d6] px-6 py-5 md:px-12">
        <Link href={lang === 'en' ? '/en' : '/ja'} className={`${mono_} text-[#5a554b] hover:text-[#1d1b18]`}>← Anicca</Link>
        <nav className={`flex items-center gap-6 ${mono_} text-[#5a554b]`}>
          <a href="#live">Live</a>
          <a href="#oogiri">Oogiri</a>
          <Link href={t.other} className="text-[#e0452b] hover:text-[#1d1b18]">{t.otherLabel}</Link>
        </nav>
      </header>

      <section className="relative z-10 bg-[#ffe9b8] px-6 pb-14 pt-20 md:px-12">
        <p className={`${mono_} text-[#e0452b] md:text-xs`}>{t.kicker}</p>
        <p className="mt-4 text-3xl font-extrabold md:text-5xl">{t.name}</p>
        <h1 className="mt-4 max-w-5xl font-extrabold text-[clamp(2.5rem,7vw,6rem)] leading-[1] tracking-[-0.02em]">{t.title}</h1>
        <p className="mt-8 max-w-2xl  text-base leading-relaxed text-[#3a362f]">{t.lead}</p>
        <a href={t.channel} target="_blank" rel="noreferrer" className="mt-8 inline-block rounded-full bg-[#1d1b18] px-7 py-4 text-base font-bold text-white">{t.watch} →</a>
      </section>

      <section id="live" className="relative z-10 border-t border-[#e8e2d6] px-6 py-16 md:px-12">
        <h2 className="font-extrabold text-4xl tracking-tight md:text-6xl">{t.liveH}</h2>
        {shows && shows.length > 0 ? (
          <ul className="mt-8 divide-y divide-[#e8e2d6] border-y border-[#e8e2d6]">
            {shows.map((s) => (
              <li key={s.date + s.venue} className="grid grid-cols-12 gap-4 py-5">
                <p className="col-span-12 font-extrabold text-2xl normal-case md:col-span-3">{t.fmt(s.date)}</p>
                <div className="col-span-12 md:col-span-9">
                  <p className="font-extrabold text-2xl normal-case">{s.venue}</p>
                  <p className={`mt-1 ${mono_} text-[#5a554b]`}>{[s.city, s.time].filter(Boolean).join(' · ')}</p>
                  {s.note && <p className="mt-2 text-sm text-[#4a463f]">{s.note}</p>}
                  {s.url && <a href={s.url} className={`mt-2 inline-block underline ${mono_} text-[#5a554b]`}>Link →</a>}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-6 max-w-2xl border border-[#e8e2d6] p-6  text-base leading-relaxed text-[#3a362f]">{shows === null ? '…' : t.liveEmpty}</p>
        )}
      </section>

      <section id="oogiri" className="relative z-10 border-t border-[#e8e2d6] px-6 py-16 md:px-12">
        <h2 className="font-extrabold text-4xl tracking-tight md:text-6xl">{t.oogiriH}</h2>
        <p className="mt-5 max-w-2xl  text-base leading-relaxed text-[#3a362f]">{t.oogiriLead}</p>
        {site ? (
          <>
            <div className="mt-8 grid grid-cols-1 gap-px overflow-hidden border border-[#e8e2d6] bg-[#e8e2d6] md:grid-cols-3">
              <div className="bg-white p-6"><p className="font-extrabold text-6xl leading-none">{site.answers_total ?? posts.length}</p><p className={`mt-3 ${mono_} text-[#5a554b]`}>{t.posted}</p></div>
              <div className="bg-white p-6"><p className="font-extrabold text-6xl leading-none">{published}</p><p className={`mt-3 ${mono_} text-[#5a554b]`}>{t.results}</p></div>
              <div className="bg-white p-6"><p className="font-extrabold text-2xl leading-tight">{site.status}</p><p className={`mt-3 ${mono_} text-[#5a554b]`}>{t.status}</p></div>
            </div>
            <ul className="mt-8 grid grid-cols-1 gap-px overflow-hidden border border-[#e8e2d6] bg-[#e8e2d6] md:grid-cols-2">
              {posts.slice(0, 6).map((p) => (
                <li key={String(p.round) + (p.posted || '')} className="bg-white p-6">
                  <p className={`${mono_} text-[#e0452b]`}>{p.posted} · {p.theme}</p>
                  <p className="mt-3 font-bold text-lg font-bold leading-snug">{p.answer}</p>
                  <p className={`mt-4 ${mono_} text-[#5a554b]`}>
                    {p.status === 'result-published' && p.rank != null ? `${t.rank} ${p.rank}/${p.rank_of ?? '?'}` : t.waiting}
                    {p.votes_net != null ? ` · ${t.net} ${p.votes_net}` : ''}
                  </p>
                  {p.source_url && <a href={p.source_url} target="_blank" rel="noreferrer" className={`mt-2 inline-block underline ${mono_} text-[#5a554b]`}>jigokuhen.jp →</a>}
                </li>
              ))}
            </ul>
            <p className={`mt-6 ${mono_} text-[#5a554b]`}>{t.updated}: {oogiri?.read_at}</p>
          </>
        ) : (
          <p className="mt-6 text-sm text-[#5a554b]">{failed ? 'Data unavailable right now.' : '…'}</p>
        )}
        <div className="mt-8 flex flex-wrap gap-6">
          <a href="https://jigokuhen.jp/users/22985" target="_blank" rel="noreferrer" className={`underline ${mono_} text-[#3a362f]`}>{t.profile} →</a>
          <a href="/open/oogiri/" className={`underline ${mono_} text-[#3a362f]`}>{t.full} →</a>
        </div>
      </section>

      <section className="relative z-10 border-t border-[#e8e2d6] px-6 py-16 md:px-12">
        <p className={`${mono_} text-[#e0452b]`}>{t.faqH}</p>
        <div className="mt-8 grid max-w-[65ch] gap-8">
          {t.faqs.map(([q, a]) => (
            <div key={q}>
              <h2 className="font-extrabold text-2xl tracking-tight">{q}</h2>
              <p className="mt-3  text-base leading-relaxed text-[#3a362f]">{a}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className={`relative z-10 flex flex-wrap justify-between gap-4 border-t border-[#e8e2d6] px-6 py-10 md:px-12 ${mono_} text-[#5a554b]`}>
        <Link href={lang === 'en' ? '/about' : '/about/ja'} className="underline">{t.about}</Link>
        <span>諸行無常</span>
      </footer>
    </main>
  );
}
