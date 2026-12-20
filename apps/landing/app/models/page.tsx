import type { Metadata } from "next";
import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import { AeoMain, Breadcrumbs, CheckedLine, CtaButton, aeoJsonLd } from "@/components/aeo/AeoShared";
import { MODEL_PAGES, MODELS_HUB } from "@/lib/aeo/index";

const URL = "https://aniccaai.com/models";

export const metadata: Metadata = {
  title: MODELS_HUB.title,
  description: MODELS_HUB.description,
  alternates: { canonical: URL, types: { "application/rss+xml": "https://aniccaai.com/feed.xml" } },
  openGraph: {
    title: MODELS_HUB.title,
    description: MODELS_HUB.description,
    url: URL,
    type: "website",
    images: [{ url: "https://aniccaai.com/anicca-app-icon.png", width: 1024, height: 1024, alt: "Anicca app icon" }],
  },
};

export default function ModelsHubPage() {
  const crumbs = [{ name: "Home", href: "/" }, { name: "Models and capabilities" }];
  return (
    <>
      <JsonLd data={aeoJsonLd({ url: URL, h1: MODELS_HUB.h1, description: MODELS_HUB.description, faq: [], breadcrumbs: crumbs })} />
      <AeoMain>
        <Breadcrumbs items={crumbs} />
        <h1 className="font-display text-3xl leading-tight md:text-4xl">{MODELS_HUB.h1}</h1>
        <p className="mt-4 text-lg leading-relaxed">{MODELS_HUB.intro}</p>
        <CtaButton ct="models_hub" />
        <section className="mt-10">
          <h2 className="font-display text-2xl">Capability notes</h2>
          <ul className="mt-4 space-y-5">
            {MODEL_PAGES.map((p) => (
              <li key={p.slug} className="rounded-[14px] border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5">
                <h3 className="font-display text-lg">
                  <Link href={`/models/${p.slug}`} className="hover:underline">
                    {p.h1}
                  </Link>
                </h3>
                <p className="mt-2 text-[15px] leading-relaxed text-[hsl(var(--text-secondary))]">{p.answer}</p>
              </li>
            ))}
            <li className="rounded-[14px] border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5">
              <h3 className="font-display text-lg">
                <Link href={MODELS_HUB.quizLink.href} className="hover:underline">
                  {MODELS_HUB.quizLink.label}
                </Link>
              </h3>
              <p className="mt-2 text-[15px] leading-relaxed text-[hsl(var(--text-secondary))]">{MODELS_HUB.quizLink.note}</p>
            </li>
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
              <Link href="/alternatives" className="underline decoration-[hsl(var(--gold))]/60 underline-offset-4">
                Alternatives: compare Anicca with other apps
              </Link>
            </li>
            <li>
              <Link href="/affirmation-app" className="underline decoration-[hsl(var(--gold))]/60 underline-offset-4">
                Anicca: the iPhone app
              </Link>
            </li>
          </ul>
        </section>
        <CheckedLine checked="2026-12-20" />
      </AeoMain>
    </>
  );
}
