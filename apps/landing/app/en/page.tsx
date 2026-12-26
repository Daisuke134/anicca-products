import type { Metadata } from "next";
import ManagerHome from "@/components/site/ManagerHome";
import JsonLd from "@/components/JsonLd";
import Link from "next/link";

const KEY_LINKS: [string, string][] = [
  ["/open", "Open dashboard: live revenue, costs, profit and metrics"],
  ["/products/", "Products: ebooks and software by Anicca (buy via Stripe)"],
  ["https://whop.com/anicca-ac43/ai-monk-database-free-sample/", "Free sample: AI Monk Database on Whop ($0, Buddhist monk creators)"],
  ["/affirmation-app", "Anicca: daily affirmation app for iPhone"],
  ["/best-affirmation-apps", "Best affirmation apps compared"],
  ["/guides/", "Guides"],
  ["/guides/best-free-affirmation-app-iphone/", "Best free affirmation app for iPhone"],
  ["/guides/compare/affirmation-apps/", "Affirmation apps compared"],
  ["/guides/compare/gratitude-journal-apps/", "Gratitude journal apps compared"],
  ["/guides/compare/text-message-interpreter-apps/", "Text message interpreter apps compared"],
  ["/affirmation-app-faq/", "Anicca FAQ"],
  ["/honne", "Honne: what does this text really mean?"],
  ["/thankful", "Thankful: simple gratitude journal"],
  ["/tools/social-jet-lag-calculator", "Social jet lag calculator"],
  ["/blog", "All articles"],
];

const DESCRIPTION =
  "Anicca is a Buddhist company founded by Daisuke Narita, a solo founder who has lived with OCD and clinging since around 2016. Anicca (Pali for impermanence) builds simulation-based interventions that end dukkha — suffering born of clinging. Affirmations are one intervention among many, delivered through the Anicca iPhone app.";

export const metadata: Metadata = {
  title: "End suffering — Anicca, the simulation and intervention company",
  description: DESCRIPTION,
  alternates: {
    canonical: "https://aniccaai.com/en",
    languages: {
      en: "https://aniccaai.com/en",
      ja: "https://aniccaai.com/ja",
      "x-default": "https://aniccaai.com/en",
    },
  },
  openGraph: {
    title: "End suffering — Anicca, the simulation and intervention company",
    description: DESCRIPTION,
    url: "https://aniccaai.com/en",
    type: "website",
    locale: "en_US",
    alternateLocale: ["ja_JP"],
    siteName: "Anicca",
  },
  twitter: {
    card: "summary",
    title: "End suffering — Anicca, the simulation and intervention company",
    description: DESCRIPTION,
  },
};

export default function Page() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "Anicca",
          url: "https://aniccaai.com/en",
          description: DESCRIPTION,
          inLanguage: "en",
          publisher: {
            "@type": "Organization",
            name: "Anicca",
            url: "https://aniccaai.com",
            logo: "https://aniccaai.com/anicca-app-icon.png",
          },
        }}
      />
      <ManagerHome locale="en" />
      <section aria-label="Anicca app" style={{ maxWidth: 760, margin: "0 auto", padding: "32px 16px 0", lineHeight: 1.75 }}>
        <h2 style={{ fontSize: 20, marginBottom: 8 }}>Anicca – Daily Affirmations (iPhone app)</h2>
        <p>Anicca – Daily Affirmations is a free iPhone app that puts one short, believable affirmation on your Lock Screen every day. You pick from 13 self-care topics, such as anxiety, self-doubt and overthinking, and the app sends gentle cards by notification and widget. There are no streaks and nothing to catch up on when you miss a day. <Link href="/affirmation-app">See the Anicca app page →</Link></p>
      </section>
      <nav aria-label="Apps and guides" style={{ maxWidth: 960, margin: "0 auto", padding: "24px 16px 48px" }}>
        <h2 style={{ fontSize: 18, marginBottom: 12 }}>Apps and guides</h2>
        <ul style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))", gap: 8, listStyle: "none", padding: 0 }}>
          {KEY_LINKS.map(([href, label]) => (
            <li key={href}><Link href={href}>{label}</Link></li>
          ))}
        </ul>
      </nav>
      <footer style={{ maxWidth: 960, margin: "0 auto", padding: "0 16px 48px", lineHeight: 1.75 }}>
        <p>
          Creator tools on Capafy: start free with{" "}
          <a href="https://capafy.ai/agent/7095835081">Free Clip Map</a> (US$0.00), then win the opening with{" "}
          <a href="https://capafy.ai/agent/8123079349">Hook Lab</a>.
        </p>
      </footer>
    </>
  );
}
