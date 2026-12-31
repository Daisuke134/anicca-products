import AffirmationLanding from '@/components/affirmation/AffirmationLanding';
import JsonLd from '@/components/JsonLd';

export const metadata = {
  title: "Anicca: a Buddhist Alternative to Daily Affirmations for iPhone — Free Download",
  description:
    "Anicca is an AI elder for iPhone who gives you one small Buddhist practice at a time: a short talk, an awareness bell, a sit from one minute, a good deed. Free to download.",
  alternates: {
    canonical: 'https://aniccaai.com/affirmation-app',
    languages: {
      en: 'https://aniccaai.com/affirmation-app',
      ja: 'https://aniccaai.com/affirmation-app/ja',
    },
    // RSS parity with app/layout.tsx (GEO audit 2026-11-21: this page
    // scored signals has_rss=false because this alternates override
    // drops the layout's RSS types). /feed.xml is the site's real
    // articles feed.
    types: {
      'application/rss+xml': 'https://aniccaai.com/feed.xml',
    },
  },
  // Smart App Banner: iPhone Safari renders apple-itunes-app from this.
  itunes: {
    appId: '6755129214',
    appArgument: 'https://aniccaai.com/affirmation-app',
  },
};

const APP_STORE_URL = 'https://apps.apple.com/app/id6755129214';

const SAME_AS = [
  APP_STORE_URL,
  'https://www.saashub.com/anicca-ai',
  'https://www.youtube.com/@aniccakk',
  'https://dev.to/aniccaapp',
];

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Anicca – Buddhist AI Elder',
  applicationCategory: 'HealthApplication',
  operatingSystem: 'iOS 16.6+',
  url: 'https://aniccaai.com/affirmation-app',
  description: metadata.description,
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  downloadUrl: `${APP_STORE_URL}?pt=93486075&ct=affirmation_app_en&mt=8`,
  sameAs: SAME_AS,
  publisher: { '@type': 'Organization', name: 'Anicca', url: 'https://aniccaai.com', sameAs: SAME_AS },
};

const webPageLd = {
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  name: metadata.title,
  url: 'https://aniccaai.com/affirmation-app',
  dateModified: '2026-12-29',
};

const faqLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    { '@type': 'Question', name: "What is Anicca?", acceptedAnswer: { '@type': 'Answer', text: "Anicca is an iPhone app with an AI elder who speaks from Theravada Buddhist teachings. The elder hands you one practice that fits the hour: a short talk in the morning, an awareness bell during the day, a look back at the five precepts at night. You do not have to choose what to do. It is a self-care app, not medical treatment." } },
    { '@type': 'Question', name: "Is Anicca an affirmation app?", acceptedAnswer: { '@type': 'Answer', text: "No. An affirmation app gives you a line to repeat. Anicca asks you to notice what is happening, then do one small practice. If you want a large library of affirmations, an app made for that will suit you better." } },
    { '@type': 'Question', name: "What can I do for free?", acceptedAnswer: { '@type': 'Answer', text: "Sits of up to 15 minutes, talks, awareness bells, good deeds, the five precepts and your practice records are free. Longer sits are part of Anicca Pro." } },
    { '@type': 'Question', name: "How much is Anicca Pro?", acceptedAnswer: { '@type': 'Answer', text: "In the US, Anicca Pro is $59.99 a year or $14.99 a month. Prices differ by country. The purchase screen shows your price and renewal terms before you pay." } },
    { '@type': 'Question', name: "How long is the first sit?", acceptedAnswer: { '@type': 'Answer', text: "A sit can be as short as one minute. A bell rings at the start and the end, even with the screen off." } },
    { '@type': 'Question', name: "Who is the elder?", acceptedAnswer: { '@type': 'Answer', text: "The elder is an AI character, and the voice is made with AI. The elder is not a real monk." } },
    { '@type': 'Question', name: "What does Anicca mean?", acceptedAnswer: { '@type': 'Answer', text: "Anicca is the Pāli word for impermanence. Everything changes, including the feeling you are in right now." } },
    { '@type': 'Question', name: "Which iPhones work with Anicca?", acceptedAnswer: { '@type': 'Answer', text: "Any iPhone with iOS 16.6 or later." } },
  ],
};

export default function Page() {
  return (
    <>
      <JsonLd data={jsonLd} />
      <JsonLd data={webPageLd} />
      <JsonLd data={faqLd} />
      <AffirmationLanding locale="en" />
      <nav aria-label="Guides and FAQ" style={{ maxWidth: 960, margin: "0 auto", padding: "24px 16px 48px" }}><h2>Guides and FAQ</h2><ul><li><a href="/best-affirmation-apps">What is the best affirmation app for iPhone in 2026?</a></li><li><a href="/compare/anicca-vs-i-am/">Anicca vs I am</a></li><li><a href="/compare/anicca-vs-thinkup/">Anicca vs ThinkUp</a></li><li><a href="/blog/best-affirmation-apps-2026-11-05">Best affirmation apps for iPhone, tested and compared</a></li><li><a href="/affirmation-app-faq/">Anicca FAQ</a></li><li><a href="/guides/best-free-affirmation-app-iphone/">Best free daily affirmation app for iPhone</a></li><li><a href="/guides/affirmation-reminder-app/">How to set daily affirmation reminders on iPhone</a></li><li><a href="/ja/best-affirmation-apps">アファメーションアプリおすすめ比較（日本語）</a></li><li><a href="/about">About Anicca</a></li></ul></nav>
      <nav aria-label="Stories from the AI elder" style={{ maxWidth: 960, margin: "0 auto", padding: "0 16px 24px" }}><h2>Short Buddhist stories from the AI elder</h2><ul><li><a href="/affirmation-app/elder/second-arrow/">The second arrow is yours not to shoot</a></li><li><a href="/affirmation-app/elder/bedtime-scroll/">Bedtime scrolling and the place to rest</a></li><li><a href="/affirmation-app/elder/hot-coal/">The hot coal: words you are about to throw</a></li><li><a href="/affirmation-app/elder/">All the stories</a></li><li><a href="/sit/?lang=en">Sit with the elder for one minute</a></li></ul></nav>
      <p style={{ maxWidth: 960, margin: "0 auto", padding: "0 16px 48px", fontSize: 14 }}>Last updated <time dateTime="2026-12-29">December 29, 2026</time>.</p>
{/* Buddhist free-first ladder (revenue loop 2027-01-01 07:54 JST): affirmation-app hubs had no paid rung / no image / no Buddhist core. */}
<section style={{ maxWidth: "42rem", margin: "2rem auto 0", padding: "1.5rem 1rem", textAlign: "center" }}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/assets/buddhism/hard-day-practice.svg" alt="Anicca — Buddhist app for hard days" width={160} /><h2>Anicca — Buddhist app for hard days</h2><p>Suffering (<em>dukkha</em>) grows when we cling (<em>upādāna</em>) to what is already changing (<em>anicca</em>): &ldquo;all conditioned things are impermanent&rdquo; (Dhammapada 277). Start free, before paying anything: <a href="/sit/?lang=en&ct=affirmation_app">sit for one minute, free</a>. Only if it helps, the <a href="https://whop.com/checkout/plan_HHeYgZIoZLVWj/">full data + book bundle is $29</a>. Everything we make: <a href="/products/">Anicca products</a>.</p></section>
    </>
  );
}
