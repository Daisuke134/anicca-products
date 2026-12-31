import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import {
  AeoMain,
  Breadcrumbs,
  CheckedLine,
  CtaButton,
  FaqBlock,
  RelatedLinks,
  aeoJsonLd,
} from "@/components/aeo/AeoShared";
import {
  AEO_CHECKED,
  ANICCA_FACTS,
  allAlternativeSlugs,
  findAlternativePage,
} from "@/lib/aeo/index";

type PageProps = { params: { slug: string } };

export function generateStaticParams() {
  return allAlternativeSlugs().map((slug) => ({ slug }));
}

export function generateMetadata({ params }: PageProps): Metadata {
  const page = findAlternativePage(params.slug);
  if (!page) return { title: "Page not found | Anicca" };
  const url = `https://aniccaai.com/alternatives/${page.slug}`;
  return {
    title: page.title,
    description: page.description,
    alternates: { canonical: url, types: { "application/rss+xml": "https://aniccaai.com/feed.xml" } },
    openGraph: {
      title: page.title,
      description: page.description,
      url,
      type: "article",
      images: [{ url: "https://aniccaai.com/anicca-app-icon.png", width: 1024, height: 1024, alt: "Anicca app icon" }],
    },
  };
}

export default function AlternativeDetailPage({ params }: PageProps) {
  const page = findAlternativePage(params.slug);
  if (!page) notFound();
  const url = `https://aniccaai.com/alternatives/${page.slug}`;
  const crumbs = [
    { name: "Home", href: "/" },
    { name: "Alternatives", href: "/alternatives" },
    { name: page.h1 },
  ];

  const rows: [string, string, string][] = [
    ["What it is", ANICCA_FACTS.whatItIs, page.what],
    ["Price / free tier", ANICCA_FACTS.price, page.priceFreeTier],
    ["How it reaches you", ANICCA_FACTS.timing, page.timing],
    ["Widgets / Live Activity", ANICCA_FACTS.widgets, page.widgets],
    ["Platforms", ANICCA_FACTS.platforms, page.platforms],
    ["Privacy", ANICCA_FACTS.privacy, page.privacy],
    [
      `Listed facts (checked ${page.checked})`,
      `Version ${ANICCA_FACTS.version} (${ANICCA_FACTS.versionDate}, checked ${AEO_CHECKED}), ${ANICCA_FACTS.rating} from ${ANICCA_FACTS.ratingCount} rating, ${ANICCA_FACTS.minOs} — US App Store listing.`,
      `${page.seller}, version ${page.version}, updated ${page.updated}, ${page.rating} from ${page.ratingCount.toLocaleString("en-US")} ratings, ${page.minOs} — US App Store listing.`,
    ],
  ];

  const related = page.relatedAlternatives
    .map((slug) => findAlternativePage(slug))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .map((p) => ({ href: `/alternatives/${p.slug}`, label: p.h1 }));

  return (
    <>
      <JsonLd data={aeoJsonLd({ url, h1: page.h1, description: page.description, faq: page.faq, breadcrumbs: crumbs })} />
      <AeoMain>
        <Breadcrumbs items={crumbs} />
        <h1 className="font-display text-3xl leading-tight md:text-4xl">{page.h1}</h1>
        <p className="mt-4 text-lg leading-relaxed">
          <strong>Short answer:</strong> {page.answer}
        </p>
        <CtaButton ct={`alt_${page.slug}`} />

        <section className="mt-10">
          <h2 className="font-display text-2xl">Anicca vs {page.name}: side by side</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-[14px] leading-relaxed">
              <thead>
                <tr className="border-b border-[hsl(var(--border))]">
                  <th className="w-[180px] py-2 pr-3 align-top font-semibold"> </th>
                  <th className="py-2 pr-3 align-top font-semibold">Anicca</th>
                  <th className="py-2 align-top font-semibold">{page.name}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(([label, aniccaText, competitorText]) => (
                  <tr key={label} className="border-b border-[hsl(var(--border))]">
                    <th className="py-3 pr-3 align-top font-semibold">{label}</th>
                    <td className="py-3 pr-3 align-top">{aniccaText}</td>
                    <td className="py-3 align-top text-[hsl(var(--text-secondary))]">{competitorText}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-sm text-[hsl(var(--text-secondary))]">
            {page.name} listing: <a href={page.appStoreUrl} rel="nofollow noopener" className="underline">US App Store</a> (checked {page.checked}). Plan prices are shown in each app; we did not re-verify them here.
          </p>
          <CtaButton ct={`alt_${page.slug}`} />
        </section>

        <section className="mt-10 grid gap-4 md:grid-cols-2">
          <div className="rounded-[14px] border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5">
            <h2 className="font-display text-xl">Best for: {page.name}</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-[hsl(var(--text-secondary))]">{page.bestForCompetitor}</p>
          </div>
          <div className="rounded-[14px] border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5">
            <h2 className="font-display text-xl">Best for: Anicca</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-[hsl(var(--text-secondary))]">{page.bestForAnicca}</p>
          </div>
        </section>

        <section className="mt-10 rounded-[14px] border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5">
          <h2 className="font-display text-xl">Honest limits of Anicca</h2>
          <p className="mt-2 text-[15px] leading-relaxed text-[hsl(var(--text-secondary))]">{page.aniccaLimits}</p>
          <p className="mt-2 text-[15px] leading-relaxed text-[hsl(var(--text-secondary))]">{ANICCA_FACTS.limits}</p>
        </section>

        <FaqBlock faq={page.faq} />

        <RelatedLinks title="Related alternatives" links={related} />
        <RelatedLinks
          title="More"
          links={[
            { href: "/alternatives", label: "All alternatives" },
            { href: "/uses", label: "Use cases: what Anicca is for" },
            { href: "/models", label: "Models and capabilities" },
            { href: "/affirmation-app", label: "Anicca: the iPhone app" },
          ]}
        />

        <section className="mt-10 rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5">
          <h2 className="font-display text-xl">Start free: a Buddhist practice for hard days</h2>
          <p className="mt-2 text-base leading-relaxed">
            Anicca — Buddhist app for hard days. Suffering (<em>dukkha</em>) grows from clinging (<em>upādāna</em>) to
            what is impermanent (<em>anicca</em>): &ldquo;all conditioned things are impermanent&rdquo; (Dhammapada
            277). Start small:{" "}
            <a href={`/sit/?lang=en&ct=alt_${page.slug}`} className="underline decoration-[hsl(var(--gold))]/60 underline-offset-4">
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
        <CheckedLine checked={page.checked} />
      </AeoMain>
    </>
  );
}
