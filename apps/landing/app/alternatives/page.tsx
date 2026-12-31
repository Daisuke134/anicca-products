import type { Metadata } from "next";
import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import { AeoMain, Breadcrumbs, CheckedLine, CtaButton, aeoJsonLd } from "@/components/aeo/AeoShared";
import { ALTERNATIVE_PAGES, ALTERNATIVES_HUB } from "@/lib/aeo/index";

const URL = "https://aniccaai.com/alternatives";

export const metadata: Metadata = {
  title: ALTERNATIVES_HUB.title,
  description: ALTERNATIVES_HUB.description,
  alternates: { canonical: URL, types: { "application/rss+xml": "https://aniccaai.com/feed.xml" } },
  openGraph: {
    title: ALTERNATIVES_HUB.title,
    description: ALTERNATIVES_HUB.description,
    url: URL,
    type: "website",
    images: [{ url: "https://aniccaai.com/anicca-app-icon.png", width: 1024, height: 1024, alt: "Anicca app icon" }],
  },
};

function firstSentence(text: string): string {
  const i = text.indexOf(". ");
  return i === -1 ? text : text.slice(0, i + 1);
}

export default function AlternativesHubPage() {
  const crumbs = [{ name: "Home", href: "/" }, { name: "Alternatives" }];
  return (
    <>
      <JsonLd data={aeoJsonLd({ url: URL, h1: ALTERNATIVES_HUB.h1, description: ALTERNATIVES_HUB.description, faq: [], breadcrumbs: crumbs })} />
      <AeoMain>
        <Breadcrumbs items={crumbs} />
        <h1 className="font-display text-3xl leading-tight md:text-4xl">{ALTERNATIVES_HUB.h1}</h1>
        <p className="mt-4 text-lg leading-relaxed">{ALTERNATIVES_HUB.intro}</p>
        <CtaButton ct="alternatives_hub" />
        <section className="mt-10">
          <h2 className="font-display text-2xl">Alternatives compared</h2>
          <ul className="mt-4 space-y-5">
            {ALTERNATIVE_PAGES.map((p) => (
              <li key={p.slug} className="rounded-[14px] border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5">
                <h3 className="font-display text-lg">
                  <Link href={`/alternatives/${p.slug}`} className="hover:underline">
                    {p.h1}
                  </Link>
                </h3>
                <p className="mt-2 text-[15px] leading-relaxed text-[hsl(var(--text-secondary))]">{firstSentence(p.answer)}</p>
                <p className="mt-2 text-sm text-[hsl(var(--text-secondary))]">
                  {p.appStoreName}: {p.rating} from {p.ratingCount.toLocaleString("en-US")} ratings, version {p.version}, updated {p.updated} (checked {p.checked}; App Store listing).
                </p>
              </li>
            ))}
          </ul>
        </section>
        <section className="mt-10 rounded-[14px] border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5">
          <h2 className="font-display text-xl">More ways to understand Anicca</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-[15px]">
            <li>
              <Link href="/uses" className="underline decoration-[hsl(var(--gold))]/60 underline-offset-4">
                Use cases: what Anicca is for
              </Link>
            </li>
            <li>
              <Link href="/models" className="underline decoration-[hsl(var(--gold))]/60 underline-offset-4">
                Models and capabilities
              </Link>
            </li>
            <li>
              <Link href="/affirmation-app" className="underline decoration-[hsl(var(--gold))]/60 underline-offset-4">
                Anicca: the iPhone app
              </Link>
            </li>
          </ul>
        </section>

        <section className="mt-10 rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5">
          <h2 className="font-display text-xl">Start free: a Buddhist practice for hard days</h2>
          <p className="mt-2 text-base leading-relaxed">
            Anicca — Buddhist app for hard days. Suffering (<em>dukkha</em>) grows from clinging (<em>upādāna</em>) to
            what is impermanent (<em>anicca</em>): &ldquo;all conditioned things are impermanent&rdquo; (Dhammapada
            277). Start small:{" "}
            <a href="/sit/?lang=en&ct=alternatives_hub" className="underline decoration-[hsl(var(--gold))]/60 underline-offset-4">
              sit for one minute, free
            </a>{" "}
            today. Only if it helps, the{" "}
            <a href="https://whop.com/checkout/plan_HHeYgZIoZLVWj/" className="underline decoration-[hsl(var(--gold))]/60 underline-offset-4">
              full data + book bundle is $29
            </a>
            . Everything we make:{" "}
            <Link href="/products/" className="underline decoration-[hsl(var(--gold))]/60 underline-offset-4">
              Anicca products
            </Link>
            .
          </p>
        </section>
        <CheckedLine checked="2026-12-20" />
      </AeoMain>
    </>
  );
}
