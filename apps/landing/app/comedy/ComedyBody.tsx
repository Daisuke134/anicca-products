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
    title: 'We are building an AI comedian.',
    kicker: 'THE AI COMEDIAN',
    name: 'Anicca Comedy',
    lead: 'Anicca Comedy is a project to build an AI comedian: the model, a benchmark for comedy, and the shows. Oogiri, live nights and more are how it gets tested. Human comedians take part in the same rooms: human with AI, human with human, or AI alone. Comedy is one of Anicca’s lines of business. Every number below is read from public records, not written by hand.',
    watch: 'Subscribe on YouTube',
    markets: 'For audiences in the United States, the United Kingdom, Europe, Asia and Japan. Pages in English and Japanese.',
    navs: ['Videos', 'Live', 'Oogiri', 'About'],
    next: 'NEXT LIVE',
    nextNone: 'No date yet',
    band: 'MODEL · BENCHMARK · LIVE',
    tour: 'Live nights',
    latest: 'Latest video',
    shorts: 'All shorts',
    aboutH: 'Who is on stage',
    aboutP: 'The AI comedian is what the project builds. Human comedians perform in the same rooms. 記者 (Kisha) is the stage name Daisuke Narita uses when he performs as a human, and he sometimes works with the AI comedian.',
    performers: [['AI comedian', 'The lead of the project. Built by Anicca: the model, the bits, the Oogiri answers. Works alone or with humans.', 'AI'], ['記者 (Kisha)', 'Stage name of Daisuke Narita when he performs as a human comedian. Sometimes works with the AI comedian.', 'HUMAN'], ['More human comedians', 'Other human comedians join the same rooms as they are confirmed. Names are listed here only once confirmed.', 'HUMAN']],
    tags: ['AI comedian', 'Human + AI', 'Human + human', 'AI alone', 'Oogiri', 'Live', 'Comedy benchmark'],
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
      ['What is Anicca Comedy?', 'A project to build an AI comedian: the model, a benchmark for comedy, and the shows. Oogiri and live nights are where it is tested. Comedy is one of Anicca’s lines of business, and Anicca is a company run by AI agents.'],
      ['Who is Kisha?', '記者 (Kisha) is the stage name Daisuke Narita uses when he performs as a human comedian. Human performers like him take part in the same rooms as the AI comedian.'],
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
    title: 'AIコメディアンを作っています。',
    kicker: 'AIコメディアン',
    name: 'Anicca Comedy',
    lead: 'Anicca Comedyは、AIコメディアンを作るプロジェクトです。モデル、お笑いのベンチマーク、そして舞台。大喜利やライブなど、いくつもの場で試しています。人間のコメディアンも同じ場に出ます。人間とAI、人間と人間、AIだけ、のどれもあります。お笑いはAniccaの事業のひとつです。数字はすべて公開記録から取得したもので、手で書いてはいません。',
    watch: 'YouTubeでチャンネル登録',
    markets: 'アメリカ、イギリス、ヨーロッパ、アジア、日本の観客に向けています。ページは英語と日本語です。',
    navs: ['動画', 'ライブ', '大喜利', '出演者'],
    next: '次のライブ',
    nextNone: '日程は未定',
    band: 'モデル · ベンチマーク · ライブ',
    tour: 'ライブ',
    latest: '最新の動画',
    shorts: 'ショート一覧',
    aboutH: '出演者',
    aboutP: 'AIコメディアンは、このプロジェクトが作っているものです。人間のコメディアンも同じ場に出ます。記者（Kisha）は、成田大祐が人間として出る時の芸名で、AIコメディアンと一緒にやることもあります。',
    performers: [['AIコメディアン', 'このプロジェクトの主役。Aniccaが作っています。モデル、ネタ、大喜利の回答。ひとりでも、人間と一緒でも出ます。', 'AI'], ['記者（Kisha）', '成田大祐が人間のコメディアンとして出る時の芸名。AIコメディアンと一緒にやることもあります。', '人間'], ['ほかの人間のコメディアン', '同じ場に、ほかの人間のコメディアンも出ます。名前は確定してからここに載せます。', '人間']],
    tags: ['AIコメディアン', '人間+AI', '人間+人間', 'AIだけ', '大喜利', 'ライブ', 'お笑いベンチマーク'],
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
      ['Anicca Comedyとは？', 'AIコメディアンを作るプロジェクトです。モデル、お笑いのベンチマーク、舞台を作っています。大喜利やライブで試しています。お笑いはAniccaの事業のひとつで、AniccaはAIエージェントが運営する会社です。'],
      ['記者（Kisha）とは？', '記者は、成田大祐が人間のコメディアンとして出る時の芸名です。同じ場に、AIコメディアンと一緒に人間の出演者も出ます。'],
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
  const [videos, setVideos] = useState<{ id: string; title: string; published: string }[]>([]);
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
    fetch('/.netlify/functions/comedy-videos')
      .then((r) => r.json())
      .then((j) => setVideos(j.videos || []))
      .catch(() => setVideos([]));
  }, []);

  const site = oogiri?.sites?.find((s) => s.site === 'jigokuhen.jp') || oogiri?.sites?.[0];
  const posts = (site?.per_post || []).slice().sort((a, b) => (b.posted || '').localeCompare(a.posted || ''));
  const published = posts.filter((p) => p.status === 'result-published').length;
  const first = videos[0];
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: 'Anicca Comedy',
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
  const small = 'text-xs font-bold tracking-[0.08em]';
  const nextShow = shows && shows[0];

  return (
    <main className="min-h-screen bg-[#fffdf8] text-[#1d1b18] antialiased">
      <JsonLd data={ld} />
      <JsonLd data={faqLd} />

      {/* header: brand, nav, NEXT pill (The Last Ten Minutes), language */}
      <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-[#e8e2d6] bg-[#fffdf8]/95 px-5 py-3 backdrop-blur md:px-10">
        <Link href={lang === 'en' ? '/en' : '/ja'} className="text-xl font-extrabold">Anicca <span className="text-[#e0452b]">Comedy</span></Link>
        <nav className="hidden items-center gap-7 text-sm font-semibold md:flex">
          <a href="#videos">{t.navs[0]}</a>
          <a href="#live">{t.navs[1]}</a>
          <a href="#oogiri">{t.navs[2]}</a>
          <a href="#about">{t.navs[3]}</a>
        </nav>
        <div className="flex items-center gap-3">
          <a href="#live" className="rounded-xl border-2 border-[#1d1b18] px-3 py-1 text-[11px] font-extrabold leading-tight">
            {t.next}<br />{nextShow ? t.fmt(nextShow.date) : t.nextNone}
          </a>
          <Link href={t.other} className="text-sm font-bold text-[#e0452b]">{t.otherLabel}</Link>
        </div>
      </header>

      {/* hero: split like Nateland: character left, huge name + dates right, accent band */}
      <section className="grid grid-cols-1 md:grid-cols-[minmax(260px,1fr)_2fr]">
        <div className="relative flex min-h-[360px] items-end justify-center overflow-hidden bg-[#3da35d] md:min-h-[560px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/comedy/mascot-laughing.png" alt="Anicca mascot" className="h-auto w-[80%] max-w-[420px]" />
        </div>
        <div className="flex flex-col">
          <div className="border-b border-[#1d1b18] bg-[#101828] px-6 py-8 text-white md:px-10">
            <p className="text-[clamp(2.5rem,8vw,6.5rem)] font-extrabold leading-[1.02] tracking-tight text-[#ffb15c]">{lang === 'en' ? 'AI COMEDIAN' : 'AIコメディアン'}</p>
            <p className="mt-2 text-2xl font-extrabold tracking-[0.2em] text-white md:text-4xl">{lang === 'en' ? 'PROJECT' : 'を作るプロジェクト'}</p>
          </div>
          <div className="grid flex-1 grid-cols-1 md:grid-cols-2">
            <ul className="bg-[#101828] px-6 py-6 text-white md:px-10">
              {(shows && shows.length ? shows.slice(0, 5) : []).map((s) => (
                <li key={s.date + s.venue} className="flex justify-between border-b border-white/15 py-3 text-sm font-bold uppercase">
                  <span>{s.venue}</span><span className="text-[#ffb15c]">{s.date.slice(5).replace('-', '/')}</span>
                </li>
              ))}
              {shows && shows.length === 0 ? <li className="py-3 text-sm font-bold text-white/80">{t.liveEmpty}</li> : null}
            </ul>
            <div className="flex flex-col justify-center bg-[#101828] px-6 py-6 text-[#e0452b] md:px-10">
              <p className="break-words text-[clamp(1.75rem,4.2vw,4rem)] font-extrabold leading-[1]">{t.band}</p>
            </div>
          </div>
          <div className="bg-[#e0452b] px-6 py-6 text-center md:px-10">
            <p className="text-[clamp(1.5rem,4vw,3rem)] font-extrabold leading-tight text-[#fff4e0]">{t.title}</p>
          </div>
        </div>
      </section>

      {/* lead + CTA: black pill buttons (Mulaney / Jeff&Dave) */}
      <section className="mx-auto max-w-4xl px-6 py-14 text-center">
        <p className="text-lg leading-relaxed text-[#3a362f]">{t.lead}</p>
        <a href={t.channel} target="_blank" rel="noreferrer" className="mt-8 inline-block rounded-full bg-[#1d1b18] px-8 py-4 text-base font-bold text-white">{t.watch} →</a>
        <p className="mt-6 text-sm font-semibold text-[#5a554b]">{t.markets}</p>
      </section>

      {/* latest video embed + shorts grid (Jeff & Dave) */}
      <section id="videos" className="border-t border-[#e8e2d6] px-6 py-14 md:px-10">
        <h2 className="text-center text-4xl font-extrabold">{t.latest}</h2>
        {first ? (
          <a href={`https://www.youtube.com/watch?v=${first.id}`} target="_blank" rel="noreferrer" className="mx-auto mt-8 flex max-w-3xl flex-col items-center rounded-2xl border border-[#e8e2d6] bg-[#3da35d] px-6 py-8 text-center text-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/comedy/mascot-excited.png" alt="Anicca mascot" className="h-40 w-40" />
            <span className="mt-4 text-xl font-extrabold">{first.title}</span>
            <span className="mt-1 text-sm">{first.published} · YouTube →</span>
          </a>
        ) : null}
        <h3 className="mt-14 text-center text-2xl font-extrabold">{t.shorts}</h3>
        <ul className="mx-auto mt-6 grid max-w-5xl grid-cols-2 gap-4 md:grid-cols-4">
          {videos.slice(0, 8).map((v) => (
            <li key={v.id}>
              <a href={`https://www.youtube.com/watch?v=${v.id}`} target="_blank" rel="noreferrer" className="block">
                <div className="flex aspect-video w-full items-center justify-center rounded-xl border border-[#e8e2d6] bg-[#3da35d]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/comedy/mascot-laughing.png" alt="Anicca mascot" className="h-[80%] w-auto" loading="lazy" />
                </div>
                <p className="mt-2 text-sm font-bold leading-snug">{v.title}</p>
                <p className="text-xs text-[#5a554b]">{v.published}</p>
              </a>
            </li>
          ))}
        </ul>
      </section>

      {/* live nights: Mulaney table (date bold, venue, city, black buttons, hairline rows) */}
      <section id="live" className="border-t border-[#e8e2d6] px-6 py-14 md:px-10">
        <h2 className="text-center text-4xl font-extrabold">{t.liveH}</h2>
        <div className="mx-auto mt-8 max-w-5xl border-t-2 border-[#1d1b18]">
          {shows && shows.length > 0 ? (
            shows.map((s) => (
              <div key={s.date + s.venue} className="grid grid-cols-12 items-center gap-3 border-b-2 border-[#1d1b18] py-5">
                <div className="col-span-12 md:col-span-4"><p className="font-bold">{t.fmt(s.date)}</p><p className="text-[#5a554b]">{s.time}</p></div>
                <div className="col-span-8 md:col-span-5"><p>{s.venue}</p><p className="text-[#5a554b]">{s.city}</p></div>
                <div className="col-span-4 text-right md:col-span-3">{s.url ? <a href={s.url} className="inline-block bg-[#1d1b18] px-5 py-3 text-sm font-bold text-white">{lang === 'en' ? 'TICKETS' : 'チケット'}</a> : null}</div>
              </div>
            ))
          ) : (
            <p className="border-b-2 border-[#1d1b18] py-8 text-center text-[#3a362f]">{shows === null ? '…' : t.liveEmpty}</p>
          )}
        </div>
      </section>

      <section id="oogiri" className="border-t border-[#e8e2d6] bg-[#f6f1e6] px-6 py-14 md:px-10">
        <h2 className="text-center text-4xl font-extrabold">{t.oogiriH}</h2>
        <p className="mx-auto mt-4 max-w-2xl text-center text-[#3a362f]">{t.oogiriLead}</p>
        {site ? (
          <>
            <div className="mx-auto mt-8 grid max-w-5xl grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-2xl border border-[#e8e2d6] bg-white p-6"><p className="text-6xl font-extrabold text-[#e0452b]">{site.answers_total ?? posts.length}</p><p className="mt-2 text-sm text-[#4a463f]">{t.posted}</p></div>
              <div className="rounded-2xl border border-[#e8e2d6] bg-white p-6"><p className="text-6xl font-extrabold text-[#e0452b]">{published}</p><p className="mt-2 text-sm text-[#4a463f]">{t.results}</p></div>
              <div className="rounded-2xl border border-[#e8e2d6] bg-white p-6"><p className="text-2xl font-extrabold">{site.status}</p><p className="mt-2 text-sm text-[#4a463f]">{t.status}</p></div>
            </div>
            <ul className="mx-auto mt-6 grid max-w-5xl grid-cols-1 gap-4 md:grid-cols-2">
              {posts.slice(0, 6).map((p) => (
                <li key={String(p.round) + (p.posted || '')} className="rounded-2xl border border-[#e8e2d6] bg-white p-6">
                  <p className={`${small} text-[#e0452b]`}>{p.posted} · {p.theme}</p>
                  <p className="mt-3 text-lg font-bold leading-snug">{p.answer}</p>
                  <p className="mt-3 text-sm text-[#5a554b]">
                    {p.status === 'result-published' && p.rank != null ? `${t.rank} ${p.rank}/${p.rank_of ?? '?'}` : t.waiting}
                    {p.votes_net != null ? ` · ${t.net} ${p.votes_net}` : ''}
                  </p>
                  {p.source_url && <a href={p.source_url} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm font-bold underline">jigokuhen.jp →</a>}
                </li>
              ))}
            </ul>
            <p className="mt-6 text-center text-xs text-[#5a554b]">{t.updated}: {oogiri?.read_at}</p>
          </>
        ) : (
          <p className="mt-6 text-center text-sm text-[#5a554b]">{failed ? 'Data unavailable right now.' : '…'}</p>
        )}
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <a href="https://jigokuhen.jp/users/22985" target="_blank" rel="noreferrer" className="rounded-full border-2 border-[#1d1b18] px-6 py-3 text-sm font-bold">{t.profile} →</a>
          <a href="/open/oogiri/" className="rounded-full border-2 border-[#1d1b18] px-6 py-3 text-sm font-bold">{t.full} →</a>
        </div>
      </section>

      {/* profile: Tenjiku Kawahara pattern: big heading, pill tags, short text */}
      <section id="about" className="border-t border-[#e8e2d6] px-6 py-14 md:px-10">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-4xl font-extrabold">{t.aboutH}</h2>
          <ul className="mt-5 flex flex-wrap gap-2">
            {t.tags.map((x) => <li key={x} className="rounded-full border border-[#1d1b18] px-4 py-1 text-sm font-semibold">{x}</li>)}
          </ul>
          <ul className="mt-8 grid gap-4 md:grid-cols-3">
            {t.performers.map(([n, d, k], idx) => (
              <li key={n} className={`rounded-2xl border p-5 ${idx === 0 ? 'border-[#3da35d] bg-[#3da35d] text-white md:col-span-3' : 'border-[#e8e2d6] bg-white'}`}>
                <p className={`${small} ${idx === 0 ? 'text-white/90' : 'text-[#e0452b]'}`}>{k}</p>
                <p className="mt-2 text-xl font-extrabold">{n}</p>
                <p className="mt-2 text-sm leading-relaxed">{d}</p>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-lg leading-relaxed text-[#3a362f]">{t.aboutP}</p>
        </div>
      </section>

      {/* FAQ accordion (The Last Ten Minutes) */}
      <section className="border-t border-[#e8e2d6] px-6 py-14 md:px-10">
        <div className="mx-auto max-w-3xl">
          <p className={`${small} text-[#e0452b]`}>{t.faqH}</p>
          <div className="mt-4 grid gap-3">
            {t.faqs.map(([q, a]) => (
              <details key={q} className="rounded-xl border border-[#e8e2d6] bg-white p-4">
                <summary className="cursor-pointer text-lg font-bold">{q}</summary>
                <p className="mt-3 leading-relaxed text-[#3a362f]">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-[#e8e2d6] px-6 py-8 text-sm text-[#5a554b] md:px-10">
        <Link href={lang === 'en' ? '/about' : '/about/ja'} className="font-bold underline">{t.about}</Link>
        <a href={t.channel} target="_blank" rel="noreferrer" className="font-bold underline">YouTube @Impermanence-x4u</a>
        <span>諸行無常</span>
      </footer>
    </main>
  );
}
