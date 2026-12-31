import AffirmationLanding from '@/components/affirmation/AffirmationLanding';
import JsonLd from '@/components/JsonLd';

export const metadata = {
  title: "アニッチャ｜前向きな言葉のかわりに、AIの長老と小さな修行をひとつ（無料iPhoneアプリ）",
  description:
    "アニッチャは、AIの長老がその時間に合う小さな仏教の修行をひとつ渡すiPhoneアプリです。短い説法、気づきの鐘、1分からの瞑想、善いこと。ダウンロードは無料。",
  alternates: {
    canonical: 'https://aniccaai.com/affirmation-app/ja',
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
    appArgument: 'https://aniccaai.com/affirmation-app/ja',
  },
};

const APP_STORE_URL_JP = 'https://apps.apple.com/jp/app/id6755129214';

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'アニッチャ 仏教のAI長老（Anicca）',
  applicationCategory: 'HealthApplication',
  operatingSystem: 'iOS 16.6+',
  inLanguage: 'ja',
  url: 'https://aniccaai.com/affirmation-app/ja',
  description: metadata.description,
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  downloadUrl: `${APP_STORE_URL_JP}?pt=93486075&ct=affirmation_app_ja&mt=8`,
  sameAs: [APP_STORE_URL_JP],
  publisher: { '@type': 'Organization', name: 'Anicca', url: 'https://aniccaai.com' },
};

const faqLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    { '@type': 'Question', name: "アニッチャとは？", acceptedAnswer: { '@type': 'Answer', text: "テーラワーダ仏教の教えをもとに話すAIの長老がいる、iPhoneアプリです。朝は短い説法、昼は気づきの鐘、夜は五戒の振り返り。その時間に合うものを、長老がひとつ渡します。何をするか選ばなくて大丈夫です。医療ではなく、セルフケアのアプリです。" } },
    { '@type': 'Question', name: "アファメーションのアプリですか？", acceptedAnswer: { '@type': 'Answer', text: "いいえ。アファメーションのアプリは、くり返す言葉をくれます。アニッチャは、いま起きていることに気づいて、小さな修行をひとつするアプリです。言葉をたくさん読みたい方には、アファメーション専用のアプリが合います。" } },
    { '@type': 'Question', name: "無料で何ができますか？", acceptedAnswer: { '@type': 'Answer', text: "一回15分までの瞑想、説法、気づきの鐘、善いこと、五戒、修行の記録が無料です。もっと長い瞑想はAnicca Proに入っています。" } },
    { '@type': 'Question', name: "Anicca Proの料金は？", acceptedAnswer: { '@type': 'Answer', text: "日本では年6,000円、または月1,500円です。国によって変わります。支払う前の画面に、料金と更新の条件が出ます。" } },
    { '@type': 'Question', name: "最初の瞑想は何分ですか？", acceptedAnswer: { '@type': 'Answer', text: "1分からです。始まりと終わりに鐘が鳴ります。画面を消しても続きます。" } },
    { '@type': 'Question', name: "長老はだれですか？", acceptedAnswer: { '@type': 'Answer', text: "AIのキャラクターです。声もAIが作っています。本物のお坊さんではありません。" } },
    { '@type': 'Question', name: "アニッチャの意味は？", acceptedAnswer: { '@type': 'Answer', text: "パーリ語で「無常」、すべては変わっていくという意味です。いまの気持ちも、そのひとつです。" } },
    { '@type': 'Question', name: "どのiPhoneで使えますか？", acceptedAnswer: { '@type': 'Answer', text: "iOS 16.6以降のiPhoneで使えます。" } },
  ],
};

export default function Page() {
  return (
    <>
      <JsonLd data={jsonLd} />
      <JsonLd data={faqLd} />
      <AffirmationLanding locale="ja" />
      <nav aria-label="ガイドと会社情報" style={{ maxWidth: 960, margin: "0 auto", padding: "24px 16px 48px" }}><h2>ガイドと会社情報</h2><ul><li><a href="/affirmation-app/ja/a">悩み別アファメーションガイド</a></li><li><a href="/best-affirmation-apps">アファメーションアプリおすすめ比較</a></li><li><a href="/ja/best-affirmation-apps">アファメーションアプリ比較（日本語）</a></li><li><a href="/compare/anicca-vs-i-am/">Anicca vs I am</a></li><li><a href="/compare/anicca-vs-thinkup/">Anicca vs ThinkUp</a></li><li><a href="/about/ja">Aniccaについて</a></li></ul></nav>
      <nav aria-label="AIの長老の短い話" style={{ maxWidth: 960, margin: "0 auto", padding: "0 16px 24px" }}><h2>AIの長老の、短い仏教の話</h2><ul><li><a href="/ja/affirmation-app/elder/second-arrow/">二本目の矢は、射なくていい</a></li><li><a href="/ja/affirmation-app/elder/bedtime-scroll/">寝る前のスマホに休む場所はない</a></li><li><a href="/ja/affirmation-app/elder/hot-coal/">言い返す前に: 熱い炭は自分の手を焼く</a></li><li><a href="/ja/affirmation-app/elder/">話をぜんぶ見る</a></li><li><a href="/sit/?lang=ja">1分だけ、長老と座る</a></li></ul></nav>
      <p style={{ maxWidth: 960, margin: "0 auto", padding: "0 16px 48px", fontSize: 14 }}>最終更新 <time dateTime="2026-12-29">2026年12月29日</time>。</p>
{/* Buddhist free-first ladder (revenue loop 2027-01-01 07:54 JST): affirmation-app hubs had no paid rung / no image / no Buddhist core. */}
<section style={{ maxWidth: "42rem", margin: "2rem auto 0", padding: "1.5rem 1rem", textAlign: "center" }}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/assets/buddhism/hard-day-practice.svg" alt="Anicca — Buddhist app for hard days" width={160} /><h2>Anicca — Buddhist app for hard days</h2><p>苦しみ（<em>dukkha</em>）は、変わりゆくもの（<em>anicca</em>）への執着（<em>upādāna</em>）から生まれます。「諸行は無常である」（ダンマパダ277）。まず無料で：<a href="/sit/?lang=ja&ct=ja_affirmation_app">1分だけ座る（無料）</a>。役に立ったら<a href="https://whop.com/checkout/plan_HHeYgZIoZLVWj/">データ＋書籍バンドル $29</a>。全製品は<a href="/products/">Anicca products</a>。</p></section>
    </>
  );
}
