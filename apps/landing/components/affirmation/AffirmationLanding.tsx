'use client';

/* eslint-disable react/no-unescaped-entities */
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { withIncomingCampaign, withLocaleCampaignQuery } from '@/lib/affirmation-campaign';

type Locale = 'en' | 'ja';

const APP_STORE_URL_US =
  'https://apps.apple.com/us/app/daily-affirmations-anicca/id6755129214?pt=93486075&ct=affirmation_landing_en&mt=8';
const APP_STORE_URL_JP =
  'https://apps.apple.com/jp/app/id6755129214?pt=93486075&ct=affirmation_landing_ja&mt=8';

type Copy = {
  navBack: string;
  navLang: string;
  heroLine1: React.ReactNode;
  heroLine2: React.ReactNode;
  heroSub: string;
  ctaPrimary: string;
  platform: string;
  platformMeta: string;
  badges: string[];
  proofRow: string;

  storyEyebrow: string;
  storyHeading: React.ReactNode;
  storyBody: string;

  showcaseEyebrow: string;
  showcaseHeading: React.ReactNode;
  showcase: { title: string; body: string; img: string }[];

  pricingEyebrow: string;
  pricingHeading: React.ReactNode;
  free: { name: string; price: string; bullets: string[] };
  pro: { name: string; price: string; sub: string; bullets: string[]; cta: string };

  faqEyebrow: string;
  faqHeading: React.ReactNode;
  faq: { q: string; a: string }[];

  closeEyebrow: string;
  closeLine: React.ReactNode;
  closeBody: string;
  closeCta: string;
  closeMeta: string;
  closeBack: string;
};

