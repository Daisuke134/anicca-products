import "./manager-home.css";
import { HomeAppStoreCta, HomeLocaleLink } from "./HomeCampaignLinks";
import OntologyLive from "./OntologyLive";

// One page, everything on it. Design language measured from muse.ai
// (2026-12-14): near-white canvas, near-black type, one blue action color,
// a single sans at weight 500 for display, centered column, generous
// whitespace, flat surfaces, pill actions. Principles, not surface copy:
// hierarchy from type size/weight and the neutral ramp, color only where
// it means action or state, nothing to dig for.
// Presimulation: twin-82fe78826d50 (unified population twin, 2026-12-14).

const COPY = {
  en: {
    nav: [
      ["#ontology", "Ontology"],
      ["#how", "How it works"],
      ["#surfaces", "Surfaces"],
      ["#values", "Values"],
    ],
    open: "Open dashboard",
    h1: "End suffering.",
    lead: "Anicca is a Buddhist company founded by Daisuke Narita, who has lived with OCD and clinging since around 2016. We simulate how people respond before acting, then deliver the one intervention that helps — a word, a joke, or silence — to end dukkha, the suffering born of clinging. In the app, Anicca — our cute mascot with a sweet girl's voice — speaks first.",
    cta: "Try Anicca on iOS",
    ctaSub: "Free to download · iOS 17 or later · 6 languages",
    seeLive: "See it live below",
    ontoH: "The whole ontology, live.",
    ontoP: "Every person, surface, intervention and measured response we operate — connected, stale or disconnected, on this page.",
    howH: "Simulate first. Intervene once.",
    steps: [
      ["Ontology", "Situation, stimulus and measured response, joined in one graph."],
      ["Predict", "A unified population twin forecasts how each option lands."],
      ["Choose", "The best intervention wins — including choosing silence."],
      ["Deliver", "It ships on the surface where the moment happens."],
      ["Measure", "The real response is compared against the prediction."],
      ["Learn", "The diff closes the loop back into the twin."],
    ],
    surfH: "One intelligence, every surface.",
    surfaces: [
      ["Apps", "Live", "The iOS app is the first door in. A mascot in front, Manager behind it."],
      ["Socials", "Live", "Daily intervention posts, simulated before posting, measured per surface."],
      ["Livestreams", "Live", "The mascot talks on YouTube Live. Chat becomes intervention data."],
      ["Enterprise", "In development", "Behavior simulation and intervention for organizations."],
    ],
    valuesH: "One flesh.",
    valuesP:
      "What one part learns, the whole body knows. What one part suffers, the whole body feels. One living body, working toward the end of suffering — under the umbrella of Buddhism, loosening clinging wherever it tightens.",
    finalH: "Start where suffering is.",
    finalP: "A three-minute check-in builds your twin. Then Anicca intervenes only when it helps.",
    footer: "Anicca — a Buddhist company. End clinging, end suffering.",
  },
  ja: {
    nav: [
      ["#ontology", "オントロジー"],
      ["#how", "仕組み"],
      ["#surfaces", "面"],
      ["#values", "価値観"],
    ],
    open: "実数ダッシュボード",
    h1: "苦しみを終わらせる。",
    lead: "アニッチャは仏教の会社。創業者は成田大祐（Daisuke Narita）。2016年頃からOCDと執着に苦しんできた痛みが原点です。行動する前に人の反応をシミュレーションし、効く介入を1つだけ届ける。言葉か、笑いか、沈黙か。執着から生まれる苦しみ（dukkha）を終わらせるために。アプリでは、可愛い女の子声のマスコット、アニッチャから声をかけます。",
    cta: "iOSでアニッチャを試す",
    ctaSub: "無料ダウンロード · iOS 17以降 · 6言語",
    seeLive: "下でライブを見る",
    ontoH: "オントロジー全体、ライブで。",
    ontoP: "運用する全ての人・面・介入・実測反応。接続・stale・未接続まで、このページに全部出す。",
    howH: "まずシミュレーション。介入は1回。",
    steps: [
      ["オントロジー", "状況・刺激・実測反応を1つのグラフで結ぶ。"],
      ["予測", "統一人口ツインが各案の着地を予測する。"],
      ["選択", "最良の介入が勝つ。沈黙を選ぶことも含めて。"],
      ["実行", "瞬間が起きる面へ届ける。"],
      ["実測", "現実の反応を予測と比べる。"],
      ["学習", "diffがツインへ戻り、ループが閉じる。"],
    ],
    surfH: "1つの知性、全ての面へ。",
    surfaces: [
      ["アプリ", "公開中", "iOSアプリが最初の入口。前面にマスコット、裏にManager。"],
      ["SNS", "公開中", "毎日の介入投稿。投稿前にシミュレーション、面ごとに実測。"],
      ["ライブ配信", "配信中", "マスコットがYouTube Liveで喋る。チャットが介入データになる。"],
      ["エンタープライズ", "開発中", "組織向けの行動シミュレーションと介入。"],
    ],
    valuesH: "One flesh.",
    valuesP:
      "一部が学んだことは全身が知る。一部が苦しめば全身が感じる。仏教の傘の下で、執着が締め付ける場所を緩めていく。苦しみの終わりに向かう、1つの生きている身体。",
    finalH: "苦しみのある場所から始める。",
    finalP: "3分のチェックインであなたのツインができる。あとは、効く時だけ介入する。",
    footer: "アニッチャ — 仏教の会社。執着を終わらせ、苦しみを終わらせる。",
  },
} as const;

