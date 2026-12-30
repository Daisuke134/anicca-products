'use client';
import Link from 'next/link';
import { translations, type Locale } from '@/lib/i18n';
import { Reveal } from '@/components/site/taste';

interface FooterProps {
  locale: Locale;
}

// §9.F NO version stamps. §11.F legal hrefs fully preserved. §4.5 focus-visible gold on every link.
const LINK_CLASS =
  'transition-colors hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[hsl(var(--gold))]';

// Directory listing badges (LaunchNest, PostYourStartup). The snippets are supplied by the
// directories. LaunchNest verifies its listing by fetching its own badge URL, so that image is
// loaded from launchnest.io; the PostYourStartup image is served from /home/.
const DIRECTORY_BADGES =
  '<a href="https://launchnest.io/p/anicca" target="_blank"><img src="https://launchnest.io/badge/anicca.svg?variant=featured" alt="Anicca on LaunchNest" width="220" height="56" /></a>' +
  '<a href="https://postyourstartup.com/startup/anicca?ref=badge" target="_blank"><img src="/home/directory-badge-postyourstartup.svg" alt="Featured on PostYourStartup" width="212" height="55" /></a>';

export default function Footer({ locale }: FooterProps) {
  const t = translations[locale].footer;

  return (
    <footer className="border-t border-[hsl(var(--border))] py-8 md:py-8">
      <div className="mx-auto max-w-[1400px] px-4">
        <Reveal>
          <div className="text-center">
            <p className="font-bold text-foreground">Anicca</p>

            <div className="mt-4 flex flex-wrap justify-center gap-4 text-sm text-muted-foreground">
              {/* The top nav only shows from md up, so the product link is repeated here --
                  otherwise a phone visitor has no path to /lm at all. */}
              <Link href="/lm" className={LINK_CLASS}>
                Life Manager
              </Link>
              <span aria-hidden="true">|</span>
              {/* spec31 §D/§E: surface /dais hub + cash-out guide (not in top nav) */}
              <Link href="/dais" className={LINK_CLASS}>
                {locale === 'ja' ? 'Dais のプロダクト' : "Dais's products"}
              </Link>
              <span aria-hidden="true">|</span>
              <Link href="/how-to-cash-out" className={LINK_CLASS}>
                {locale === 'ja' ? '現金化ガイド' : 'How to cash out'}
              </Link>
              <span aria-hidden="true">|</span>
              {/* AEO intent hubs (GB-336): every /uses, /alternatives, /models page is reachable from here. */}
              <Link href="/uses" className={LINK_CLASS}>
                {locale === 'ja' ? '用途別' : 'Use cases'}
              </Link>
              <span aria-hidden="true">|</span>
              <Link href="/alternatives" className={LINK_CLASS}>
                {locale === 'ja' ? '比較' : 'Alternatives'}
              </Link>
              <span aria-hidden="true">|</span>
              <Link href="/models" className={LINK_CLASS}>
                {locale === 'ja' ? '仕組み' : 'Models'}
              </Link>
              <span aria-hidden="true">|</span>
              {/* Revenue paths: every Next page footer reaches the product list,
                  the free Whop sample, and the free Capafy Clip Map. */}
              <Link href="/products/" className={LINK_CLASS}>
                {locale === 'ja' ? '製品一覧' : 'Products'}
              </Link>
              <span aria-hidden="true">|</span>
              {/* §11.F legal link hrefs + labels preserved */}
              <Link href={`/privacy/${locale}`} className={LINK_CLASS}>
                {t.privacy}
              </Link>
              <span aria-hidden="true">|</span>
              <Link href={`/terms/${locale}`} className={LINK_CLASS}>
                {t.terms}
              </Link>
              <span aria-hidden="true">|</span>
              <Link href="/tokushoho" className={LINK_CLASS}>
                {t.tokushoho}
              </Link>
              <span aria-hidden="true">|</span>
              <a href="mailto:contact@aniccaai.com" className={LINK_CLASS}>
                {t.contact}
              </a>
            </div>

            <div
              className="mt-6 flex flex-wrap items-center gap-3"
              dangerouslySetInnerHTML={{ __html: DIRECTORY_BADGES }}
            />

            <p className="mt-4 text-sm text-muted-foreground">
              &copy; {new Date().getFullYear()} Anicca. All rights reserved.
            </p>
          </div>
        </Reveal>
      </div>
    </footer>
  );
}
