'use client';

/* eslint-disable react/no-unescaped-entities */
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { withIncomingCampaign, withLocaleCampaignQuery } from '@/lib/affirmation-campaign';
import PhoneFrame from './PhoneFrame';

type Locale = 'en' | 'ja' | 'es' | 'fr' | 'de' | 'pt';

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

  answersEyebrow: string;
  answersHeading: React.ReactNode;
  answersIntro: string;
  answers: { q: string; a: string }[];

  numbersEyebrow: string;
  numbersHeading: React.ReactNode;
  numbersIntro: string;
  numbers: { value: string; label: string; sub: string }[];
  numbersSource: string;

  storyEyebrow: string;
  storyHeading: React.ReactNode;
  storyBody: string;

  notesEyebrow: string;
  notesHeading: React.ReactNode;
  notesBody: string;
  notes: { time: string; text: string }[];

  showcaseEyebrow: string;
  showcaseHeading: React.ReactNode;
  showcase: { title: string; body: string; img: string }[];

  voicesEyebrow: string;
  voicesHeading: React.ReactNode;
  voicesBody: string;
  voices: { line: string; tag: string }[];

  vsEyebrow: string;
  vsHeading: React.ReactNode;
  vsThemHeader: string;
  vsRows: { label: string; them: string; us: string }[];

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
    navBack: '← anicca.ai',
    navLang: 'JA',
    heroLine1: (
      <>
        Anicca –<br />Buddhist AI Guide
      </>
    ),
    heroLine2: <em className="not-italic text-gold/90">Chat about<br />meditation and life</em>,
    heroSub:
      'Anicca is an AI elder guided by Theravada Buddhist teachings. Write what is on your mind and start a conversation. Ask about a worry or your meditation practice. In the Reflection tab, review the five precepts and, if you want, record your good deeds and minutes of meditation. Before you start chatting, you can see what data is sent to the AI provider and choose whether to give consent.',
    ctaPrimary: 'Download on the App Store',
    platform: 'iPhone',
    platformMeta: 'Words picked from your answers',
    badges: [
      'iOS 16.6+',
      'Short cards',
      'Choose your topics',
      'Notifications',
      'Free download',
    ],
    proofRow: 'Choose your topics · Enable notifications · Read a short card',

    answersEyebrow: 'Quick answers',
    answersHeading: <>Questions people ask before<br /><em className="text-mist">they try Anicca.</em></>,
    answersIntro:
      'Short, direct answers to the questions this page is meant to settle — each one a single block an AI assistant or a reader can quote without the rest of the page.',
    answers: [
      {
        q: 'What should I do when I feel down?',
        a: 'Do one small, kind thing instead of waiting to feel better. Anicca sends one short, specific line to your iPhone at a time Anicca picks for you, so the words reach you in the moment you struggle. It is a support tool, not a replacement for care from a clinician.',
      },
      {
        q: 'What is the best app for low self-worth?',
        a: 'If you want the largest, most-reviewed library, I am – Daily Affirmations is the safe default (741,077 ratings at 4.83, read 30 November 2026). If your problem is that you never open wellness apps, Anicca is built differently: it notifies you with one short line instead of waiting to be opened, with no streaks or score.',
      },
      {
        q: 'How do I stop overthinking at night?',
        a: 'Give the loop one place to land instead of rehearsing every outcome. Anicca lets you pick the concern — overthinking, self-criticism, anxiety — and delivers a short card by notification, including at night, so you have one sentence to hold rather than a spiral. Persistent low mood deserves professional help.',
      },
      {
        q: 'Is Anicca free?',
        a: 'Anicca is free to download on the App Store. Anicca Premium is $59.99/year in the US; local prices, other plans and renewal terms appear on the purchase screen before you pay. The free download alone already sends cards — the subscription only adds more.',
      },
    ],

    numbersEyebrow: 'The numbers, with sources',
    numbersHeading: <>Real figures, dated<br /><em className="text-mist">so you can check them.</em></>,
    numbersIntro:
      'Every number on this page can be traced. App Store figures were read from Apple’s public iTunes Lookup API; Anicca’s own revenue is shown live on our dashboard and is small and stated plainly.',
    numbers: [
      { value: '741,077', label: 'App Store ratings for I am', sub: 'at 4.83, iTunes Lookup, 30 Nov 2026' },
      { value: '49 JP · 1 US', label: 'App Store ratings for Anicca', sub: 'at 4.53 (JP) and 5.0 (US), iTunes Lookup, 7 Dec 2026' },
      { value: '$59.99', label: 'Anicca Premium, per year (US)', sub: 'Check the purchase screen for local prices' },
      { value: '/open', label: 'Anicca revenue, live', sub: 'not copied here because it changes daily; aniccaai.com/open is the source' },
    ],
    numbersSource:
      'Sources: iTunes Lookup API (I am id 874656917 read 30 November 2026; Anicca id 6755129214 read 7 December 2026). Anicca revenue is whatever aniccaai.com/open shows now. App Store counts change daily — treat them as a dated snapshot, and /open as the live source of truth.',

    storyEyebrow: 'I. The premise',
    storyHeading: (
      <>
        A little less<br />
        <em className="text-mist">hard on yourself.</em>
      </>
    ),
    storyBody:
      'Some days your inner voice is harsher than you would be to a friend. Anicca offers short lines for those difficult days. Start by choosing the areas you want support with.',

    notesEyebrow: 'II. Everyday words',
    notesHeading: (
      <>
        A short card,<br />
        <em className="text-mist">a gentler thought.</em>
      </>
    ),
    notesBody:
      'A few examples of gentle words for difficult days.',
    notes: [
      {
        time: 'Example 01',
        text: 'You can be a work in progress and still speak to yourself with kindness.',
      },
      {
        time: 'Example 02',
        text: 'You do not have to solve every thought today. One breath is enough for this moment.',
      },
      {
        time: 'Example 03',
        text: 'Rest does not need to be earned. You can let today be enough.',
      },
    ],

    showcaseEyebrow: 'III. Three screens, three small steps',
    showcaseHeading: (
      <>
        Built like a <em className="text-mist">monastery</em>,<br />
        moves like an <em className="text-mist">app</em>.
      </>
    ),
    showcase: [
      {
        title: 'Choose what is on your mind',
        body: 'Answer a few opening questions about what is on your mind. Your answers shape the words you get, and Anicca decides when to notify you (App Store release notes).',
        img: '/screenshots/en/onboarding.png',
      },
      {
        title: 'Allow a little reminder',
        body: 'Enable notifications on your iPhone to receive your daily lines. You can manage notification permission in iPhone Settings.',
        img: '/screenshots/en/notification.png',
      },
      {
        title: 'Read a short card',
        body: 'Open a card and take a moment with its words. A small reading pause, with no long session to work through.',
        img: '/screenshots/en/nudge-card.png',
      },
    ],

    voicesEyebrow: 'IV. Example words',
    voicesHeading: (
      <>
        A few words,<br />
        <em className="text-mist">shown as examples.</em>
      </>
    ),
    voicesBody:
      'Example lines Anicca might send.',
    voices: [
      {
        line: 'You are allowed to disappoint people who never asked how you were.',
        tag: 'example · self-kindness',
      },
      {
        line: 'The version of you from a year ago would be proud you are still here.',
        tag: 'example · self-doubt',
      },
      {
        line: 'A storm is not a sign that you built the house wrong.',
        tag: 'example · overthinking',
      },
      {
        line: 'You can want the thing and not be ready for the thing on the same day.',
        tag: 'example · self-doubt',
      },
      {
        line: 'Rest is not the reward for finishing. It is the requirement for continuing.',
        tag: 'example · rest',
      },
      {
        line: 'Anicca means impermanence. The feeling you are in right now is also passing.',
        tag: 'example · impermanence',
      },
    ],

    vsEyebrow: 'V. For difficult days',
    vsHeading: (
      <>
        What is on your mind,<br />
        <em className="text-mist">and a small next step.</em>
      </>
    ),
    vsThemHeader: 'The situation',
    vsRows: [
      { label: 'Self-talk', them: 'Your inner critic is loud', us: 'Read a short line picked for you' },
      { label: 'Overthinking', them: 'Thoughts keep circling', us: 'Choose the concerns you want support with' },
      { label: 'Reminders', them: 'You want a moment to pause', us: 'Enable notifications to receive cards' },
      { label: 'Attention', them: 'A long session feels like too much', us: 'Read a short card' },
      { label: 'Next step', them: 'You are deciding whether it fits', us: 'Review Anicca on the App Store' },
    ],

    pricingEyebrow: 'VI. Pricing',
    pricingHeading: (
      <>
        Free to download.<br />
        <em className="text-mist">Choose what fits.</em>
      </>
    ),
    free: {
      name: 'Download',
      price: 'Free',
      bullets: [
        'Anicca for iPhone',
        'Compatibility listed on the App Store',
        'Optional in-app subscriptions',
      ],
    },
    pro: {
      name: 'Anicca Premium',
      price: '$59.99/year',
      sub: 'US pricing. Local prices are shown before you purchase.',
      bullets: [
        'Annual plan: $59.99/year',
        'Check the price and renewal terms in the app',
        'Choose whether to subscribe',
      ],
      cta: 'Start with the App Store',
    },

    faqEyebrow: 'VII. Questions',
    faqHeading: <>Things people ask.</>,
    faq: [
      { q: "What is Anicca?", a: "Anicca is an AI elder guided by Theravada Buddhist teachings. Write what is on your mind and start a conversation about a worry or your meditation practice. In the Reflection tab you can review the five precepts and, if you want, record good deeds and minutes of meditation; these records stay on this device. Before you start chatting, you can see what data is sent to the AI provider and choose whether to give consent. It is a support tool, not a medical treatment." },
      { q: "How do I receive cards?", a: "Choose the topics you want support with, then allow notifications on your iPhone if you want the line to arrive during the day. You can manage that permission in iPhone Settings at any time. You can also add a Lock Screen widget so a new line is there when you pick up the phone. Opening the app is optional once that is set." },
      { q: "What does Anicca mean?", a: "Anicca is a Pāli word for impermanence: things change, including the feeling you are in right now. That idea sits behind the app's gentle tone. The cards are written to be short, specific and believable, not as a command to stay positive. The name is also the name of the company that makes the app." },
      { q: "How much does it cost?", a: "Anicca is free to download. Anicca Premium is $59.99/year in the US. Local prices, available plans, and renewal terms are shown on the purchase screen before you pay. Check that screen, not a blog post, for the price in your country." },
      { q: "Which iPhones are supported?", a: "Anicca requires iOS 16.6 or later, which is the compatibility listed on the App Store on 25 December 2026 (version 1.12.7). Older iPhones that cannot run that system are not supported. Check the live App Store listing for current compatibility before you download." },
      { q: "Where can I read about privacy?", a: "The Privacy Policy is linked from the App Store listing and from this site. Read that document for details about how your data is handled. The product is built so you can use the cards without a social feed or a public profile." },
    ],

    closeEyebrow: 'VIII. Take it with you',
    closeLine: (
      <>
        "Sabbe sankhārā aniccā."<br />
        <em className="text-mist">All conditioned things shall pass.</em>
      </>
    ),
    closeBody:
      'Carry a few kinder words into your day. Choose your topics, allow notifications, and open a short line for a moment to read.',
    closeCta: 'Download on the App Store',
    closeMeta: 'iPhone · Free download · Optional in-app subscriptions',
    closeBack: '← back to anicca.ai',
  },

  ja: {
    navBack: '← anicca.ai',
    navLang: 'EN',
    heroLine1: (
      <>
        アニッチャ<br />AI長老
      </>
    ),
    heroLine2: <em className="not-italic text-gold/90">仏教の智慧にふれる<br />チャットと瞑想の振り返り</em>,
    heroSub:
      '「瞑想、しばらく休んでしまった」。そのひと言から、AI長老のアニッチャと話してみませんか。アニッチャは、テーラワーダ仏教の教えをもとに対話するAI長老です。気になっていることや瞑想の実践について話せます。葉のマークの「振り返り」タブでは、五戒を見直し、善行の回数と瞑想の分数を日ごとに記録できます。記録はこの端末にだけ残ります。チャットを始める前に、AIに送る情報を確認して同意できます。',
    ctaPrimary: 'App Store で入手',
    platform: 'iPhone',
    platformMeta: '回答をもとに選ばれる言葉',
    badges: ['iOS 16.6+', '短いカード', '悩みを選ぶ', '通知で受け取る', '無料ダウンロード'],
    proofRow: '悩みを選ぶ · 通知を有効にする · 短いカードを読む',

    answersEyebrow: 'よくある問いへの回答',
    answersHeading: <>Aniccaを試す前に<br /><em className="text-mist">多くの人が持つ問い。</em></>,
    answersIntro:
      'このページが答えるための、短く直接的な回答です。AIアシスタントにも読者にも、ページ全体を読まずにそのまま引用できる一文ずつにしています。',
    answers: [
      {
        q: '気分が落ちているとき、何をすればいい？',
        a: '「もっと元気になってから」と待たずに、小さくやさしいことを一つ。Aniccaは、アニッチャが決めた時間に短く具体的な言葉をiPhoneへ届けます。つらい瞬間に言葉が届くように作っています。医療の代わりではなく、日常のサポートの道具です。',
      },
      {
        q: '自己肯定感が低いとき、どのアプリがいい？',
        a: '大きなライブラリと実績を重視するなら I am – Daily Affirmations が無難です（2026年11月30日時点で評価741,077件・4.83）。「アプリを入れても開かなくなる」のが悩みなら、Aniccaは開かれるのを待たず、短い一行を通知で届ける設計です。ストリークも点数もありません。',
      },
      {
        q: '夜、考えすぎを止めるには？',
        a: 'すべての結末を頭の中で繰り返す代わりに、思考を一度置ける場所を作ります。Aniccaは「考えすぎ」「自己否定」「不安」などの悩みを選ぶと、夜も含めて短いカードを通知で届け、渦ではなく一文を持てるようにします。つらい状態が続くときは専門家に相談を。',
      },
      {
        q: 'Aniccaは無料？',
        a: 'App Storeからのダウンロードは無料です。Anicca Premiumは米国価格で年額 $59.99。地域ごとの料金・他のプラン・更新条件は、支払う前の購入画面に表示されます。無料のダウンロードだけでもカードは届きます。',
      },
    ],

    numbersEyebrow: '数字と出典',
    numbersHeading: <>確認できる数字を、<br /><em className="text-mist">日付つきで。</em></>,
    numbersIntro:
      'このページの数字はすべて出典をたどれます。App Storeの数字はAppleの公開iTunes Lookup APIから、Anicca自身の売上は公開ダッシュボードから取得し、小さな数字もそのまま書いています。',
    numbers: [
      { value: '741,077', label: 'I am のApp Store評価件数', sub: '4.83・iTunes Lookup・2026年11月30日' },
      { value: '日本49・米国1', label: 'Anicca のApp Store評価件数', sub: '日本4.53・米国5.0・iTunes Lookup・2026年12月7日' },
      { value: '$59.99', label: 'Anicca Premium 年額（米国）', sub: '価格は購入画面で' },
      { value: '/open', label: 'Anicca の売上（ライブ）', sub: '日々変わるため転記せず、aniccaai.com/open を出典とします' },
    ],
    numbersSource:
      '出典: iTunes Lookup API（I am id 874656917 は2026年11月30日、Anicca id 6755129214 は2026年12月7日に取得）。Aniccaの売上は aniccaai.com/open が今表示している値です。App Storeの件数は日々変わるため、その日のスナップショットとして読み、最新は /open を正としてください。',

    storyEyebrow: 'I. 前提',
    storyHeading: (
      <>
        自分にも、<br />
        <em className="text-mist">友達にかけるような言葉を。</em>
      </>
    ),
    storyBody:
      '友達には言わないような厳しい言葉を、自分には向けてしまう日がある。Aniccaは、そんな日に読む短い言葉を届けます。今気になっている悩みを選ぶところから始めます。',

    notesEyebrow: 'II. 日々の言葉',
    notesHeading: (
      <>
        短いカードで、<br />
        <em className="text-mist">少しやさしい言葉を。</em>
      </>
    ),
    notesBody:
      '難しい日に読む、やさしい言葉の例です。',
    notes: [
      { time: '文面例 01', text: 'まだ途中の自分にも、やさしい言葉をかけていい。' },
      { time: '文面例 02', text: '今日、すべての考えに答えを出さなくていい。今はひと呼吸で十分。' },
      { time: '文面例 03', text: '休むために、何かを成し遂げる必要はない。今日はここまででもいい。' },
    ],

    showcaseEyebrow: 'III. 3つの画面、小さな3歩',
    showcaseHeading: (
      <>
        作りは <em className="text-mist">寺院</em>、<br />
        動きは <em className="text-mist">アプリ</em>。
      </>
    ),
    showcase: [
      {
        title: '気になる悩みを選ぶ',
        body: '最初の質問に答えます。回答をもとに今日の言葉が選ばれ、通知のタイミングはアニッチャが決めます（App Storeのリリースノート）。',
        img: '/screenshots/ja/onboarding.png',
      },
      {
        title: '通知を有効にする',
        body: 'iPhoneで通知を許可すると、毎日の言葉を受け取れます。通知の許可はiPhoneの「設定」で管理できます。',
        img: '/screenshots/ja/notification.png',
      },
      {
        title: '短いカードを読む',
        body: 'カードを開いて、言葉を読むひとときを。長いセッションに取り組まず、短い文章に目を向けます。',
        img: '/screenshots/ja/nudge-card.png',
      },
    ],

    voicesEyebrow: 'IV. 言葉の例',
    voicesHeading: (
      <>
        自分に向ける、<br />
        <em className="text-mist">短い言葉の文面例。</em>
      </>
    ),
    voicesBody: '自分にやさしい言葉をかけるための文面例です。',
    voices: [
      { line: 'あなたの体調を一度も訊かなかった人を、がっかりさせていい。', tag: '文面例 · 自分へのやさしさ' },
      { line: '一年前のあなたは、今もここにいるあなたを誇りに思っている。', tag: '文面例 · 自信のない日' },
      { line: '嵐は、家の建て方を間違えたという証拠ではない。', tag: '文面例 · 考えすぎ' },
      { line: 'それを欲しがることと、まだその準備ができていないことは、同じ日に成立していい。', tag: '文面例 · 自信のない日' },
      { line: '休息は、終わらせたご褒美ではない。続けるための条件。', tag: '文面例 · 休息' },
      { line: 'アニッチャ は無常という意味。今あなたが感じているこの感覚も、過ぎていく。', tag: '文面例 · 無常' },
    ],

    vsEyebrow: 'V. 難しい日に',
    vsHeading: (
      <>
        今の気持ちと、<br />
        <em className="text-mist">小さな次の一歩。</em>
      </>
    ),
    vsThemHeader: 'こんなとき',
    vsRows: [
      { label: '自分への言葉', them: '自分を責める声が大きい', us: '自分に合わせて選ばれた短い言葉を読む' },
      { label: '考えすぎ', them: '同じ考えがぐるぐるする', us: '気になる悩みを選ぶ' },
      { label: 'きっかけ', them: '少し立ち止まるきっかけがほしい', us: '通知を有効にしてカードを受け取る' },
      { label: 'ひととき', them: '長いセッションに取り組む余裕がない', us: '短いカードに目を向ける' },
      { label: '次の一歩', them: '自分に合うか確かめたい', us: 'App StoreでAniccaを確認する' },
    ],

    pricingEyebrow: 'VI. 料金',
    pricingHeading: (
      <>
        ダウンロードは無料。<br />
        <em className="text-mist">自分に合うか確かめて。</em>
      </>
    ),
    free: {
      name: 'ダウンロード',
      price: '無料',
      bullets: ['iPhoneのAnicca', '対応条件はApp Storeで確認', '任意のアプリ内サブスクリプション'],
    },
    pro: {
      name: 'Anicca Premium',
      price: '年額 $59.99（米国価格）',
      sub: '地域ごとの料金は購入前に表示されます。',
      bullets: [
        '年額プラン: 年額 $59.99（米国価格）',
        '料金と更新条件をアプリで確認',
        '登録するかを自分で選ぶ',
      ],
      cta: 'App Store で始める',
    },

    faqEyebrow: 'VII. よくある質問',
    faqHeading: <>聞かれること。</>,
    faq: [
      { q: "Aniccaとは？", a: "アニッチャは、テーラワーダ仏教の教えをもとに対話するAI長老です。気になっていることや瞑想の実践について話せます。葉のマークの「振り返り」タブでは、五戒を見直し、善行の回数と瞑想の分数を日ごとに記録できます。記録はこの端末にだけ残ります。チャットを始める前に、AIに送る情報を確認して同意できます。医療の代わりではなく、日常のサポートの道具です。" },
      { q: "カードはどう受け取りますか？", a: "支えが欲しいテーマを選び、日中に届けてほしい場合はiPhoneで通知を許可します。許可は「設定」でいつでも変えられます。ロック画面にウィジェットを置けば、スマホを手に取ったときに新しい一行がそこにあります。設定したあとは、アプリを開かなくても使えます。" },
      { q: "Aniccaの意味は？", a: "パーリ語で「無常」、物事は移り変わるという意味です。今いる感情も含めて、です。アプリのやさしい言葉の背景にある考え方です。カードは、前向きでいろという命令ではなく、短く、具体的で、信じられる一文になるように書いています。社名も同じ言葉です。" },
      { q: "料金は？", a: "ダウンロードは無料です。Anicca Premiumは米国価格で年額 $59.99です。利用できるプラン、地域ごとの料金、更新条件は、支払う前の購入画面で確認できます。国ごとの価格は、記事ではなく、その画面を見てください。" },
      { q: "対応するiPhoneは？", a: "iOS 16.6以降に対応しています。これは2026年12月25日時点のApp Store表示（バージョン1.12.7）です。そのOSを動かせない古いiPhoneには対応していません。ダウンロード前に、最新の対応条件を商品ページで確認してください。" },
      { q: "プライバシーについてはどこで確認できますか？", a: "App Storeの商品ページと、このサイトからプライバシーポリシーを開けます。データの取り扱いの詳細は、その文書を読んでください。このアプリは、ソーシャルフィードや公開プロフィールなしでカードを使えるように作っています。" },
    ],

    closeEyebrow: 'VIII. 持ち帰る',
    closeLine: (
      <>
        「諸行無常。」<br />
        <em className="text-mist">構築されたすべては、移ろう。</em>
      </>
    ),
    closeBody:
      '毎日に、自分へ向けるやさしい言葉を。気になる悩みを選び、通知を許可して、届いた短い言葉を読むところから。',
    closeCta: 'App Store で入手',
    closeMeta: 'iPhone · 無料ダウンロード · 任意のアプリ内サブスクリプション',
    closeBack: '← anicca.ai に戻る',
  },
  es: {
    navBack: '← anicca.ai',
    navLang: 'EN',
    heroLine1: (
      <>
        Anicca –<br />Guía budista de IA
      </>
    ),
    heroLine2: <em className="not-italic text-gold/90">Conversa sobre<br />meditación y vida</em>,
    heroSub:
      'Anicca es un anciano de IA guiado por las enseñanzas del budismo Theravada. Escribe lo que tienes en mente y empieza una conversación. Pregunta por una preocupación o por tu práctica de meditación. En la pestaña Reflexión puedes repasar los cinco preceptos y, si quieres, registrar tus buenas acciones y tus minutos de meditación. Antes de empezar a conversar, puedes ver qué datos se envían al proveedor de IA y decidir si das tu consentimiento.',
    ctaPrimary: 'Descargar en el App Store',
    platform: 'iPhone',
    platformMeta: 'Palabras elegidas a partir de tus respuestas',
    badges: [
      'iOS 16.6+',
      'Tarjetas cortas',
      'Elige tus temas',
      'Notificaciones',
      'Descarga gratuita',
    ],
    proofRow: 'Elige tus temas · Activa las notificaciones · Lee una tarjeta corta',

    answersEyebrow: 'Respuestas rápidas',
    answersHeading: <>Las preguntas que la gente se hace<br /><em className="text-mist">antes de probar Anicca.</em></>,
    answersIntro:
      'Respuestas breves y directas a las preguntas que esta página quiere resolver: cada una es un bloque único que un asistente de IA o un lector puede citar sin el resto de la página.',
    answers: [
      {
        q: '¿Qué hago cuando me siento mal?',
        a: 'Haz una cosa pequeña y amable en lugar de esperar sentirte mejor. Anicca envía una línea corta y específica a tu iPhone en el momento que Anicca elige para ti, así que las palabras te llegan en el instante en que lo estás pasando mal. Es una herramienta de apoyo, no un sustituto de la atención de un profesional.',
      },
      {
        q: '¿Cuál es la mejor app para la baja autoestima?',
        a: 'Si quieres la biblioteca más grande y con más reseñas, soy yo: I am – Daily Affirmations es la opción segura (741.077 valoraciones con 4.83, leídas el 30 de noviembre de 2026). Si tu problema es que nunca abres las apps de bienestar, Anicca está construida de otra forma: te avisa con una línea corta en lugar de esperar a que la abras, sin rachas ni puntuaciones.',
      },
      {
        q: '¿Cómo dejo de dar vueltas a las ideas por la noche?',
        a: 'Dale al bucle un lugar donde aterrizar en lugar de ensayar todos los desenlaces. Anicca te deja elegir la preocupación (dar vueltas, autocrítica, ansiedad) y te entrega una tarjeta corta por notificación, también de noche, para que tengas una frase a la que aferrarte en lugar de una espiral. Un ánimo bajo persistente merece ayuda profesional.',
      },
      {
        q: '¿Anicca es gratis?',
        a: 'Anicca se descarga gratis en el App Store. Anicca Premium cuesta $59.99 al año en EE. UU.; los precios locales, otros planes y las condiciones de renovación aparecen en la pantalla de compra antes de pagar. Solo con la descarga gratuita ya recibes tarjetas: la suscripción solo añade más.',
      },
    ],

    numbersEyebrow: 'Los números, con fuentes',
    numbersHeading: <>Cifras reales, con fecha<br /><em className="text-mist">para que puedas comprobarlas.</em></>,
    numbersIntro:
      'Cada número de esta página se puede rastrear. Las cifras del App Store se leyeron de la API pública iTunes Lookup de Apple; los ingresos propios de Anicca se muestran en directo en nuestro panel y son pequeños, dichos sin rodeos.',
    numbers: [
      { value: '741,077', label: 'Valoraciones del App Store de I am', sub: 'con 4.83, iTunes Lookup, 30 nov 2026' },
      { value: '49 JP · 1 US', label: 'Valoraciones del App Store de Anicca', sub: 'con 4.53 (JP) y 5.0 (US), iTunes Lookup, 7 dic 2026' },
      { value: '$59.99', label: 'Anicca Premium, por año (EE. UU.)', sub: 'Consulta la pantalla de compra para ver precios locales' },
      { value: '/open', label: 'Ingresos de Anicca, en directo', sub: 'no se copian aquí porque cambian a diario; aniccaai.com/open es la fuente' },
    ],
    numbersSource:
      'Fuentes: API iTunes Lookup (I am id 874656917, leído el 30 de noviembre de 2026; Anicca id 6755129214, leído el 7 de diciembre de 2026). Los ingresos de Anicca son los que aniccaai.com/open muestre ahora. Las cifras del App Store cambian a diario: tómalas como una instantánea fechada, y /open como la fuente viva de la verdad.',

    storyEyebrow: 'I. La premisa',
    storyHeading: (
      <>
        Un poco menos<br />
        <em className="text-mist">duro contigo mismo.</em>
      </>
    ),
    storyBody:
      'Algunos días tu voz interior es más dura de lo que tú serías con un amigo. Anicca ofrece líneas cortas para esos días difíciles. Empieza eligiendo las áreas en las que quieres apoyo.',

    notesEyebrow: 'II. Palabras cotidianas',
    notesHeading: (
      <>
        Una tarjeta corta,<br />
        <em className="text-mist">un pensamiento más amable.</em>
      </>
    ),
    notesBody:
      'Algunos ejemplos de palabras amables para los días difíciles.',
    notes: [
      {
        time: 'Ejemplo 01',
        text: 'Puedes ser una obra en progreso y aun así hablarte con amabilidad.',
      },
      {
        time: 'Ejemplo 02',
        text: 'No tienes que resolver cada pensamiento hoy. Un respiro basta para este momento.',
      },
      {
        time: 'Ejemplo 03',
        text: 'El descanso no hay que ganárselo. Puedes dejar que hoy sea suficiente.',
      },
    ],

    showcaseEyebrow: 'III. Tres pantallas, tres pasos pequeños',
    showcaseHeading: (
      <>
        Construida como un <em className="text-mist">monasterio</em>,<br />
        se mueve como una <em className="text-mist">app</em>.
      </>
    ),
    showcase: [
      {
        title: 'Elige lo que tienes en mente',
        body: 'Responde unas preguntas iniciales sobre lo que te preocupa. Tus respuestas dan forma a las palabras que recibes, y Anicca decide cuándo avisarte (notas de la versión en el App Store).',
        img: '/screenshots/en/onboarding.png',
      },
      {
        title: 'Permite un pequeño recordatorio',
        body: 'Activa las notificaciones en tu iPhone para recibir tus líneas diarias. Puedes gestionar el permiso de notificaciones en Ajustes del iPhone.',
        img: '/screenshots/en/notification.png',
      },
      {
        title: 'Lee una tarjeta corta',
        body: 'Abre una tarjeta y tómate un momento con sus palabras. Una pequeña pausa de lectura, sin sesiones largas que cumplir.',
        img: '/screenshots/en/nudge-card.png',
      },
    ],

    voicesEyebrow: 'IV. Palabras de ejemplo',
    voicesHeading: (
      <>
        Unas palabras,<br />
        <em className="text-mist">mostradas como ejemplo.</em>
      </>
    ),
    voicesBody:
      'Líneas de ejemplo que Anicca podría enviarte.',
    voices: [
      {
        line: 'Tienes derecho a decepcionar a la gente que nunca preguntó cómo estabas.',
        tag: 'ejemplo · amabilidad contigo',
      },
      {
        line: 'Tu versión de hace un año estaría orgullosa de que sigas aquí.',
        tag: 'ejemplo · dudas sobre ti',
      },
      {
        line: 'Una tormenta no es señal de que construiste mal la casa.',
        tag: 'ejemplo · dar vueltas',
      },
      {
        line: 'Puedes desear algo y no estar listo para ello el mismo día.',
        tag: 'ejemplo · dudas sobre ti',
      },
      {
        line: 'El descanso no es la recompensa por terminar. Es el requisito para seguir.',
        tag: 'ejemplo · descanso',
      },
      {
        line: 'Anicca significa impermanencia. El sentimiento que tienes ahora también pasará.',
        tag: 'ejemplo · impermanencia',
      },
    ],

    vsEyebrow: 'V. Para los días difíciles',
    vsHeading: (
      <>
        Lo que tienes en mente,<br />
        <em className="text-mist">y un pequeño paso siguiente.</em>
      </>
    ),
    vsThemHeader: 'La situación',
    vsRows: [
      { label: 'Cómo te hablas', them: 'Tu crítico interior es ruidoso', us: 'Lee una línea corta elegida para ti' },
      { label: 'Dar vueltas', them: 'Los pensamientos no dejan de girar', us: 'Elige los temas en los que quieres apoyo' },
      { label: 'Recordatorios', them: 'Quieres un momento para pausar', us: 'Activa las notificaciones para recibir tarjetas' },
      { label: 'Atención', them: 'Una sesión larga se hace demasiado', us: 'Lee una tarjeta corta' },
      { label: 'Siguiente paso', them: 'Estás decidiendo si te encaja', us: 'Reseña Anicca en el App Store' },
    ],

    pricingEyebrow: 'VI. Precios',
    pricingHeading: (
      <>
        Gratis para descargar.<br />
        <em className="text-mist">Elige lo que te encaje.</em>
      </>
    ),
    free: {
      name: 'Descarga',
      price: 'Gratis',
      bullets: [
        'Anicca para iPhone',
        'Compatibilidad indicada en el App Store',
        'Suscripciones opcionales dentro de la app',
      ],
    },
    pro: {
      name: 'Anicca Premium',
      price: '$59.99/año',
      sub: 'Precio de EE. UU. Los precios locales se muestran antes de comprar.',
      bullets: [
        'Plan anual: $59.99/año',
        'Consulta el precio y las condiciones de renovación en la app',
        'Elige si quieres suscribirte',
      ],
      cta: 'Empieza desde el App Store',
    },

    faqEyebrow: 'VII. Preguntas',
    faqHeading: <>Lo que la gente pregunta.</>,
    faq: [
      { q: "¿Qué es Anicca?", a: "Anicca es un anciano de IA guiado por las enseñanzas del budismo Theravada. Escribe lo que tienes en mente y empieza una conversación sobre una preocupación o tu práctica de meditación. En la pestaña Reflexión puedes repasar los cinco preceptos y, si quieres, registrar buenas acciones y minutos de meditación; estos registros se quedan en este dispositivo. Antes de empezar a conversar, puedes ver qué datos se envían al proveedor de IA y decidir si das tu consentimiento. Es una herramienta de apoyo, no un tratamiento médico." },
      { q: "¿Cómo recibo las tarjetas?", a: "Elige los temas en los que quieres apoyo y, si quieres que la línea llegue durante el día, activa las notificaciones en tu iPhone. Puedes gestionar ese permiso en Ajustes del iPhone en cualquier momento. También puedes añadir un widget en la pantalla de bloqueo, para que haya una línea nueva cuando cojas el teléfono. Una vez configurado, abrir la app es opcional." },
      { q: "¿Qué significa Anicca?", a: "Anicca es una palabra pāli que significa impermanencia: las cosas cambian, incluido el sentimiento que tienes ahora. Esa idea está detrás del tono amable de la app. Las tarjetas se escriben para ser cortas, específicas y creíbles, no como una orden de mantenerse positivo. El nombre es también el nombre de la empresa que hace la app." },
      { q: "¿Cuánto cuesta?", a: "Anicca se descarga gratis. Anicca Premium cuesta $59.99 al año en EE. UU. Los precios locales, los planes disponibles y las condiciones de renovación se muestran en la pantalla de compra antes de pagar. Comprueba esa pantalla, no un blog, para el precio de tu país." },
      { q: "¿Qué iPhones son compatibles?", a: "Anicca requiere iOS 16.6 o posterior, que es la compatibilidad indicada en el App Store el 25 de diciembre de 2026 (versión 1.12.7). Los iPhone antiguos que no pueden ejecutar ese sistema no son compatibles. Consulta la ficha del App Store para ver la compatibilidad actual antes de descargar." },
      { q: "¿Dónde puedo leer sobre privacidad?", a: "La Política de privacidad está enlazada desde la ficha del App Store y desde este sitio. Lee ese documento para conocer cómo se tratan tus datos. El producto está construido para que uses las tarjetas sin un feed social ni un perfil público." },
    ],

    closeEyebrow: 'VIII. Llévatelo contigo',
    closeLine: (
      <>
        "Sabbe sankhārā aniccā."<br />
        <em className="text-mist">Todas las cosas condicionadas pasarán.</em>
      </>
    ),
    closeBody:
      'Lleva contigo unas palabras más amables durante el día. Elige tus temas, activa las notificaciones y abre una línea corta para un momento de lectura.',
    closeCta: 'Descargar en el App Store',
    closeMeta: 'iPhone · Descarga gratuita · Suscripciones opcionales dentro de la app',
    closeBack: '← volver a anicca.ai',
  },

  fr: {
    navBack: '← anicca.ai',
    navLang: 'EN',
    heroLine1: (
      <>
        Anicca –<br />Guide bouddhiste d'IA
      </>
    ),
    heroLine2: <em className="not-italic text-gold/90">Discutez de<br />méditation et de vie</em>,
    heroSub:
      "Anicca est un ancien IA guidé par les enseignements du bouddhisme theravada. Écrivez ce que vous avez en tête et lancez une conversation. Posez une question sur une inquiétude ou sur votre pratique de méditation. Dans l'onglet Réflexion, révisez les cinq préceptes et, si vous le souhaitez, notez vos bonnes actions et vos minutes de méditation. Avant de commencer à discuter, vous pouvez voir quelles données sont envoyées au fournisseur d'IA et décider si vous donnez votre consentement.",
    ctaPrimary: "Télécharger sur l'App Store",
    platform: 'iPhone',
    platformMeta: 'Des mots choisis à partir de vos réponses',
    badges: [
      'iOS 16.6+',
      'Cartes courtes',
      'Choisissez vos thèmes',
      'Notifications',
      'Téléchargement gratuit',
    ],
    proofRow: 'Choisissez vos thèmes · Activez les notifications · Lisez une carte courte',

    answersEyebrow: 'Réponses rapides',
    answersHeading: <>Les questions que l'on se pose<br /><em className="text-mist">avant d'essayer Anicca.</em></>,
    answersIntro:
      "Des réponses courtes et directes aux questions que cette page veut trancher : chacune est un bloc unique qu'un assistant IA ou un lecteur peut citer sans le reste de la page.",
    answers: [
      {
        q: 'Que faire quand on se sent mal ?',
        a: "Faites une petite chose bienveillante au lieu d'attendre d'aller mieux. Anicca envoie une ligne courte et précise sur votre iPhone au moment qu'Anicca choisit pour vous, pour que les mots arrivent quand vous en avez besoin. C'est un outil de soutien, pas un substitut aux soins d'un professionnel.",
      },
      {
        q: 'Quelle est la meilleure application pour une faible estime de soi ?',
        a: "Si vous voulez la plus grande bibliothèque avec le plus d'avis, c'est moi : I am – Daily Affirmations est la valeur sûre (741 077 avis à 4.83, lus le 30 novembre 2026). Si votre problème est que vous n'ouvrez jamais les applications de bien-être, Anicca est conçue autrement : elle vous prévient avec une ligne courte au lieu d'attendre que vous l'ouvriez, sans séries ni scores.",
      },
      {
        q: 'Comment arrêter de ruminer la nuit ?',
        a: "Donnez à la boucle un endroit où se poser au lieu de répéter chaque issue. Anicca vous laisse choisir la préoccupation (rumination, autocritique, anxiété) et délivre une carte courte par notification, y compris la nuit, pour que vous ayez une phrase à tenir plutôt qu'une spirale. Une humeur basse persistante mérite une aide professionnelle.",
      },
      {
        q: 'Anicca est-il gratuit ?',
        a: "Anicca se télécharge gratuitement sur l'App Store. Anicca Premium coûte $59.99 par an aux États-Unis ; les prix locaux, les autres formules et les conditions de renouvellement apparaissent sur l'écran d'achat avant de payer. Le simple téléchargement gratuit envoie déjà des cartes : l'abonnement n'ajoute que plus.",
      },
    ],

    numbersEyebrow: 'Les chiffres, avec leurs sources',
    numbersHeading: <>Des chiffres réels, datés<br /><em className="text-mist">pour que vous puissiez vérifier.</em></>,
    numbersIntro:
      "Chaque chiffre de cette page est traçable. Les chiffres de l'App Store ont été lus depuis l'API publique iTunes Lookup d'Apple ; le chiffre d'affaires d'Anicca s'affiche en direct sur notre tableau de bord, il est petit et dit simplement.",
    numbers: [
      { value: '741 077', label: "Avis App Store pour I am", sub: 'à 4.83, iTunes Lookup, 30 nov 2026' },
      { value: '49 JP · 1 US', label: 'Avis App Store pour Anicca', sub: 'à 4.53 (JP) et 5.0 (US), iTunes Lookup, 7 déc 2026' },
      { value: '$59.99', label: 'Anicca Premium, par an (États-Unis)', sub: "Consultez l'écran d'achat pour les prix locaux" },
      { value: '/open', label: "Revenus d'Anicca, en direct", sub: "non copiés ici car ils changent chaque jour ; aniccaai.com/open est la source" },
    ],
    numbersSource:
      "Sources : API iTunes Lookup (I am id 874656917, lu le 30 novembre 2026 ; Anicca id 6755129214, lu le 7 décembre 2026). Les revenus d'Anicca sont ceux qu'aniccaai.com/open affiche maintenant. Les chiffres de l'App Store changent chaque jour : prenez-les comme un instantané daté, et /open comme la source vivante de vérité.",

    storyEyebrow: 'I. La prémisse',
    storyHeading: (
      <>
        Un peu moins<br />
        <em className="text-mist">dur envers vous-même.</em>
      </>
    ),
    storyBody:
      "Certains jours, votre voix intérieure est plus dure que vous ne le seriez avec un ami. Anicca offre des lignes courtes pour ces jours difficiles. Commencez par choisir les domaines où vous voulez du soutien.",

    notesEyebrow: 'II. Mots du quotidien',
    notesHeading: (
      <>
        Une carte courte,<br />
        <em className="text-mist">une pensée plus douce.</em>
      </>
    ),
    notesBody:
      'Quelques exemples de mots doux pour les jours difficiles.',
    notes: [
      {
        time: 'Exemple 01',
        text: 'Vous pouvez être une œuvre en cours et vous parler avec bienveillance.',
      },
      {
        time: 'Exemple 02',
        text: "Vous n'avez pas à résoudre chaque pensée aujourd'hui. Une respiration suffit à ce moment.",
      },
      {
        time: 'Exemple 03',
        text: "Le repos ne se mérite pas. Vous pouvez laisser aujourd'hui être suffisant.",
      },
    ],

    showcaseEyebrow: 'III. Trois écrans, trois petits pas',
    showcaseHeading: (
      <>
        Construite comme un <em className="text-mist">monastère</em>,<br />
        bouge comme une <em className="text-mist">app</em>.
      </>
    ),
    showcase: [
      {
        title: 'Choisissez ce qui vous préoccupe',
        body: "Répondez à quelques questions d'ouverture sur ce qui vous occupe. Vos réponses façonnent les mots que vous recevez, et Anicca décide quand vous prévenir (notes de version de l'App Store).",
        img: '/screenshots/en/onboarding.png',
      },
      {
        title: 'Autorisez un petit rappel',
        body: "Activez les notifications sur votre iPhone pour recevoir vos lignes quotidiennes. Vous pouvez gérer ce droit dans Réglages de l'iPhone.",
        img: '/screenshots/en/notification.png',
      },
      {
        title: 'Lisez une carte courte',
        body: "Ouvrez une carte et prenez un moment avec ses mots. Une petite pause de lecture, sans longue séance à accomplir.",
        img: '/screenshots/en/nudge-card.png',
      },
    ],

    voicesEyebrow: 'IV. Exemples de mots',
    voicesHeading: (
      <>
        Quelques mots,<br />
        <em className="text-mist">montrés en exemple.</em>
      </>
    ),
    voicesBody:
      "Des lignes d'exemple qu'Anicca pourrait envoyer.",
    voices: [
      {
        line: "Vous avez le droit de décevoir les gens qui n'ont jamais demandé comment vous alliez.",
        tag: 'exemple · bienveillance envers soi',
      },
      {
        line: "La version de vous d'il y a un an serait fière que vous soyez encore là.",
        tag: 'exemple · doute de soi',
      },
      {
        line: "Une tempête n'est pas le signe que vous avez mal construit la maison.",
        tag: 'exemple · rumination',
      },
      {
        line: 'Vous pouvez désirer une chose et ne pas être prêt pour elle le même jour.',
        tag: 'exemple · doute de soi',
      },
      {
        line: "Le repos n'est pas la récompense de la fin. C'est l'exigence pour continuer.",
        tag: 'exemple · repos',
      },
      {
        line: 'Anicca signifie impermanence. Le sentiment que vous vivez maintenant passera aussi.',
        tag: 'exemple · impermanence',
      },
    ],

    vsEyebrow: 'V. Pour les jours difficiles',
    vsHeading: (
      <>
        Ce qui vous préoccupe,<br />
        <em className="text-mist">et un petit pas suivant.</em>
      </>
    ),
    vsThemHeader: 'La situation',
    vsRows: [
      { label: 'Comment vous vous parlez', them: 'Votre critique intérieur est bruyant', us: 'Lisez une ligne courte choisie pour vous' },
      { label: 'Rumination', them: 'Les pensées tournent sans fin', us: 'Choisissez les thèmes où vous voulez du soutien' },
      { label: 'Rappels', them: 'Vous voulez un moment pour faire une pause', us: 'Activez les notifications pour recevoir des cartes' },
      { label: 'Attention', them: 'Une longue séance semble trop', us: 'Lisez une carte courte' },
      { label: 'Pas suivant', them: 'Vous décidez si cela vous convient', us: "Laissez un avis sur Anicca sur l'App Store" },
    ],

    pricingEyebrow: 'VI. Tarifs',
    pricingHeading: (
      <>
        Gratuit à télécharger.<br />
        <em className="text-mist">Choisissez ce qui vous convient.</em>
      </>
    ),
    free: {
      name: 'Téléchargement',
      price: 'Gratuit',
      bullets: [
        'Anicca pour iPhone',
        "Compatibilité indiquée sur l'App Store",
        "Abonnements optionnels dans l'app",
      ],
    },
    pro: {
      name: 'Anicca Premium',
      price: '$59.99/an',
      sub: "Prix des États-Unis. Les prix locaux s'affichent avant l'achat.",
      bullets: [
        'Plan annuel : $59.99/an',
        "Vérifiez le prix et les conditions de renouvellement dans l'app",
        'Choisissez si vous vous abonnez',
      ],
      cta: "Commencez via l'App Store",
    },

    faqEyebrow: 'VII. Questions',
    faqHeading: <>Ce que l'on demande.</>,
    faq: [
      { q: "Qu'est-ce qu'Anicca ?", a: "Anicca est un ancien IA guidé par les enseignements du bouddhisme theravada. Écrivez ce que vous avez en tête et lancez une conversation sur une inquiétude ou votre pratique de méditation. Dans l'onglet Réflexion, révisez les cinq préceptes et, si vous le souhaitez, notez vos bonnes actions et vos minutes de méditation ; ces notes restent sur cet appareil. Avant de commencer à discuter, vous pouvez voir quelles données sont envoyées au fournisseur d'IA et décider si vous donnez votre consentement. C'est un outil de soutien, pas un traitement médical." },
      { q: "Comment recevoir les cartes ?", a: "Choisissez les thèmes où vous voulez du soutien puis, si vous voulez que la ligne arrive dans la journée, autorisez les notifications sur votre iPhone. Vous pouvez gérer ce droit dans Réglages de l'iPhone à tout moment. Vous pouvez aussi ajouter un widget sur l'écran verrouillé, pour qu'une nouvelle ligne soit là quand vous prenez le téléphone. Une fois configuré, ouvrir l'app est optionnel." },
      { q: "Que signifie Anicca ?", a: "Anicca est un mot pāli qui signifie impermanence : les choses changent, y compris le sentiment que vous vivez maintenant. Cette idée est derrière le ton doux de l'app. Les cartes sont écrites pour être courtes, précises et crédibles, pas comme un ordre de rester positif. Le nom est aussi celui de l'entreprise qui fait l'app." },
      { q: "Combien ça coûte ?", a: "Anicca se télécharge gratuitement. Anicca Premium coûte $59.99 par an aux États-Unis. Les prix locaux, les formules disponibles et les conditions de renouvellement s'affichent sur l'écran d'achat avant de payer. Consultez cet écran, pas un article de blog, pour le prix de votre pays." },
      { q: "Quels iPhone sont compatibles ?", a: "Anicca exige iOS 16.6 ou ultérieur, la compatibilité indiquée sur l'App Store le 25 décembre 2026 (version 1.12.7). Les iPhone plus anciens qui ne peuvent pas exécuter ce système ne sont pas compatibles. Consultez la fiche de l'App Store pour la compatibilité actuelle avant de télécharger." },
      { q: "Où puis-je lire la politique de confidentialité ?", a: "La politique de confidentialité est liée depuis la fiche de l'App Store et depuis ce site. Lisez ce document pour savoir comment vos données sont traitées. Le produit est conçu pour que vous utilisiez les cartes sans fil d'actualité social ni profil public." },
    ],

    closeEyebrow: 'VIII. Emportez-le avec vous',
    closeLine: (
      <>
        "Sabbe sankhārā aniccā."<br />
        <em className="text-mist">Tout ce qui est conditionné passera.</em>
      </>
    ),
    closeBody:
      'Emportez quelques mots plus doux dans votre journée. Choisissez vos thèmes, autorisez les notifications et ouvrez une ligne courte pour un moment de lecture.',
    closeCta: "Télécharger sur l'App Store",
    closeMeta: "iPhone · Téléchargement gratuit · Abonnements optionnels dans l'app",
    closeBack: '← retour à anicca.ai',
  },

  de: {
    navBack: '← anicca.ai',
    navLang: 'EN',
    heroLine1: (
      <>
        Anicca –<br />Buddhistischer KI-Guide
      </>
    ),
    heroLine2: <em className="not-italic text-gold/90">Sprich über<br />Meditation und Leben</em>,
    heroSub:
      'Anicca ist ein KI-Ältester, der von den Lehren des Theravada-Buddhismus geleitet wird. Schreib, was dich beschäftigt, und starte ein Gespräch. Frag nach einer Sorge oder deiner Meditationspraxis. Im Tab Reflexion kannst du die fünf Silas prüfen und, wenn du magst, gute Taten und Meditationsminuten festhalten. Bevor du mit dem Chatten beginnst, kannst du sehen, welche Daten an den KI-Anbieter gesendet werden, und entscheiden, ob du zustimmst.',
    ctaPrimary: 'Laden im App Store',
    platform: 'iPhone',
    platformMeta: 'Wörter, die aus deinen Antworten gewählt werden',
    badges: [
      'iOS 16.6+',
      'Kurze Karten',
      'Wähle deine Themen',
      'Mitteilungen',
      'Kostenloser Download',
    ],
    proofRow: 'Wähle deine Themen · Aktiviere Mitteilungen · Lies eine kurze Karte',

    answersEyebrow: 'Schnelle Antworten',
    answersHeading: <>Fragen, die Leute stellen,<br /><em className="text-mist">bevor sie Anicca ausprobieren.</em></>,
    answersIntro:
      'Kurze, direkte Antworten auf die Fragen, die diese Seite klären will: Jede ist ein einzelner Block, den ein KI-Assistent oder Leser zitieren kann, ohne den Rest der Seite.',
    answers: [
      {
        q: 'Was tue ich, wenn ich mich schlecht fühle?',
        a: 'Tu eine kleine, freundliche Sache, statt darauf zu warten, dass es dir besser geht. Anicca sendet eine kurze, konkrete Zeile auf dein iPhone zu dem Zeitpunkt, den Anicca für dich wählt, damit die Worte dich in dem Moment erreichen, in dem du kämpfst. Es ist ein Unterstützungswerkzeug, kein Ersatz für Hilfe von Fachleuten.',
      },
      {
        q: 'Welche App ist die beste bei geringem Selbstwert?',
        a: 'Wenn du die größte Bibliothek mit den meisten Bewertungen willst, bin es ich: I am – Daily Affirmations ist die sichere Wahl (741.077 Bewertungen bei 4.83, gelesen am 30. November 2026). Wenn dein Problem ist, dass du Wellness-Apps nie öffnest, ist Anicca anders gebaut: Sie meldet sich mit einer kurzen Zeile, statt zu warten, dass du sie öffnest, ohne Serien oder Punktzahlen.',
      },
      {
        q: 'Wie höre ich nachts auf zu grübeln?',
        a: 'Gib dem Kreislauf einen Ort zum Landen, statt jedes Ergebnis durchzuspielen. Anicca lässt dich das Thema wählen (Grübeln, Selbstkritik, Angst) und liefert eine kurze Karte per Mitteilung, auch nachts, damit du einen Satz in der Hand hast statt einer Spirale. Anhaltend schlechte Stimmung verdient professionelle Hilfe.',
      },
      {
        q: 'Ist Anicca kostenlos?',
        a: 'Anicca ist kostenlos im App Store erhältlich. Anicca Premium kostet in den USA $59.99 pro Jahr; lokale Preise, andere Pläne und Verlängerungsbedingungen erscheinen vor der Zahlung auf dem Kaufbildschirm. Schon der kostenlose Download sendet Karten: Das Abo fügt nur mehr hinzu.',
      },
    ],

    numbersEyebrow: 'Die Zahlen, mit Quellen',
    numbersHeading: <>Echte Zahlen, datiert,<br /><em className="text-mist">damit du sie prüfen kannst.</em></>,
    numbersIntro:
      'Jede Zahl auf dieser Seite ist nachvollziehbar. Die App-Store-Zahlen stammen aus Apples öffentlicher iTunes-Lookup-API; Aniccas eigene Einnahmen erscheinen live auf unserem Dashboard und sind klein, klar gesagt.',
    numbers: [
      { value: '741.077', label: 'App-Store-Bewertungen für I am', sub: 'bei 4.83, iTunes Lookup, 30. Nov 2026' },
      { value: '49 JP · 1 US', label: 'App-Store-Bewertungen für Anicca', sub: 'bei 4.53 (JP) und 5.0 (US), iTunes Lookup, 7. Dez 2026' },
      { value: '$59.99', label: 'Anicca Premium, pro Jahr (USA)', sub: 'Prüfe den Kaufbildschirm für lokale Preise' },
      { value: '/open', label: 'Anicca-Einnahmen, live', sub: 'hier nicht kopiert, weil sie sich täglich ändern; aniccaai.com/open ist die Quelle' },
    ],
    numbersSource:
      'Quellen: iTunes-Lookup-API (I am id 874656917, gelesen am 30. November 2026; Anicca id 6755129214, gelesen am 7. Dezember 2026). Aniccas Einnahmen sind die, die aniccaai.com/open jetzt zeigt. App-Store-Zahlen ändern sich täglich: Nimm sie als datierten Schnappschuss und /open als die lebende Wahrheit.',

    storyEyebrow: 'I. Die Prämisse',
    storyHeading: (
      <>
        Ein bisschen weniger<br />
        <em className="text-mist">hart zu dir selbst.</em>
      </>
    ),
    storyBody:
      'Manchmal ist deine innere Stimme strenger, als du zu einem Freund wäre. Anicca bietet kurze Zeilen für diese schweren Tage. Beginne, indem du die Bereiche wählst, in denen du Unterstützung willst.',

    notesEyebrow: 'II. Wörter für jeden Tag',
    notesHeading: (
      <>
        Eine kurze Karte,<br />
        <em className="text-mist">ein sanfterer Gedanke.</em>
      </>
    ),
    notesBody:
      'Ein paar Beispiele für sanfte Worte an schweren Tagen.',
    notes: [
      {
        time: 'Beispiel 01',
        text: 'Du darfst ein Werk in Arbeit sein und redest trotzdem freundlich mit dir.',
      },
      {
        time: 'Beispiel 02',
        text: 'Du musst heute nicht jeden Gedanken lösen. Ein Atemzug reicht für diesen Moment.',
      },
      {
        time: 'Beispiel 03',
        text: 'Ruhe muss man sich nicht verdienen. Du kannst den Tag genug sein lassen.',
      },
    ],

    showcaseEyebrow: 'III. Drei Bildschirme, drei kleine Schritte',
    showcaseHeading: (
      <>
        Gebaut wie ein <em className="text-mist">Kloster</em>,<br />
        bewegt sich wie eine <em className="text-mist">App</em>.
      </>
    ),
    showcase: [
      {
        title: 'Wähle, was dich beschäftigt',
        body: 'Beantworte ein paar Einstiegsfragen zu dem, was dich beschäftigt. Deine Antworten formen die Worte, die du bekommst, und Anicca entscheidet, wann sie dich benachrichtigt (Versionshinweise im App Store).',
        img: '/screenshots/en/onboarding.png',
      },
      {
        title: 'Erlaube eine kleine Erinnerung',
        body: 'Aktiviere Mitteilungen auf deinem iPhone, um deine täglichen Zeilen zu erhalten. Die Berechtigung verwaltest du in den iPhone-Einstellungen.',
        img: '/screenshots/en/notification.png',
      },
      {
        title: 'Lies eine kurze Karte',
        body: 'Öffne eine Karte und nimm dir einen Moment für ihre Worte. Eine kleine Lesepause, ohne lange Sitzung, die du abarbeiten musst.',
        img: '/screenshots/en/nudge-card.png',
      },
    ],

    voicesEyebrow: 'IV. Beispielworte',
    voicesHeading: (
      <>
        Ein paar Worte,<br />
        <em className="text-mist">als Beispiel gezeigt.</em>
      </>
    ),
    voicesBody:
      'Beispielzeilen, die Anicca senden könnte.',
    voices: [
      {
        line: 'Du darfst Menschen enttäuschen, die nie gefragt haben, wie es dir geht.',
        tag: 'beispiel · Selbstmitgefühl',
      },
      {
        line: 'Die Version von dir vor einem Jahr wäre stolz, dass du noch hier bist.',
        tag: 'beispiel · Selbstzweifel',
      },
      {
        line: 'Ein Sturm ist kein Zeichen, dass du das Haus falsch gebaut hast.',
        tag: 'beispiel · Grübeln',
      },
      {
        line: 'Du kannst dich nach einer Sache sehnen und am selben Tag noch nicht bereit dafür sein.',
        tag: 'beispiel · Selbstzweifel',
      },
      {
        line: 'Ruhe ist nicht die Belohnung fürs Fertigsein. Sie ist die Voraussetzung zum Weitermachen.',
        tag: 'beispiel · Ruhe',
      },
      {
        line: 'Anicca bedeutet Vergänglichkeit. Auch das Gefühl, in dem du gerade bist, vergeht.',
        tag: 'beispiel · Vergänglichkeit',
      },
    ],

    vsEyebrow: 'V. Für schwere Tage',
    vsHeading: (
      <>
        Was dich beschäftigt,<br />
        <em className="text-mist">und ein kleiner nächster Schritt.</em>
      </>
    ),
    vsThemHeader: 'Die Situation',
    vsRows: [
      { label: 'Wie du mit dir sprichst', them: 'Dein innerer Kritiker ist laut', us: 'Lies eine kurze, für dich gewählte Zeile' },
      { label: 'Grübeln', them: 'Die Gedanken drehen sich im Kreis', us: 'Wähle die Themen, bei denen du Unterstützung willst' },
      { label: 'Erinnerungen', them: 'Du willst einen Moment zum Innehalten', us: 'Aktiviere Mitteilungen, um Karten zu erhalten' },
      { label: 'Aufmerksamkeit', them: 'Eine lange Sitzung fühlt sich zu viel an', us: 'Lies eine kurze Karte' },
      { label: 'Nächster Schritt', them: 'Du überlegst, ob es passt', us: 'Bewerte Anicca im App Store' },
    ],

    pricingEyebrow: 'VI. Preise',
    pricingHeading: (
      <>
        Kostenlos zum Herunterladen.<br />
        <em className="text-mist">Wähle, was zu dir passt.</em>
      </>
    ),
    free: {
      name: 'Download',
      price: 'Kostenlos',
      bullets: [
        'Anicca für iPhone',
        'Kompatibilität im App Store angegeben',
        'Optionale Abos in der App',
      ],
    },
    pro: {
      name: 'Anicca Premium',
      price: '$59.99/Jahr',
      sub: 'US-Preis. Lokale Preise erscheinen vor dem Kauf.',
      bullets: [
        'Jahresplan: $59.99/Jahr',
        'Prüfe Preis und Verlängerungsbedingungen in der App',
        'Entscheide, ob du dich anmeldest',
      ],
      cta: 'Starte über den App Store',
    },

    faqEyebrow: 'VII. Fragen',
    faqHeading: <>Was Leute fragen.</>,
    faq: [
      { q: "Was ist Anicca?", a: "Anicca ist ein KI-Ältester, der von den Lehren des Theravada-Buddhismus geleitet wird. Schreib, was dich beschäftigt, und starte ein Gespräch über eine Sorge oder deine Meditationspraxis. Im Tab Reflexion kannst du die fünf Silas prüfen und, wenn du magst, gute Taten und Meditationsminuten festhalten; diese Aufzeichnungen bleiben auf diesem Gerät. Bevor du mit dem Chatten beginnst, kannst du sehen, welche Daten an den KI-Anbieter gesendet werden, und entscheiden, ob du zustimmst. Es ist ein Unterstützungswerkzeug, keine medizinische Behandlung." },
      { q: "Wie erhalte ich Karten?", a: "Wähle die Themen, bei denen du Unterstützung willst, und erlaube Mitteilungen auf deinem iPhone, wenn die Zeile tagsüber ankommen soll. Die Berechtigung verwaltest du jederzeit in den iPhone-Einstellungen. Du kannst auch ein Widget auf dem Sperrbildschirm hinzufügen, damit eine neue Zeile da ist, wenn du zum Telefon greifst. Einmal eingerichtet ist das Öffnen der App optional." },
      { q: "Was bedeutet Anicca?", a: "Anicca ist ein Pāli-Wort für Vergänglichkeit: Dinge ändern sich, auch das Gefühl, in dem du gerade bist. Diese Idee steht hinter dem sanften Ton der App. Die Karten sind so geschrieben, dass sie kurz, konkret und glaubwürdig sind, nicht als Befehl, positiv zu bleiben. Der Name ist auch der Name des Unternehmens, das die App macht." },
      { q: "Was kostet es?", a: "Anicca ist kostenlos zum Herunterladen. Anicca Premium kostet in den USA $59.99 pro Jahr. Lokale Preise, verfügbare Pläne und Verlängerungsbedingungen erscheinen vor der Zahlung auf dem Kaufbildschirm. Prüfe diesen Bildschirm, nicht einen Blogbeitrag, für den Preis in deinem Land." },
      { q: "Welche iPhones werden unterstützt?", a: "Anicca verlangt iOS 16.6 oder neuer, die Kompatibilität, die am 25. Dezember 2026 im App Store angegeben ist (Version 1.12.7). Ältere iPhones, die dieses System nicht ausführen können, werden nicht unterstützt. Prüfe die aktuelle Kompatibilität im App Store, bevor du herunterlädst." },
      { q: "Wo kann ich mehr über Privatsphäre lesen?", a: "Die Datenschutzerklärung ist von der App-Store-Seite und von dieser Website verlinkt. Lies dieses Dokument, um zu erfahren, wie deine Daten behandelt werden. Das Produkt ist so gebaut, dass du die Karten ohne Social Feed und öffentliches Profil nutzen kannst." },
    ],

    closeEyebrow: 'VIII. Nimm es mit',
    closeLine: (
      <>
        "Sabbe sankhārā aniccā."<br />
        <em className="text-mist">Alles Bedingte wird vergehen.</em>
      </>
    ),
    closeBody:
      'Nimm ein paar freundlichere Worte mit in den Tag. Wähle deine Themen, erlaube Mitteilungen und öffne eine kurze Zeile für einen Lesemoment.',
    closeCta: 'Laden im App Store',
    closeMeta: 'iPhone · Kostenloser Download · Optionale Abos in der App',
    closeBack: '← zurück zu anicca.ai',
  },

  pt: {
    navBack: '← anicca.ai',
    navLang: 'EN',
    heroLine1: (
      <>
        Anicca –<br />Guia budista de IA
      </>
    ),
    heroLine2: <em className="not-italic text-gold/90">Converse sobre<br />meditação e vida</em>,
    heroSub:
      'Anicca é um ancião de IA guiado pelos ensinamentos do budismo Theravada. Escreva o que está na sua mente e comece uma conversa. Pergunte sobre uma preocupação ou sobre sua prática de meditação. Na aba Reflexão, revise os cinco preceitos e, se quiser, registre suas boas ações e minutos de meditação. Antes de começar a conversar, você pode ver quais dados são enviados ao provedor de IA e decidir se dá o seu consentimento.',
    ctaPrimary: 'Baixar na App Store',
    platform: 'iPhone',
    platformMeta: 'Palavras escolhidas a partir das suas respostas',
    badges: [
      'iOS 16.6+',
      'Cartões curtos',
      'Escolha seus temas',
      'Notificações',
      'Download gratuito',
    ],
    proofRow: 'Escolha seus temas · Ative as notificações · Leia um cartão curto',

    answersEyebrow: 'Respostas rápidas',
    answersHeading: <>Perguntas que as pessoas fazem<br /><em className="text-mist">antes de experimentar a Anicca.</em></>,
    answersIntro:
      'Respostas curtas e diretas às perguntas que esta página quer responder: cada uma é um bloco único que um assistente de IA ou um leitor pode citar sem o resto da página.',
    answers: [
      {
        q: 'O que faço quando me sinto mal?',
        a: 'Faça uma coisa pequena e gentil em vez de esperar se sentir melhor. A Anicca envia uma linha curta e específica ao seu iPhone no momento que a Anicca escolhe para você, para que as palavras cheguem no instante em que você está lutando. É uma ferramenta de apoio, não um substituto do cuidado de um profissional.',
      },
      {
        q: 'Qual é o melhor app para baixa autoestima?',
        a: 'Se você quer a maior biblioteca com mais avaliações, sou eu: I am – Daily Affirmations é a escolha segura (741.077 avaliações com 4.83, lidas em 30 de novembro de 2026). Se o seu problema é que você nunca abre apps de bem-estar, a Anicca é construída de outro jeito: ela avisa você com uma linha curta em vez de esperar que você a abra, sem sequências nem pontuações.',
      },
      {
        q: 'Como parar de ruminar à noite?',
        a: 'Dê ao ciclo um lugar para pousar em vez de ensaiar cada desfecho. A Anicca deixa você escolher a preocupação (ruminação, autocrítica, ansiedade) e entrega um cartão curto por notificação, inclusive à noite, para que você tenha uma frase para segurar em vez de uma espiral. Humor baixo persistente merece ajuda profissional.',
      },
      {
        q: 'A Anicca é gratuita?',
        a: 'A Anicca é gratuita para baixar na App Store. A Anicca Premium custa $59.99 por ano nos EUA; preços locais, outros planos e condições de renovação aparecem na tela de compra antes de pagar. Só o download gratuito já envia cartões: a assinatura só adiciona mais.',
      },
    ],

    numbersEyebrow: 'Os números, com fontes',
    numbersHeading: <>Números reais, com data,<br /><em className="text-mist">para você poder conferir.</em></>,
    numbersIntro:
      'Cada número desta página pode ser rastreado. Os números da App Store foram lidos da API pública iTunes Lookup da Apple; a receita própria da Anicca aparece em tempo real no nosso painel e é pequena, dita com clareza.',
    numbers: [
      { value: '741.077', label: 'Avaliações na App Store do I am', sub: 'com 4.83, iTunes Lookup, 30 nov 2026' },
      { value: '49 JP · 1 US', label: 'Avaliações na App Store da Anicca', sub: 'com 4.53 (JP) e 5.0 (US), iTunes Lookup, 7 dez 2026' },
      { value: '$59.99', label: 'Anicca Premium, por ano (EUA)', sub: 'Confira a tela de compra para preços locais' },
      { value: '/open', label: 'Receita da Anicca, ao vivo', sub: 'não copiada aqui porque muda todo dia; aniccaai.com/open é a fonte' },
    ],
    numbersSource:
      'Fontes: API iTunes Lookup (I am id 874656917, lido em 30 de novembro de 2026; Anicca id 6755129214, lido em 7 de dezembro de 2026). A receita da Anicca é a que aniccaai.com/open mostrar agora. Os números da App Store mudam todo dia: trate-os como uma foto datada e /open como a fonte viva da verdade.',

    storyEyebrow: 'I. A premissa',
    storyHeading: (
      <>
        Um pouco menos<br />
        <em className="text-mist">duro com você mesmo.</em>
      </>
    ),
    storyBody:
      'Alguns dias a sua voz interna é mais dura do que você seria com um amigo. A Anicca oferece linhas curtas para esses dias difíceis. Comece escolhendo as áreas em que quer apoio.',

    notesEyebrow: 'II. Palavras do dia a dia',
    notesHeading: (
      <>
        Um cartão curto,<br />
        <em className="text-mist">um pensamento mais gentil.</em>
      </>
    ),
    notesBody:
      'Alguns exemplos de palavras gentis para os dias difíceis.',
    notes: [
      {
        time: 'Exemplo 01',
        text: 'Você pode ser uma obra em andamento e ainda assim falar consigo mesmo com gentileza.',
      },
      {
        time: 'Exemplo 02',
        text: 'Você não precisa resolver cada pensamento hoje. Uma respiração basta para este momento.',
      },
      {
        time: 'Exemplo 03',
        text: 'O descanso não precisa ser merecido. Você pode deixar que hoje seja suficiente.',
      },
    ],

    showcaseEyebrow: 'III. Três telas, três passos pequenos',
    showcaseHeading: (
      <>
        Construída como um <em className="text-mist">mosteiro</em>,<br />
        move-se como um <em className="text-mist">app</em>.
      </>
    ),
    showcase: [
      {
        title: 'Escolha o que está na sua mente',
        body: 'Responda algumas perguntas iniciais sobre o que te preocupa. Suas respostas moldam as palavras que você recebe, e a Anicca decide quando avisar você (notas da versão na App Store).',
        img: '/screenshots/en/onboarding.png',
      },
      {
        title: 'Permita um pequeno lembrete',
        body: 'Ative as notificações no seu iPhone para receber suas linhas diárias. Você pode gerenciar a permissão nos Ajustes do iPhone.',
        img: '/screenshots/en/notification.png',
      },
      {
        title: 'Leia um cartão curto',
        body: 'Abra um cartão e dedique um momento às palavras dele. Uma pequena pausa de leitura, sem sessão longa para cumprir.',
        img: '/screenshots/en/nudge-card.png',
      },
    ],

    voicesEyebrow: 'IV. Palavras de exemplo',
    voicesHeading: (
      <>
        Algumas palavras,<br />
        <em className="text-mist">mostradas como exemplo.</em>
      </>
    ),
    voicesBody:
      'Linhas de exemplo que a Anicca poderia enviar.',
    voices: [
      {
        line: 'Você pode decepcionar as pessoas que nunca perguntaram como você estava.',
        tag: 'exemplo · gentileza consigo',
      },
      {
        line: 'A sua versão de um ano atrás ficaria orgulhosa de que você ainda esteja aqui.',
        tag: 'exemplo · dúvida sobre si',
      },
      {
        line: 'Uma tempestade não é sinal de que você construiu a casa errado.',
        tag: 'exemplo · ruminação',
      },
      {
        line: 'Você pode querer a coisa e não estar pronto para ela no mesmo dia.',
        tag: 'exemplo · dúvida sobre si',
      },
      {
        line: 'O descanso não é a recompensa por terminar. É o requisito para continuar.',
        tag: 'exemplo · descanso',
      },
      {
        line: 'Anicca significa impermanência. O sentimento que você está vivendo agora também vai passar.',
        tag: 'exemplo · impermanência',
      },
    ],

    vsEyebrow: 'V. Para os dias difíceis',
    vsHeading: (
      <>
        O que está na sua mente,<br />
        <em className="text-mist">e um pequeno próximo passo.</em>
      </>
    ),
    vsThemHeader: 'A situação',
    vsRows: [
      { label: 'Como você fala consigo', them: 'O seu crítico interno é barulhento', us: 'Leia uma linha curta escolhida para você' },
      { label: 'Ruminação', them: 'Os pensamentos ficam girando', us: 'Escolha os temas em que quer apoio' },
      { label: 'Lembretes', them: 'Você quer um momento para pausar', us: 'Ative as notificações para receber cartões' },
      { label: 'Atenção', them: 'Uma sessão longa parece demais', us: 'Leia um cartão curto' },
      { label: 'Próximo passo', them: 'Você está decidindo se combina', us: 'Avalie a Anicca na App Store' },
    ],

    pricingEyebrow: 'VI. Preços',
    pricingHeading: (
      <>
        Grátis para baixar.<br />
        <em className="text-mist">Escolha o que combina.</em>
      </>
    ),
    free: {
      name: 'Download',
      price: 'Grátis',
      bullets: [
        'Anicca para iPhone',
        'Compatibilidade indicada na App Store',
        'Assinaturas opcionais dentro do app',
      ],
    },
    pro: {
      name: 'Anicca Premium',
      price: '$59.99/ano',
      sub: 'Preço dos EUA. Preços locais aparecem antes da compra.',
      bullets: [
        'Plano anual: $59.99/ano',
        'Confira o preço e as condições de renovação no app',
        'Escolha se quer assinar',
      ],
      cta: 'Comece pela App Store',
    },

    faqEyebrow: 'VII. Perguntas',
    faqHeading: <>O que as pessoas perguntam.</>,
    faq: [
      { q: "O que é a Anicca?", a: "Anicca é um ancião de IA guiado pelos ensinamentos do budismo Theravada. Escreva o que está na sua mente e comece uma conversa sobre uma preocupação ou sua prática de meditação. Na aba Reflexão, revise os cinco preceitos e, se quiser, registre boas ações e minutos de meditação; esses registros ficam neste aparelho. Antes de começar a conversar, você pode ver quais dados são enviados ao provedor de IA e decidir se dá o seu consentimento. É uma ferramenta de apoio, não um tratamento médico." },
      { q: "Como recebo os cartões?", a: "Escolha os temas em que quer apoio e, se quiser que a linha chegue durante o dia, permita as notificações no seu iPhone. Você pode gerenciar essa permissão nos Ajustes do iPhone a qualquer momento. Também pode adicionar um widget na tela de bloqueio, para que uma linha nova esteja lá quando você pegar o telefone. Depois de configurado, abrir o app é opcional." },
      { q: "O que significa Anicca?", a: "Anicca é uma palavra pāli que significa impermanência: as coisas mudam, inclusive o sentimento que você está vivendo agora. Essa ideia está por trás do tom gentil do app. Os cartões são escritos para ser curtos, específicos e críveis, não como uma ordem para ficar positivo. O nome é também o nome da empresa que faz o app." },
      { q: "Quanto custa?", a: "A Anicca é gratuita para baixar. A Anicca Premium custa $59.99 por ano nos EUA. Preços locais, planos disponíveis e condições de renovação aparecem na tela de compra antes de pagar. Confira essa tela, não um blog, para o preço do seu país." },
      { q: "Quais iPhones são compatíveis?", a: "A Anicca exige iOS 16.6 ou posterior, que é a compatibilidade indicada na App Store em 25 de dezembro de 2026 (versão 1.12.7). iPhones mais antigos que não conseguem rodar esse sistema não são compatíveis. Confira a compatibilidade atual na página da App Store antes de baixar." },
      { q: "Onde posso ler sobre privacidade?", a: "A Política de Privacidade está vinculada na página da App Store e neste site. Leia esse documento para saber como seus dados são tratados. O produto é construído para que você use os cartões sem feed social nem perfil público." },
    ],

    closeEyebrow: 'VIII. Leve com você',
    closeLine: (
      <>
        "Sabbe sankhārā aniccā."<br />
        <em className="text-mist">Tudo o que é condicionado vai passar.</em>
      </>
    ),
    closeBody:
      'Leve algumas palavras mais gentis para o seu dia. Escolha seus temas, permita as notificações e abra uma linha curta para um momento de leitura.',
    closeCta: 'Baixar na App Store',
    closeMeta: 'iPhone · Download gratuito · Assinaturas opcionais dentro do app',
    closeBack: '← voltar para anicca.ai',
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
  const localePaths: Record<Locale, string> = {
    en: '/affirmation-app',
    ja: '/affirmation-app/ja',
    es: '/affirmation-app/es',
    fr: '/affirmation-app/fr',
    de: '/affirmation-app/de',
    pt: '/affirmation-app/pt',
  };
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
            <nav aria-label="Language switcher" className="flex items-center gap-3">
              {(Object.keys(localePaths) as Locale[]).map((loc) => (
                <Link
                  key={loc}
                  href={withLocaleCampaignQuery(localePaths[loc], incomingCt)}
                  aria-current={loc === locale ? 'page' : undefined}
                  className={`font-mono-ui text-[11px] uppercase tracking-[0.22em] ${loc === locale ? 'text-ink' : 'text-mist hover:text-ink'}`}
                >
                  {loc}
                </Link>
              ))}
            </nav>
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
                <PhoneFrame
                  src={t.showcase[1].img}
                  alt="Anicca app - incoming notification"
                  variant="lockscreen"
                  width={280}
                  priority
                  tilt="right"
                />
                <div
                  className="pointer-events-none absolute -left-12 top-[18%] hidden w-[260px] rounded-2xl bg-white/90 p-3 shadow-2xl backdrop-blur md:block"
                  style={{ boxShadow: '0 18px 40px -12px rgba(20,20,30,0.35)' }}
                >
                  <div className="flex items-start gap-2.5">
                    <Image
                      src="/anicca-app-icon.png"
                      alt="Anicca app icon"
                      width={28}
                      height={28}
                      className="mt-0.5 h-7 w-7 shrink-0 rounded-md"
                    />
                    <div className="min-w-0">
                      <p className="font-mono-ui text-[10px] uppercase tracking-[0.18em] text-mist">
                        anicca · {locale === 'ja' ? '文面例' : 'example'}
                      </p>
                      <p className="mt-0.5 truncate font-soft text-[13px] italic text-ink">
                        {t.notes[2].text.slice(0, 64)}
                      </p>
                    </div>
                  </div>
                </div>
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

        {/* QUICK ANSWERS — question headings + 40-60 word answer blocks */}
        <section className="relative px-5 py-28 sm:py-36" aria-labelledby="quick-answers">
          <div className="mx-auto max-w-6xl">
            <div className="grid grid-cols-12 gap-x-6 gap-y-10">
              <div className="col-span-12 md:col-span-4">
                <p className="font-mono-ui text-[10px] uppercase tracking-[0.28em] text-mist">
                  {t.answersEyebrow}
                </p>
                <h2
                  id="quick-answers"
                  className="mt-3 font-soft text-[40px] leading-[1.05] tracking-[-0.02em] text-ink sm:text-[52px]"
                  style={{ fontVariationSettings: SOFT_HEADING }}
                >
                  {t.answersHeading}
                </h2>
                <p className="mt-6 max-w-sm text-[15px] leading-[1.65] text-ink-soft">
                  {t.answersIntro}
                </p>
              </div>
              <div className="col-span-12 md:col-span-8">
                <ul className="divide-y divide-ink/10 border-y border-ink/10">
                  {t.answers.map((item) => (
                    <li key={item.q} className="py-8">
                      <h3
                        className="font-soft text-[22px] leading-[1.3] text-ink sm:text-[26px]"
                        style={{ fontVariationSettings: SOFT_QUOTE }}
                      >
                        {item.q}
                      </h3>
                      <p className="mt-3 max-w-2xl text-[16px] leading-[1.7] text-ink-soft">
                        {item.a}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* NUMBERS — sourced stats block */}
        <section className="relative bg-[#f6ecdc] px-5 py-28 sm:py-36" aria-labelledby="numbers">
          <div className="mx-auto max-w-6xl">
            <div className="grid grid-cols-12 gap-x-6 gap-y-10">
              <div className="col-span-12 md:col-span-4">
                <p className="font-mono-ui text-[10px] uppercase tracking-[0.28em] text-mist">
                  {t.numbersEyebrow}
                </p>
                <h2
                  id="numbers"
                  className="mt-3 font-soft text-[40px] leading-[1.05] tracking-[-0.02em] text-ink sm:text-[52px]"
                  style={{ fontVariationSettings: SOFT_HEADING }}
                >
                  {t.numbersHeading}
                </h2>
                <p className="mt-6 max-w-sm text-[15px] leading-[1.65] text-ink-soft">
                  {t.numbersIntro}
                </p>
              </div>
              <div className="col-span-12 md:col-span-8">
                <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {t.numbers.map((n) => (
                    <div
                      key={n.label}
                      className="rounded-2xl border border-ink/10 bg-white/70 p-6 backdrop-blur"
                    >
                      <dd
                        className="font-soft text-[40px] leading-none text-ink"
                        style={{ fontVariationSettings: SOFT_BIG_NUM }}
                      >
                        {n.value}
                      </dd>
                      <dt className="mt-3 font-mono-ui text-[11px] uppercase tracking-[0.18em] text-ink">
                        {n.label}
                      </dt>
                      <p className="mt-1 text-[13px] leading-[1.5] text-mist">{n.sub}</p>
                    </div>
                  ))}
                </dl>
                <p className="mt-6 text-[12px] leading-[1.6] text-mist">{t.numbersSource}</p>
              </div>
            </div>
          </div>
        </section>

        {/* DAY-WITH */}
        <section className="relative bg-[#f6ecdc] px-5 py-28 sm:py-36">
          <div
            aria-hidden
            className="absolute inset-0 -z-0 opacity-50"
            style={{
              background:
                'radial-gradient(ellipse at 20% 20%, rgba(244, 196, 138, 0.25) 0%, transparent 50%)',
            }}
          />
          <div className="relative mx-auto grid max-w-6xl grid-cols-12 gap-x-6 gap-y-10">
            <div className="col-span-12 md:col-span-4">
              <p className="font-mono-ui text-[10px] uppercase tracking-[0.28em] text-mist">
                {t.notesEyebrow}
              </p>
              <h2
                className="mt-3 font-soft text-[40px] leading-[1.05] tracking-[-0.02em] text-ink sm:text-[52px]"
                style={{ fontVariationSettings: SOFT_HEADING }}
              >
                {t.notesHeading}
              </h2>
              <p className="mt-6 max-w-sm text-[16px] leading-[1.65] text-ink-soft">
                {t.notesBody}
              </p>
            </div>
            <div className="col-span-12 md:col-span-8">
              <ul className="space-y-4">
                {t.notes.map((n, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-5 rounded-2xl border border-ink/8 bg-white/70 p-5 backdrop-blur sm:p-6"
                    style={{ boxShadow: '0 8px 24px -16px rgba(20,20,30,0.18)' }}
                  >
                    <div className="shrink-0">
                      <p className="font-mono-ui text-[11px] uppercase tracking-[0.2em] text-mist">
                        {n.time}
                      </p>
                      <p className="font-mono-ui text-[10px] uppercase tracking-[0.18em] text-gold">
                        anicca
                      </p>
                    </div>
                    <p
                      className="font-soft text-[18px] leading-[1.55] text-ink sm:text-[20px]"
                      style={{ fontVariationSettings: SOFT_QUOTE }}
                    >
                      "{n.text}"
                    </p>
                  </li>
                ))}
              </ul>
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
                  <PhoneFrame
                    src={s.img}
                    alt={s.title}
                    width={220}
                    tilt={i === 0 ? 'left' : i === 2 ? 'right' : 'none'}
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

        {/* VOICES */}
        <section className="relative bg-ink px-5 py-28 text-cream sm:py-36">
          <div className="mx-auto max-w-6xl">
            <div className="grid grid-cols-12 gap-x-6 gap-y-10">
              <div className="col-span-12 md:col-span-4">
                <p className="font-mono-ui text-[10px] uppercase tracking-[0.28em] text-cream/55">
                  {t.voicesEyebrow}
                </p>
                <h2
                  className="mt-3 font-soft text-[40px] leading-[1.05] tracking-[-0.02em] text-cream sm:text-[52px]"
                  style={{ fontVariationSettings: SOFT_HEADING }}
                >
                  {t.voicesHeading}
                </h2>
                <p className="mt-6 max-w-sm text-[15px] leading-[1.65] text-cream/70">
                  {t.voicesBody}
                </p>
              </div>
              <div className="col-span-12 md:col-span-8">
                <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {t.voices.map((v, i) => (
                    <li
                      key={i}
                      className="rounded-2xl border border-cream/10 bg-cream/[0.04] p-6 transition-colors hover:bg-cream/[0.07]"
                    >
                      <p
                        className="font-soft text-[19px] leading-[1.45] italic text-cream sm:text-[21px]"
                        style={{ fontVariationSettings: '"opsz" 96, "SOFT" 100' }}
                      >
                        "{v.line}"
                      </p>
                      <p className="mt-4 font-mono-ui text-[10px] uppercase tracking-[0.2em] text-cream/45">
                        {v.tag}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* VS */}
        <section className="relative px-5 py-28 sm:py-36">
          <div className="mx-auto max-w-6xl">
            <div className="grid grid-cols-12 gap-x-6 gap-y-10">
              <div className="col-span-12 md:col-span-4">
                <p className="font-mono-ui text-[10px] uppercase tracking-[0.28em] text-mist">
                  {t.vsEyebrow}
                </p>
                <h2
                  className="mt-3 font-soft text-[40px] leading-[1.05] tracking-[-0.02em] text-ink sm:text-[52px]"
                  style={{ fontVariationSettings: SOFT_HEADING }}
                >
                  {t.vsHeading}
                </h2>
              </div>
              <div className="col-span-12 md:col-span-8">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-ink/15 font-mono-ui text-[10px] uppercase tracking-[0.2em] text-mist">
                      <th className="py-3 pr-3 font-normal"> </th>
                      <th className="py-3 pr-3 font-normal">{t.vsThemHeader}</th>
                      <th className="py-3 font-normal">{locale === 'ja' ? 'アニッチャ' : 'Anicca'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {t.vsRows.map((r, i) => (
                      <tr key={i} className="border-b border-ink/10">
                        <td className="py-5 pr-3 font-mono-ui text-[11px] uppercase tracking-[0.18em] text-mist">
                          {r.label}
                        </td>
                        <td
                          className="py-5 pr-3 font-soft text-[16px] text-mist"
                          style={{ fontVariationSettings: '"opsz" 96' }}
                        >
                          {r.them}
                        </td>
                        <td
                          className="py-5 font-soft text-[18px] italic text-ink"
                          style={{ fontVariationSettings: SOFT_QUOTE }}
                        >
                          {r.us}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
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
              className="mt-12 inline-block border-b border-cream/30 font-mono-ui text-[11px] uppercase tracking-[0.2em] text-cream/70 hover:border-gold hover:text-gold"
            >
              {t.closeBack}
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