const COPY: Record<Locale, Copy> = {
  en: {
    navBack: '← Anicca',
    navLang: 'JA',
    heroLine1: (
      <>
        Learn to let go,
      </>
    ),
    heroLine2: <em className="not-italic text-mist">one teaching a day.</em>,
    heroSub:
      'An affirmation gives you a line to repeat. Anicca gives you one small thing to practice. An AI elder, speaking from Buddhist teachings, hands you what fits the hour.',
    ctaPrimary: 'Download on the App Store',
    platform: 'iPhone',
    platformMeta: 'Free download',
    badges: ['Short talks', 'Awareness bells', 'Sits from 1 minute', 'Good deeds', 'Five precepts'],
    proofRow: 'Morning: a talk · Midday: a bell · Night: a quiet look back',

    storyEyebrow: 'Why not another affirmation',
    storyHeading: (
      <>
        You do not have to<br />
        <em className="text-mist">feel positive.</em>
      </>
    ),
    storyBody:
      'On a hard day, “I am enough” can be difficult to believe. Buddhist practice starts somewhere else: notice the thought, feel one breath, and see that this too is changing.',

    showcaseEyebrow: 'In the app today',
    showcaseHeading: <>Three small practices</>,
    showcase: [
      {
        title: 'Hear a short talk',
        body: 'One story at a time, spoken and written.',
        img: '/home/app-1130-en-1.webp',
      },
      {
        title: 'Let a bell bring you back',
        body: 'A short word during your day asks if you are aware right now.',
        img: '/home/app-1130-en-2.webp',
      },
      {
        title: 'Sit for one minute',
        body: 'The elder sits with you. A bell rings at the start and the end. Your first practice of the day adds a drop to your water jar.',
        img: '/home/app-1130-en-3.webp',
      },
    ],

    pricingEyebrow: 'Price',
    pricingHeading: <>Start free.</>,
    free: {
      name: 'Free',
      price: '$0',
      bullets: ['Sits of up to 15 minutes', 'Talks and awareness bells', 'Good deeds, five precepts and your records'],
    },
    pro: {
      name: 'Anicca Pro',
      price: '$59.99/year',
      sub: 'US price, or $14.99 a month',
      bullets: ['Longer sits, up to 60 minutes', 'Your local price is shown before you pay'],
      cta: 'Get Anicca',
    },

    faqEyebrow: 'Questions',
    faqHeading: <>Before you download</>,
    faq: [
      { q: "What is Anicca?", a: "Anicca is an iPhone app with an AI elder who speaks from Theravada Buddhist teachings. The elder hands you one practice that fits the hour: a short talk in the morning, an awareness bell during the day, a look back at the five precepts at night. You do not have to choose what to do. It is a self-care app, not medical treatment." },
      { q: "Is Anicca an affirmation app?", a: "No. An affirmation app gives you a line to repeat. Anicca asks you to notice what is happening, then do one small practice. If you want a large library of affirmations, an app made for that will suit you better." },
      { q: "What can I do for free?", a: "Sits of up to 15 minutes, talks, awareness bells, good deeds, the five precepts and your practice records are free. Longer sits are part of Anicca Pro." },
      { q: "How much is Anicca Pro?", a: "In the US, Anicca Pro is $59.99 a year or $14.99 a month. Prices differ by country. The purchase screen shows your price and renewal terms before you pay." },
      { q: "How long is the first sit?", a: "A sit can be as short as one minute. A bell rings at the start and the end, even with the screen off." },
      { q: "Who is the elder?", a: "The elder is an AI character, and the voice is made with AI. The elder is not a real monk." },
      { q: "What does Anicca mean?", a: "Anicca is the Pāli word for impermanence. Everything changes, including the feeling you are in right now." },
      { q: "Which iPhones work with Anicca?", a: "Any iPhone with iOS 16.6 or later." },
    ],

    closeEyebrow: 'Anicca means impermanence',
    closeLine: <>This feeling is passing too.</>,
    closeBody: 'The elder is waiting with one breath.',
    closeCta: 'Download on the App Store',
    closeMeta: 'iPhone · Free download',
    closeBack: '← Anicca home',
  },
  ja: {
    navBack: '← アニッチャ',
    navLang: 'EN',
    heroLine1: <>手放す練習を、</>,
    heroLine2: <em className="not-italic text-mist">長老と毎日。</em>,
    heroSub:
      'アファメーションは、くり返す言葉をくれます。アニッチャは、小さな修行をひとつ渡します。仏教の教えをもとに話すAIの長老が、その時間に合うものを選びます。',
    ctaPrimary: 'App Storeでダウンロード',
    platform: 'iPhone',
    platformMeta: 'ダウンロード無料',
    badges: ['短い説法', '気づきの鐘', '1分からの瞑想', '善いこと', '五戒'],
    proofRow: '朝は説法 · 昼は鐘 · 夜は一日の振り返り',

    storyEyebrow: 'アファメーションとのちがい',
    storyHeading: (
      <>
        前向きに<br />
        <em className="text-mist">ならなくていい。</em>
      </>
    ),
    storyBody:
      'つらい日に「わたしは大丈夫」と言っても、信じられないことがあります。仏教の修行は、別の所から始まります。考えに気づく。ひと息を感じる。これも変わっていくと知る。',

    showcaseEyebrow: 'いまのアプリ',
    showcaseHeading: <>小さな修行を、3つ</>,
    showcase: [
      {
        title: '短い説法を聞く',
        body: '物語をひとつ。声と文字で届きます。',
        img: '/home/app-1130-ja-1.webp',
      },
      {
        title: '鐘で、ふと我に返る',
        body: '昼に短い声かけが届き、「いま、気づいているかな」とたずねます。',
        img: '/home/app-1130-ja-2.webp',
      },
      {
        title: '1分だけ、座る',
        body: '長老がいっしょに座ります。始まりと終わりに鐘が鳴ります。その日最初の修行で、水がめに一滴たまります。',
        img: '/home/app-1130-ja-3.webp',
      },
    ],

    pricingEyebrow: '料金',
    pricingHeading: <>無料で始める</>,
    free: {
      name: '無料',
      price: '0円',
      bullets: ['一回15分までの瞑想', '説法と気づきの鐘', '善いこと、五戒、修行の記録'],
    },
    pro: {
      name: 'Anicca Pro',
      price: '年6,000円',
      sub: '日本の料金。月1,500円もあります',
      bullets: ['60分までの長い瞑想', '支払う前に、画面で料金を確認できます'],
      cta: 'アニッチャを入れる',
    },

    faqEyebrow: '質問',
    faqHeading: <>入れる前に</>,
    faq: [
      { q: "アニッチャとは？", a: "テーラワーダ仏教の教えをもとに話すAIの長老がいる、iPhoneアプリです。朝は短い説法、昼は気づきの鐘、夜は五戒の振り返り。その時間に合うものを、長老がひとつ渡します。何をするか選ばなくて大丈夫です。医療ではなく、セルフケアのアプリです。" },
      { q: "アファメーションのアプリですか？", a: "いいえ。アファメーションのアプリは、くり返す言葉をくれます。アニッチャは、いま起きていることに気づいて、小さな修行をひとつするアプリです。言葉をたくさん読みたい方には、アファメーション専用のアプリが合います。" },
      { q: "無料で何ができますか？", a: "一回15分までの瞑想、説法、気づきの鐘、善いこと、五戒、修行の記録が無料です。もっと長い瞑想はAnicca Proに入っています。" },
      { q: "Anicca Proの料金は？", a: "日本では年6,000円、または月1,500円です。国によって変わります。支払う前の画面に、料金と更新の条件が出ます。" },
      { q: "最初の瞑想は何分ですか？", a: "1分からです。始まりと終わりに鐘が鳴ります。画面を消しても続きます。" },
      { q: "長老はだれですか？", a: "AIのキャラクターです。声もAIが作っています。本物のお坊さんではありません。" },
      { q: "アニッチャの意味は？", a: "パーリ語で「無常」、すべては変わっていくという意味です。いまの気持ちも、そのひとつです。" },
      { q: "どのiPhoneで使えますか？", a: "iOS 16.6以降のiPhoneで使えます。" },
    ],

    closeEyebrow: 'アニッチャは「無常」という意味です',
    closeLine: <>この気持ちも、<br />過ぎていく。</>,
    closeBody: '長老が、ひと息、待っています。',
    closeCta: 'App Storeでダウンロード',
    closeMeta: 'iPhone · ダウンロード無料',
    closeBack: '← アニッチャのホーム',
  },
};