export default function ManagerHome({ locale }: { locale: "en" | "ja" }) {
  const t = COPY[locale];
  const other = locale === "ja" ? "/en" : "/ja";
  return (
    <div className="mh" lang={locale}>
      <header className="mh-nav">
        <a className="mh-brand" href="#">
          <img src="/anicca-app-icon.png" alt="" width="28" height="28" />
          Anicca
        </a>
        <nav aria-label={locale === "ja" ? "主な項目" : "Main"}>
          {t.nav.map(([href, label]) => (
            <a key={href} href={href}>
              {label}
            </a>
          ))}
          <a href="/open">{t.open}</a>
          <HomeLocaleLink to={other}>{locale === "ja" ? "EN" : "日本語"}</HomeLocaleLink>
        </nav>
      </header>

      <main>
        <section className="mh-hero">
          <h1>{t.h1}</h1>
          <p className="mh-lead">{t.lead}</p>
          <div className="mh-actions">
            <HomeAppStoreCta className="mh-cta" locale={locale}>
              {t.cta}
            </HomeAppStoreCta>
            <a className="mh-ghost" href="#ontology">
              {t.seeLive}
            </a>
          </div>
          <p className="mh-sub">{t.ctaSub}</p>
        </section>

        <section id="ontology" className="mh-section">
          <h2>{t.ontoH}</h2>
          <p className="mh-section-lead">{t.ontoP}</p>
          <OntologyLive locale={locale} />
        </section>

        <section id="how" className="mh-section">
          <h2>{t.howH}</h2>
          <ol className="mh-steps">
            {t.steps.map(([title, body], i) => (
              <li key={title}>
                <span className="mh-step-n">{i + 1}</span>
                <div>
                  <h3>{title}</h3>
                  <p>{body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section id="surfaces" className="mh-section">
          <h2>{t.surfH}</h2>
          <div className="mh-cards">
            {t.surfaces.map(([title, state, body]) => (
              <article key={title}>
                <div className="mh-card-head">
                  <h3>{title}</h3>
                  <span className="mh-state">{state}</span>
                </div>
                <p>{body}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="values" className="mh-section mh-values">
          <h2>{t.valuesH}</h2>
          <p>{t.valuesP}</p>
        </section>

        <section className="mh-final">
          <h2>{t.finalH}</h2>
          <p>{t.finalP}</p>
          <HomeAppStoreCta className="mh-cta" locale={locale}>
            {t.cta}
          </HomeAppStoreCta>
          <p className="mh-sub">{t.ctaSub}</p>
        </section>
      </main>

      <footer className="mh-footer">
        <span>{t.footer}</span>
        <span>
          <a href="/open">{t.open}</a> · <a href="/blog">Blog</a> ·{" "}
          <a href={locale === "ja" ? "/work/ja" : "/work"}>{locale === "ja" ? "会社・自治体の方へ" : "For work"}</a> ·{" "}
          <HomeLocaleLink to={other}>{locale === "ja" ? "EN" : "日本語"}</HomeLocaleLink>
        </span>
      </footer>
    </div>
  );
}
