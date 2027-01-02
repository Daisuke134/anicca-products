import type { Metadata } from "next";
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
import { allModelSlugs, findModelPage } from "@/lib/aeo/index";

type PageProps = { params: { slug: string } };

export function generateStaticParams() {
  return allModelSlugs().map((slug) => ({ slug }));
}

export function generateMetadata({ params }: PageProps): Metadata {
  const page = findModelPage(params.slug);
  if (!page) return { title: "Page not found | Anicca" };
  const url = `https://aniccaai.com/models/${page.slug}`;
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

export default function ModelDetailPage({ params }: PageProps) {
  const page = findModelPage(params.slug);
  if (!page) notFound();
  const url = `https://aniccaai.com/models/${page.slug}`;
  const crumbs = [
    { name: "Home", href: "/" },
    { name: "Models and capabilities", href: "/models" },
    { name: page.h1 },
  ];

  return (
    <>
      <JsonLd data={aeoJsonLd({ url, h1: page.h1, description: page.description, faq: page.faq, breadcrumbs: crumbs })} />
      <AeoMain>
        <Breadcrumbs items={crumbs} />
        <h1 className="font-display text-3xl leading-tight md:text-4xl">{page.h1}</h1>
        <p className="mt-4 text-lg leading-relaxed">
          <strong>Short answer:</strong> {page.answer}
        </p>
        <CtaButton ct={`models_${page.slug}`} />

        {page.sections.map((section) => (
          <section key={section.heading} className="mt-10">
            <h2 className="font-display text-2xl">{section.heading}</h2>
            {section.body.map((paragraph) => (
              <p key={paragraph} className="mt-3 text-[15px] leading-relaxed text-[hsl(var(--text-secondary))]">
                {paragraph}
              </p>
            ))}
          </section>
        ))}

        <CtaButton ct={`models_${page.slug}`} />
        <FaqBlock faq={page.faq} />
        <RelatedLinks title="Related pages" links={page.related} />
        <RelatedLinks
          title="More"
          links={[
            { href: "/models", label: "All model and capability notes" },
            { href: "/uses", label: "Use cases: what Anicca is for" },
            { href: "/alternatives", label: "Alternatives: compare Anicca with other apps" },
            { href: "/affirmation-app", label: "Anicca: the iPhone app" },
          ]}
        />
        <section className="mt-10"><img src="/assets/buddhism/hard-day-practice.svg" alt="A quiet one-minute Buddhist practice for a hard day" width={640} height={360} /><h2 className="font-display text-2xl">Anicca — Buddhist app for hard days</h2><p className="mt-3 text-[15px] leading-relaxed">Hard days are dukkha: clinging (upādāna) to what is anicca, impermanent, and cannot be held. &ldquo;All conditioned things are impermanent&rdquo; (Dhammapada 277). Start free, before paying anything: <a href={`/sit/?lang=en&ct=models_${page.slug}_sit`}>sit for one minute, free</a>. Everything we make, including the paid bundle, is at <a href="/products/">/products/</a>.</p></section>
        <CheckedLine checked={page.checked} />
      </AeoMain>
    </>
  );
}