const SOFT_HEADING = '"opsz" 144, "SOFT" 100';
const SOFT_QUOTE = '"opsz" 96, "SOFT" 80';
const SOFT_BIG_NUM = '"opsz" 144';

export default function AffirmationLanding({ locale }: { locale: Locale }) {
  const [incomingCt, setIncomingCt] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const ct = new URLSearchParams(window.location.search).get('ct');
    if (ct) setIncomingCt(ct);
  }, []);

  const t = COPY[locale];
  const otherLocale = locale === 'en' ? 'ja' : 'en';
  const baseOtherPath = otherLocale === 'en' ? '/affirmation-app' : '/affirmation-app/ja';
  const otherPath = withLocaleCampaignQuery(baseOtherPath, incomingCt);
  const baseAppStoreUrl = locale === 'ja' ? APP_STORE_URL_JP : APP_STORE_URL_US;
  const appStoreUrl = withIncomingCampaign(baseAppStoreUrl, incomingCt);
  const badgeSrc = locale === 'en' ? '/app-store-badge-en.svg' : '/app-store-badge-ja.svg';
  const fontClass = locale === 'ja' ? 'font-serif-jp' : 'font-soft';

  return (
    <div lang={locale} className={fontClass}>
      <div className="relative min-h-dvh bg-[#fdf7ee] text-ink">
        {/* Mini-nav */}
        <header className="sticky top-0 z-40 border-b border-ink/5 bg-[#fdf7ee]/80 backdrop-blur">
          <div className="mx-auto flex h-12 max-w-6xl items-center justify-between px-5">
            <Link
              href="/"
              className="font-mono-ui text-[11px] uppercase tracking-[0.22em] text-mist hover:text-ink"
            >
              {t.navBack}
            </Link>
            <p className="font-soft text-[14px] italic text-ink">anicca</p>
            <Link
              href={otherPath}
              className="font-mono-ui text-[11px] uppercase tracking-[0.22em] text-mist hover:text-ink"
            >
              {t.navLang}
            </Link>
          </div>
        </header>

        {/* HERO */}
        <section className="relative overflow-hidden">
          <div
            aria-hidden
            className="absolute inset-x-0 top-0 -z-0 h-[120%]"
            style={{
              background:
                'radial-gradient(ellipse at 75% 0%, rgba(244, 196, 138, 0.55) 0%, rgba(247, 222, 196, 0.30) 25%, transparent 55%), radial-gradient(ellipse at 10% 30%, rgba(204, 178, 220, 0.18) 0%, transparent 45%)',
            }}
          />

          <div className="relative mx-auto grid min-h-[88dvh] max-w-6xl grid-cols-12 items-center gap-x-6 gap-y-12 px-5 py-16 md:py-24">
            <div className="col-span-12 md:col-span-7">

              <h1
                className={`mt-7 font-soft tracking-[-0.04em] text-ink ${locale === 'ja' ? 'text-[32px] leading-[1.2] sm:text-[44px] md:text-[48px]' : 'text-[64px] leading-[0.92] sm:text-[88px] md:text-[112px]'}`}
                style={{ fontVariationSettings: SOFT_HEADING }}
              >
                {t.heroLine1}{' '}
                <span className="block">{t.heroLine2}</span>
              </h1>

              <p className="mt-9 max-w-xl text-[18px] leading-[1.6] text-ink-soft sm:text-[20px]">
                {t.heroSub}
              </p>

              <div className="mt-10 flex flex-wrap items-center gap-x-5 gap-y-4">
                <a href={appStoreUrl} target="_blank" rel="noopener noreferrer">
                  <Image
                    src={badgeSrc}
                    alt={t.ctaPrimary}
                    width={168}
                    height={56}
                    className="h-14 w-auto"
                  />
                </a>
                <div className="flex items-center gap-2">
                  <span
                    className="font-soft text-[22px] italic text-ink"
                    style={{ fontVariationSettings: '"opsz" 96' }}
                  >
                    {t.platform}
                  </span>
                  <span className="font-mono-ui text-[10px] uppercase tracking-[0.2em] text-mist">
                    {t.platformMeta}
                  </span>
                </div>
              </div>

              <ul className="mt-7 flex flex-wrap gap-x-3 gap-y-2 font-mono-ui text-[10px] uppercase tracking-[0.2em] text-mist">
                {t.badges.map((b) => (
                  <li key={b} className="rounded-full border border-ink/15 px-3 py-1.5">
                    {b}
                  </li>
                ))}
              </ul>
            </div>

            <div className="col-span-12 flex justify-center md:col-span-5 md:justify-end">
              <div className="relative">
                <Image
                  src={t.showcase[0].img}
                  alt={t.showcase[0].title}
                  width={280}
                  height={607}
                  priority
                  className="h-auto w-[280px] rounded-3xl border border-ink/10"
                />
              </div>
            </div>
          </div>

          <div className="mx-auto max-w-6xl border-t border-ink/10 px-5 py-5">
            <p className="text-center font-mono-ui text-[10px] uppercase tracking-[0.28em] text-mist">
              {t.proofRow}
            </p>
          </div>
        </section>

        {/* STORY */}
        <section className="relative px-5 py-28 sm:py-36">
          <div className="mx-auto grid max-w-6xl grid-cols-12 gap-x-6 gap-y-10">
            <div className="col-span-12 md:col-span-4">
              <p className="font-mono-ui text-[10px] uppercase tracking-[0.28em] text-mist">
                {t.storyEyebrow}
              </p>
            </div>
            <div className="col-span-12 md:col-span-8">
              <h2
                className="font-soft text-[42px] leading-[1.05] tracking-[-0.02em] text-ink sm:text-[56px]"
                style={{ fontVariationSettings: SOFT_HEADING }}
              >
                {t.storyHeading}
              </h2>
              <p className="mt-8 max-w-2xl text-[19px] leading-[1.65] text-ink-soft sm:text-[21px]">
                {t.storyBody}
              </p>
            </div>
          </div>
        </section>

        {/* SHOWCASE */}
        <section className="relative px-5 py-28 sm:py-36">
          <div className="mx-auto max-w-6xl">
            <div className="grid grid-cols-12 gap-x-6 gap-y-10">
              <div className="col-span-12 md:col-span-4">
                <p className="font-mono-ui text-[10px] uppercase tracking-[0.28em] text-mist">
                  {t.showcaseEyebrow}
                </p>
                <h2
                  className="mt-3 font-soft text-[40px] leading-[1.05] tracking-[-0.02em] text-ink sm:text-[52px]"
                  style={{ fontVariationSettings: SOFT_HEADING }}
                >
                  {t.showcaseHeading}
                </h2>
              </div>
              <div className="col-span-12 md:col-span-8" />
            </div>

            <div className="mt-16 grid grid-cols-1 gap-12 sm:grid-cols-3">
              {t.showcase.map((s, i) => (
                <div key={s.title} className="flex flex-col items-center text-center">
                  <Image
                    src={s.img}
                    alt={s.title}
                    width={220}
                    height={477}
                    className={`h-auto w-[220px] rounded-3xl border border-ink/10 ${i === 0 ? 'hidden sm:block' : ''}`}
                  />
                  <p className="mt-7 font-mono-ui text-[11px] uppercase tracking-[0.22em] text-mist">
                    {String(i + 1).padStart(2, '0')}
                  </p>
                  <h3
                    className="mt-2 font-soft text-[24px] italic text-ink"
                    style={{ fontVariationSettings: '"opsz" 96' }}
                  >
                    {s.title}
                  </h3>
                  <p className="mt-3 max-w-xs text-[15px] leading-[1.6] text-ink-soft">
                    {s.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* PRICING */}
        <section className="relative bg-[#f6ecdc] px-5 py-28 sm:py-36">
          <div className="mx-auto max-w-6xl">
            <div className="grid grid-cols-12 gap-x-6 gap-y-10">
              <div className="col-span-12 md:col-span-4">
                <p className="font-mono-ui text-[10px] uppercase tracking-[0.28em] text-mist">
                  {t.pricingEyebrow}
                </p>
                <h2
                  className="mt-3 font-soft text-[40px] leading-[1.05] tracking-[-0.02em] text-ink sm:text-[52px]"
                  style={{ fontVariationSettings: SOFT_HEADING }}
                >
                  {t.pricingHeading}
                </h2>
              </div>
              <div className="col-span-12 grid gap-5 md:col-span-8 md:grid-cols-2">
                <div className="rounded-3xl border border-ink/10 bg-white/60 p-7 backdrop-blur">
                  <p className="font-mono-ui text-[10px] uppercase tracking-[0.22em] text-mist">
                    {t.free.name}
                  </p>
                  <p
                    className="mt-4 font-soft text-[42px] tracking-tight text-ink"
                    style={{ fontVariationSettings: SOFT_BIG_NUM }}
                  >
                    {t.free.price}
                  </p>
                  <ul className="mt-6 space-y-2.5 text-[14px] text-ink-soft">
                    {t.free.bullets.map((b) => (
                      <li key={b} className="flex items-start gap-2">
                        <span className="mt-2 inline-block h-1 w-1 shrink-0 rounded-full bg-ink/30" />
                        {b}
                      </li>
                    ))}
                  </ul>
                </div>

                <div
                  className="relative rounded-3xl bg-ink p-7 text-cream"
                  style={{ boxShadow: '0 24px 48px -16px rgba(20,20,30,0.4)' }}
                >
                  <p className="font-mono-ui text-[10px] uppercase tracking-[0.22em] text-gold">
                    {t.pro.name}
                  </p>
                  <p
                    className="mt-4 font-soft text-[42px] tracking-tight text-cream"
                    style={{ fontVariationSettings: SOFT_BIG_NUM }}
                  >
                    {t.pro.price}
                  </p>
                  <p className="mt-1 font-mono-ui text-[11px] uppercase tracking-[0.18em] text-cream/55">
                    {t.pro.sub}
                  </p>
                  <ul className="mt-6 space-y-2.5 text-[14px] text-cream/85">
                    {t.pro.bullets.map((b) => (
                      <li key={b} className="flex items-start gap-2">
                        <span className="mt-2 inline-block h-1 w-1 shrink-0 rounded-full bg-gold" />
                        {b}
                      </li>
                    ))}
                  </ul>
                  <a
                    href={appStoreUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-7 inline-flex items-center gap-2 rounded-full bg-gold px-5 py-3 font-mono-ui text-[11px] uppercase tracking-[0.2em] text-ink transition-opacity hover:opacity-90"
                  >
                    {t.pro.cta} →
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="relative px-5 py-28 sm:py-36">
          <div className="mx-auto max-w-6xl">
            <div className="grid grid-cols-12 gap-x-6 gap-y-10">
              <div className="col-span-12 md:col-span-4">
                <p className="font-mono-ui text-[10px] uppercase tracking-[0.28em] text-mist">
                  {t.faqEyebrow}
                </p>
                <h2
                  className="mt-3 font-soft text-[40px] leading-[1.05] tracking-[-0.02em] text-ink sm:text-[52px]"
                  style={{ fontVariationSettings: SOFT_HEADING }}
                >
                  {t.faqHeading}
                </h2>
              </div>
              <div className="col-span-12 md:col-span-8">
                <ul className="divide-y divide-ink/10 border-y border-ink/10">
                  {t.faq.map((f, i) => (
                    <li key={i} className="grid grid-cols-12 items-baseline gap-4 py-7">
                      <span className="col-span-1 font-mono-ui text-[11px] uppercase tracking-[0.2em] text-mist">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <div className="col-span-11">
                        {/* FAQ questions render as headings so the visible FAQ
                            matches the FAQPage JSON-LD (GEO audit 2026-11-21:
                            has_visible_faq=false when questions were <p>).
                            Same classes/style as before — visual parity. */}
                        <h3
                          className="font-soft text-[20px] italic text-ink sm:text-[22px]"
                          style={{ fontVariationSettings: SOFT_QUOTE }}
                        >
                          {f.q}
                        </h3>
                        <p className="mt-3 max-w-2xl text-[15px] leading-[1.65] text-ink-soft sm:text-[16px]">
                          {f.a}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* CLOSING */}
        <section className="relative overflow-hidden bg-ink px-5 py-32 text-cream sm:py-44">
          <div
            aria-hidden
            className="absolute inset-0 -z-0"
            style={{
              background:
                'radial-gradient(ellipse at 50% 100%, rgba(214, 167, 92, 0.18) 0%, transparent 60%)',
            }}
          />
          <div className="relative mx-auto max-w-3xl text-center">
            <p className="font-mono-ui text-[10px] uppercase tracking-[0.3em] text-cream/55">
              {t.closeEyebrow}
            </p>
            <p
              className="mt-8 font-soft text-[40px] italic leading-[1.15] text-cream sm:text-[60px]"
              style={{ fontVariationSettings: SOFT_HEADING }}
            >
              {t.closeLine}
            </p>
            <p className="mx-auto mt-6 max-w-xl text-[17px] leading-[1.65] text-cream/75 sm:text-[19px]">
              {t.closeBody}
            </p>
            <div className="mt-12 flex flex-wrap items-center justify-center gap-6">
              <a href={appStoreUrl} target="_blank" rel="noopener noreferrer">
                <Image
                  src={badgeSrc}
                  alt={t.closeCta}
                  width={180}
                  height={60}
                  className="h-14 w-auto"
                />
              </a>
              <p className="font-mono-ui text-[11px] uppercase tracking-[0.2em] text-cream/55">
                {t.closeMeta}
              </p>
            </div>
            {locale === 'ja' ? (
              <Link
                href="/affirmation-app/ja/a"
                className="mt-8 inline-block border-b border-cream/30 font-mono-ui text-[11px] tracking-[0.12em] text-cream/70 hover:border-gold hover:text-gold"
              >
                悩み別アファメーションを読む →
              </Link>
            ) : (
              <>
                <section className="mx-auto mt-14 max-w-lg text-left">
                  <h2 className="font-mono-ui text-[11px] uppercase tracking-[0.2em] text-cream/55">
                    Read
                  </h2>
                  <ul className="mt-4 space-y-3 text-[15px] leading-relaxed text-cream/80">
                    <li>
                      <Link
                        href="/affirmation-app/a/overthinking-at-night"
                        className="border-b border-cream/25 hover:border-gold hover:text-gold"
                      >
                        Overthinking at night
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/affirmation-app/a/self-doubt"
                        className="border-b border-cream/25 hover:border-gold hover:text-gold"
                      >
                        Affirmations for self-doubt
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/affirmation-app/a/comparing-yourself"
                        className="border-b border-cream/25 hover:border-gold hover:text-gold"
                      >
                        Stop comparing yourself
                      </Link>
                    </li>
                  </ul>
                </section>
                <Link
                  href="/affirmation-app/en/quiz"
                  className="mt-8 inline-block border-b border-cream/30 font-mono-ui text-[11px] tracking-[0.12em] text-cream/70 hover:border-gold hover:text-gold"
                >
                  Take the free Mind Habits Quiz →
                </Link>
              </>
            )}
            <Link
              href="/"
              className="mt-12 block border-b border-cream/30 font-mono-ui text-[11px] uppercase tracking-[0.2em] text-cream/70 hover:border-gold hover:text-gold"
            >
              {t.closeBack}
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
