import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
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
  ANICCA_FACTS,
  USE_SCREENSHOT,
  allUseSlugs,
  findUsePage,
} from "@/lib/aeo/index";

type PageProps = { params: { slug: string } };

export function generateStaticParams() {
  return allUseSlugs().map((slug) => ({ slug }));
}

export function generateMetadata({ params }: PageProps): Metadata {
  const page = findUsePage(params.slug);
  if (!page) return { title: "Page not found | Anicca" };
  const url = `https://aniccaai.com/uses/${page.slug}`;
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

export default function UseDetailPage({ params }: PageProps) {
  const page = findUsePage(params.slug);
  if (!page) notFound();
  const url = `https://aniccaai.com/uses/${page.slug}`;
  const crumbs = [
    { name: "Home", href: "/" },
    { name: "Use cases", href: "/uses" },
    { name: page.h1 },
  ];
  const shot = USE_SCREENSHOT;
  const relatedUseLinks = page.relatedUses
    .map((slug) => findUsePage(slug))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .map((p) => ({ href: `/uses/${p.slug}`, label: p.h1 }));

  return (
    <>
      <JsonLd data={aeoJsonLd({ url, h1: page.h1, description: page.description, faq: page.faq, breadcrumbs: crumbs })} />
      <AeoMain>
        <Breadcrumbs items={crumbs} />
        <h1 className="font-display text-3xl leading-tight md:text-4xl">{page.h1}</h1>
        <p className="mt-4 text-lg leading-relaxed">
          <strong>Short answer:</strong> {page.answer}
        </p>
        <CtaButton ct={`uses_${page.slug}`} />
        <p className="text-sm text-[hsl(var(--text-secondary))]">
          {ANICCA_FACTS.name}, version {ANICCA_FACTS.version} (App Store, checked {page.checked}). Free to download; support tool, not medical treatment.
        </p>

        <section className="mt-10">
          <h2 className="font-display text-2xl">What Anicca does at that moment</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-[15px] leading-relaxed">
            {page.moment.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <figure className="mt-6">
            <img
              src={shot.src}
              alt={shot.alt}
              width={645}
              height={1398}
              className="mx-auto w-[220px] max-w-full rounded-[18px] border border-[hsl(var(--border))]"
              loading="lazy"
            />
            <figcaption className="mt-2 text-center text-xs text-[hsl(var(--text-secondary))]">
              Picture from the App Store page of Anicca.
            </figcaption>
          </figure>
        </section>

        <section className="mt-10">
          <h2 className="font-display text-2xl">Three steps to start</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-[15px] leading-relaxed">
            {page.steps.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ol>
          <CtaButton ct={`uses_${page.slug}`} />
        </section>

        <section className="mt-10 rounded-[14px] border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5">
          <h2 className="font-display text-xl">Honest limits</h2>
          <p className="mt-2 text-[15px] leading-relaxed text-[hsl(var(--text-secondary))]">{page.limits}</p>
          <p className="mt-2 text-[15px] leading-relaxed text-[hsl(var(--text-secondary))]">{ANICCA_FACTS.limits}</p>
          <p className="mt-2 text-[15px] leading-relaxed text-[hsl(var(--text-secondary))]">
            If you are in immediate danger, contact your local emergency services.
          </p>
        </section>

        <FaqBlock faq={page.faq} />

        <RelatedLinks title="Related use cases" links={relatedUseLinks} />
        <RelatedLinks
          title="Related guides"
          links={[
            ...page.relatedGuides,
            { href: "/uses", label: "All use cases" },
            { href: "/alternatives", label: "Alternatives: compare Anicca with other apps" },
            { href: "/models", label: "Models and capabilities" },
          ]}
        />

        <p className="mt-8 text-[15px]">
          <Link href="/affirmation-app" className="underline decoration-[hsl(var(--gold))]/60 underline-offset-4">
            Anicca: the iPhone app
          </Link>
        </p>
        <section className="mt-10 rounded-[14px] border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5">
          <h2 className="font-display text-xl">Start free: a Buddhist practice for hard days</h2>
          <p className="mt-2 text-[15px] leading-relaxed">
            Anicca — Buddhist app for hard days. Suffering (<em>dukkha</em>) grows from clinging (<em>upādāna</em>) to
            what is impermanent (<em>anicca</em>): &ldquo;all conditioned things are impermanent&rdquo; (Dhammapada
            277). Start small:{" "}
            <a href={`/sit/?lang=en&ct=uses_${page.slug}`} className="underline decoration-[hsl(var(--gold))]/60 underline-offset-4">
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
