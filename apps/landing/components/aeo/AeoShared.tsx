import Link from "next/link";
import Footer from "@/components/site/Footer";
import type { AeoFaq, AeoLink } from "@/lib/aeo/uses";
import { aeoGoUrl } from "@/lib/aeo/index";

export type Crumb = { name: string; href?: string };

const CTA_CLASS =
  "inline-flex items-center justify-center rounded-full border border-[hsl(var(--gold))]/60 bg-[hsl(var(--gold))]/15 px-6 py-3 text-sm font-semibold text-[hsl(var(--text-primary))] transition-colors hover:bg-[hsl(var(--gold))]/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[hsl(var(--gold))]";

const LINK_CLASS =
  "text-[hsl(var(--text-primary))] underline decoration-[hsl(var(--gold))]/60 underline-offset-4 hover:decoration-[hsl(var(--gold))]";

export function aeoJsonLd({
  url,
  h1,
  description,
  faq,
  breadcrumbs,
}: {
  url: string;
  h1: string;
  description: string;
  faq: AeoFaq[];
  breadcrumbs: Crumb[];
}) {
  const graph: Record<string, unknown>[] = [
    {
      "@type": "WebPage",
      "@id": url,
      url,
      name: h1,
      description,
      inLanguage: "en",
      dateModified: "2026-12-27",
      isPartOf: { "@type": "WebSite", name: "Anicca", url: "https://aniccaai.com" },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: breadcrumbs.map((b, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: b.name,
        ...(b.href ? { item: `https://aniccaai.com${b.href === "/" ? "/en" : b.href}` } : {}),
      })),
    },
    ...(faq.length > 0
      ? [
          {
            "@type": "FAQPage",
            mainEntity: faq.map((f) => ({
              "@type": "Question",
              name: f.q,
              acceptedAnswer: { "@type": "Answer", text: f.a },
            })),
          },
        ]
      : []),
    {
      "@type": "SoftwareApplication",
      name: "Anicca – Buddhist AI Elder",
      alternateName: "Anicca – Daily Affirmations",
      applicationCategory: "HealthApplication",
      operatingSystem: "iOS 16.6+",
      url: "https://aniccaai.com/affirmation-app",
      downloadUrl: "https://apps.apple.com/app/id6755129214",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      publisher: { "@type": "Organization", name: "Anicca", url: "https://aniccaai.com" },
    },
  ];
  return { "@context": "https://schema.org", "@graph": graph };
}

export function AeoMain({ children }: { children: React.ReactNode }) {
  return (
    <>
      <main className="mx-auto max-w-[820px] px-4 py-10 text-[hsl(var(--text-primary))] md:py-14">
        {children}
      </main>
      <Footer locale="en" />
    </>
  );
}

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-6 text-sm text-[hsl(var(--text-secondary))]">
      <ol className="flex flex-wrap items-center gap-2">
        {items.map((item, i) => (
          <li key={item.name} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden="true">/</span>}
            {item.href ? (
              <Link href={item.href} className="hover:underline">
                {item.name}
              </Link>
            ) : (
              <span aria-current="page">{item.name}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function CtaButton({ ct, label = "Get Anicca free on the App Store" }: { ct: string; label?: string }) {
  return (
    <p className="my-6">
      <a href={aeoGoUrl(ct)} className={CTA_CLASS}>
        {label}
      </a>
    </p>
  );
}

export function FaqBlock({ faq }: { faq: AeoFaq[] }) {
  return (
    <section className="mt-12">
      <h2 className="font-display text-2xl">FAQ</h2>
      <div className="mt-4 space-y-6">
        {faq.map((f) => (
          <div key={f.q}>
            <h3 className="text-base font-semibold">{f.q}</h3>
            <p className="mt-1 text-[15px] leading-relaxed text-[hsl(var(--text-secondary))]">{f.a}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function RelatedLinks({ title, links }: { title: string; links: AeoLink[] }) {
  if (links.length === 0) return null;
  return (
    <section className="mt-12 rounded-[14px] border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5">
      <h2 className="font-display text-lg">{title}</h2>
      <ul className="mt-3 list-disc space-y-2 pl-5 text-[15px]">
        {links.map((l) => (
          <li key={l.href}>
            {l.href.startsWith("/") ? (
              <Link href={l.href} className={LINK_CLASS}>
                {l.label}
              </Link>
            ) : (
              <a href={l.href} className={LINK_CLASS}>
                {l.label}
              </a>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function CheckedLine({ checked }: { checked: string }) {
  return (
    <p className="mt-10 text-sm text-[hsl(var(--text-secondary))]">
      Facts and App Store figures on this page checked {checked}. Anicca is a support tool, not a medical treatment.
    </p>
  );
}

export { CTA_CLASS, LINK_CLASS };
