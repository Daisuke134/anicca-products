// astryx-exception-file: landing pages use the shared globals.css color roles (same as /inquiry and the home page); moving the whole landing app to Astryx web tokens is a separate site-wide change
import { CTA } from '@/components/site/taste/CTA';

type Locale = 'en' | 'ja';

const FORM = '/inquiry?offer=trial';

const T = {
  en: {
    brand: 'Anicca for work',
    h1: ['Help people do', 'what they meant to do.'],
    sub: 'For apps, employers and cities. Anicca decides when to say one small thing, and when to stay quiet.',
    cta: 'Ask about a four-week trial',
    who: 'Who it is for',
    people: [
      ['Apps', 'Your habit, sobriety, sleep or money app asks us before it sends a nudge. We answer “speak now”, with one short sentence, or “wait”.'],
      ['Employers and health insurers', 'Your people choose one habit of their own, such as alcohol-free days, a walk or sleep. You see group numbers, never one person’s record.'],
      ['Cities and public programmes', 'The same support for the people who join your programme, starting with one habit and one clear number.'],
    ],
    how: 'The first four weeks',
    steps: [
      ['Before we start', 'We agree on one habit, one number to watch, and who has said yes to taking part.'],
      ['For four weeks', 'By chance, some moments get a nudge and some stay quiet. That is how we can tell whether the nudge helped.'],
      ['At the end', 'You get one page with both sides, including the case where it did not help. Then you decide whether to go on.'],
    ],
    price: 'The four weeks are free for the first apps. For employers, insurers and cities, we agree on the price before anything starts.',
    keep: 'What we keep to',
    rules: [
      'We support habits. This is not medical care or treatment.',
      'We never help an app push people to drink, bet, spend or stay longer.',
      'When someone says stop, we stop.',
      'We do not need names, email addresses or diary text.',
      'We do not train on your people’s data unless they agree to it.',
    ],
    now: 'Where we are today',
    nowText: 'We have no partner results yet, and we are looking for the first partners. The part that decides runs on our own server today, and we are connecting it to Anicca, our iPhone app.',
    app: 'See the iPhone app',
    appHref: '/en',
    lang: '日本語',
    langHref: '/work/ja',
  },
  ja: {
    brand: 'Anicca 会社・自治体の方へ',
    h1: ['やろうと思ったことを、', 'できる毎日に。'],
    sub: 'アプリ、会社、自治体のために。いま短いひとことをかけるか、そっと待つかを、アニッチャが決めます。',
    cta: '4週間のお試しを相談する',
    who: 'こんな方に',
    people: [
      ['アプリを作っている方', '習慣、お酒、睡眠、お金などのアプリが、通知を送る前にアニッチャに聞きます。「いま声をかける」なら短いひとこと、そうでなければ「待つ」と返します。'],
      ['会社、健康保険組合の方', 'お酒を飲まない日、散歩、睡眠など、社員の方が自分で1つ選びます。お見せするのは全体の数だけです。1人ずつの記録はお見せしません。'],
      ['自治体の方', '事業に参加する方に、同じ手伝いをします。1つの習慣と、1つの分かりやすい数から始めます。'],
    ],
    how: '最初の4週間',
    steps: [
      ['始める前', '手伝う習慣を1つ、見る数を1つ決めます。参加していいと言った方だけで始めます。'],
      ['4週間', '声をかける時と、かけない時を、くじ引きのように分けます。そうすると、声かけが役に立ったかが分かります。'],
      ['終わったら', '両方の結果を1枚にしてお渡しします。役に立たなかった時も、そのまま書きます。続けるかは、それを見て決めてください。'],
    ],
    price: '最初のアプリの方は、4週間無料です。会社、健康保険組合、自治体の方とは、始める前に料金を決めます。',
    keep: '守ること',
    rules: [
      '習慣のお手伝いです。医療や治療ではありません。',
      'お酒、賭けごと、買い物、アプリの使いすぎを増やす手伝いはしません。',
      'やめてほしいと言われたら、すぐにやめます。',
      '名前、メールアドレス、日記の文章はいただきません。',
      'ご本人の許しがない限り、データをAIの学習に使いません。',
    ],
    now: 'いまの状況',
    nowText: 'ほかの会社と一緒に試した結果は、まだありません。最初に試してくださる方を探しています。声をかけるかを決める仕組みは、いまアニッチャのサーバーで動いています。iPhoneアプリ「アニッチャ」にも、つないでいるところです。',
    app: 'iPhoneアプリを見る',
    appHref: '/ja',
    lang: 'English',
    langHref: '/work',
  },
} as const;

const H2 = 'font-display text-2xl font-semibold text-[hsl(var(--text-primary))]';
const BODY = 'text-base leading-relaxed text-[hsl(var(--text-secondary))]';
const LINK = 'inline-flex min-h-[44px] items-center underline underline-offset-4';

function Rows({ rows }: { rows: ReadonlyArray<readonly [string, string]> }) {
  return (
    <dl className="mt-6 border-b border-[hsl(var(--border))]">
      {rows.map(([name, text]) => (
        <div key={name} className="grid gap-2 border-t border-[hsl(var(--border))] py-6 md:grid-cols-[14rem_1fr] md:gap-10">
          <dt className="font-semibold text-[hsl(var(--text-primary))]">{name}</dt>
          <dd className={BODY}>{text}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function WorkLanding({ locale }: { locale: Locale }) {
  const t = T[locale];
  return (
    <main lang={locale} className="mx-auto w-full max-w-[60rem] px-4 py-10 md:py-16">
      <nav className="flex items-center justify-between text-sm text-[hsl(var(--text-secondary))]">
        <span>{t.brand}</span>
        <a href={t.langHref} className={LINK}>{t.lang}</a>
      </nav>

      <h1 className="mt-10 font-display text-4xl font-semibold leading-tight tracking-tight text-balance text-[hsl(var(--text-primary))] [word-break:auto-phrase] md:text-6xl">
        <span className="inline-block">{t.h1[0]}</span> <span className="inline-block">{t.h1[1]}</span>
      </h1>
      <p className="mt-6 max-w-[50ch] text-lg leading-relaxed text-[hsl(var(--text-secondary))]">{t.sub}</p>
      <div className="mt-8"><CTA href={FORM}>{t.cta}</CTA></div>

      <section className="mt-16">
        <h2 className={H2}>{t.who}</h2>
        <Rows rows={t.people} />
      </section>

      <section className="mt-16">
        <h2 className={H2}>{t.how}</h2>
        <Rows rows={t.steps} />
        <p className={`mt-6 ${BODY}`}>{t.price}</p>
      </section>

      <section className="mt-16">
        <h2 className={H2}>{t.keep}</h2>
        <ul className={`mt-6 list-disc space-y-2 pl-6 ${BODY}`}>
          {t.rules.map(rule => <li key={rule}>{rule}</li>)}
        </ul>
      </section>

      <section className="mt-16">
        <h2 className={H2}>{t.now}</h2>
        <p className={`mt-6 ${BODY}`}>{t.nowText}</p>
        <div className="mt-8"><CTA href={FORM}>{t.cta}</CTA></div>
        <p className="mt-6 text-sm text-[hsl(var(--text-secondary))]">
          <a href={t.appHref} className={LINK}>{t.app}</a>
        </p>
      </section>
    </main>
  );
}
