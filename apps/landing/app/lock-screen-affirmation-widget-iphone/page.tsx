import type { Metadata } from "next";
import Link from "next/link";
import ResearchPostPage, {
  generateMetadata as blogGenerateMetadata,
} from "../blog/[slug]/page";

// PK-SEO1 (anicca-ops 2026-11-24): the how-to article lives in
// data/research/lock-screen-affirmation-widget-iphone.json and is also served at
// /blog/<slug>. This route publishes it at the root URL the SEO brief asks for,
// /lock-screen-affirmation-widget-iphone, and makes that the canonical URL.
const SLUG = "lock-screen-affirmation-widget-iphone";
const CANONICAL = `https://aniccaai.com/${SLUG}`;
const TITLE = "How to Put an Affirmation on Your iPhone Lock Screen";
// OC-SEO1 (anicca-ops 2026-11-30): the article now follows the blog.theiam.app
// how-to shape (what you need / numbered steps / troubleshooting / try it) and
// links the App Store directly with ct=seo-lockscreen-howto.
const DESCRIPTION =
  "Put a short affirmation on your iPhone Lock Screen in about a minute (iOS 16+): number the steps, pick the widget size, and keep the clock from covering the words.";

export const dynamic = "force-static";

export async function generateMetadata(): Promise<Metadata> {
  const metadata = (await blogGenerateMetadata({
    params: { slug: SLUG },
  })) as Metadata;
  return {
    ...metadata,
    title: TITLE,
    description:
      typeof metadata.description === "string" && metadata.description
        ? metadata.description
        : DESCRIPTION,
    alternates: {
      ...(metadata.alternates ?? {}),
      canonical: CANONICAL,
      // GEO parity (audit 2026-11-25 18:00: this page scored 84/100 with
      // meta 7/11 — has_og_title/has_og_description/has_og_image all false —
      // signals has_rss=false, and brand_entity has_about_link=false).
      // The RSS type and og:image mirror app/layout.tsx and the /account
      // pattern (the real /feed.xml and the real app icon, 1024x1024).
      types: { "application/rss+xml": "https://aniccaai.com/feed.xml" },
    },
    openGraph: {
      title: TITLE,
      description:
        typeof metadata.description === "string" && metadata.description
          ? metadata.description
          : DESCRIPTION,
      url: CANONICAL,
      siteName: "Anicca",
      type: "website",
      images: [
        {
          url: "https://aniccaai.com/anicca-app-icon.png",
          width: 1024,
          height: 1024,
          alt: "Anicca app icon",
        },
      ],
    },
  };
}

// OC-SEO1: FAQPage parity with the sibling /home-screen-affirmation-widget-iphone
// page. Every answer is built ONLY from facts already stated in the article
// itself (data/research/lock-screen-affirmation-widget-iphone.json).
const FAQ_ITEMS: { question: string; answer: string }[] = [
  {
    question: "My Anicca widget is not showing up after I added it. What should I do?",
    answer:
      "Restart your iPhone, check that Anicca has the permissions it asks for, remove and re-add the widget, and make sure you have the latest version from the App Store.",
  },
  {
    question: "How often do the affirmation words change?",
    answer:
      "The line changes on its own through the day. You do not need to do anything; the app refreshes the affirmation so the words stay fresh.",
  },
  {
    question: "Does the Anicca app cost money?",
    answer:
      "Anicca is free to download and has a 3-day trial of the full set of affirmations and reminders. After the trial, continued access is a subscription; the plans and prices are shown on the purchase screen in the app.",
  },
];

const FAQ_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQ_ITEMS.map((item) => ({
    "@type": "Question",
    name: item.question,
    acceptedAnswer: { "@type": "Answer", text: item.answer },
  })),
};

export default async function LockScreenAffirmationWidgetHowToPage() {
  const content = await ResearchPostPage({ params: { slug: SLUG } });
  return (
    <>
      {content}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(FAQ_JSON_LD) }}
      />
      <footer style={{ padding: "2rem 1rem", textAlign: "center" }}>
        <Link href="/home-screen-affirmation-widget-iphone">
          How to add an affirmation widget to your iPhone Home Screen →
        </Link>
        <br />
        <Link href="/standby-affirmations-iphone">
          How to show affirmations in iPhone StandBy mode →
        </Link>
        <br />
        <Link href="/lock-screen-affirmations-iphone">
          Lock screen affirmations: the complete guide →
        </Link>
        <br />
        <Link href="/affirmation-notifications-iphone">
          How to set up affirmation notifications on your iPhone →
        </Link>
        <br />
        <Link href="/about">About Anicca →</Link>
      </footer>
    </>
  );
}
