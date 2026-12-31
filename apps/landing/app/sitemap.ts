import type { MetadataRoute } from "next";
import {
  AFFIRMATION_HREFLANG_TRIPLES,
  alternatesFor,
} from "@/lib/affirmation-alternates";
import { loadAllBlogPosts, } from "@/lib/blog-posts";
import { BUSINESSES } from "@/lib/blog-business.mjs";
import { allEnAffirmationSlugs } from "@/lib/en-affirmation-problems";
import { allEsAffirmationSlugs } from "@/lib/es-affirmation-problems";
import { JA_AFFIRMATION_PROBLEMS } from "@/lib/ja-affirmation-problems";
import { allKokoroTypeIds } from "@/lib/kokoro-quiz";
import { LM_JA_GUIDES } from "@/lib/lm-ja-guides";
import { allAeoPaths } from "@/lib/aeo/index";

const BASE_URL = "https://aniccaai.com";

// Static top-level pages. Paths must exist (no 404s). No trailing-slash
// duplicates of redirect-only aliases.
const ELDER_PATHS = [
  "/affirmation-app/elder/",
  "/affirmation-app/elder/second-arrow/",
  "/affirmation-app/elder/already-broken/",
  "/affirmation-app/elder/lute-string/",
  "/affirmation-app/elder/leave-the-raft/",
  "/affirmation-app/elder/handful-of-leaves/",
  "/affirmation-app/elder/hot-coal/",
  "/affirmation-app/elder/bedtime-scroll/",
  "/affirmation-app/elder/butterfly/",
  "/affirmation-app/elder/own-boat/",
  "/affirmation-app/elder/yesterday-words/",
  "/affirmation-app/elder/one-step/",
  "/affirmation-app/elder/anger-guest/",
  "/affirmation-app/elder/praise-blame-wind/",
  "/affirmation-app/elder/one-person-metta/",
  "/affirmation-app/elder/next-branch/",
  "/affirmation-app/elder/one-drop/",
  "/affirmation-app/elder/shadow-ease/",
  "/affirmation-app/elder/blind-turtle/",
  "/affirmation-app/elder/begin-again/",
  "/affirmation-app/elder/bee/",
  "/affirmation-app/elder/the-mirror/",
  "/ja/affirmation-app/elder/",
  "/ja/affirmation-app/elder/second-arrow/",
  "/ja/affirmation-app/elder/already-broken/",
  "/ja/affirmation-app/elder/lute-string/",
  "/ja/affirmation-app/elder/leave-the-raft/",
  "/ja/affirmation-app/elder/handful-of-leaves/",
  "/ja/affirmation-app/elder/hot-coal/",
  "/ja/affirmation-app/elder/bedtime-scroll/",
  "/ja/affirmation-app/elder/butterfly/",
  "/ja/affirmation-app/elder/own-boat/",
  "/ja/affirmation-app/elder/yesterday-words/",
  "/ja/affirmation-app/elder/one-step/",
  "/ja/affirmation-app/elder/anger-guest/",
  "/ja/affirmation-app/elder/praise-blame-wind/",
  "/ja/affirmation-app/elder/one-person-metta/",
  "/ja/affirmation-app/elder/next-branch/",
  "/ja/affirmation-app/elder/one-drop/",
  "/ja/affirmation-app/elder/shadow-ease/",
  "/ja/affirmation-app/elder/blind-turtle/",
  "/ja/affirmation-app/elder/begin-again/",
  "/ja/affirmation-app/elder/bee/",
  "/ja/affirmation-app/elder/the-mirror/",
];
const STATIC_PATHS = [
  ...ELDER_PATHS,
  "/bell/",
  // 2026-12-30 revenue loop: orphan consumer pages (0 inbound links, absent
  // from sitemap+llms.txt) carrying the free->paid ladder; reserve fixed
  // slots ahead of blog fill within the existing 249-URL budget.
  "/sit/",
  "/let-go/",
  "/bond-ai-alternative/",
  "/replika-rollback-grief/",
  "/daily-affirmation-own-voice/",
  "/speech-to-text-affirmation/",
  // 2026-12-30 19:54 revenue loop: 8 high-intent Buddhist consumer pages
  // carrying the free->paid ladder but absent from sitemap+llms.txt (invisible
  // to search/AI distribution); fixed slots swap blog fill within the
  // 249-URL budget (life-manager x4 registered in llms.txt only).
  "/affirmation-app-alternative/",
  "/affirmation-apps/",
  "/best-affirmation-apps-2026",
  "/calm-app-alternative/",
  "/headspace-alternative/",
  "/i-am-app-alternative/",
  "/gratitude-journal-app-thankful",
  "/overthinking-affirmations",
  "/products/",
  "/buddhist-meditation-app/",
  "/dhamma-quotes/",
  "/blog",
  "/buddhism/", // Buddhist pillar: dukkha, clinging (upādāna), hard day (2026-12-26)
  "/letting-go-of-clinging/", // clinging/obsession intent landing (2026-12-26)
  "/affirmation-app",
  "/best-affirmation-apps",
  "/ja/best-affirmation-apps-for-morning-anxiety",
  "/ja/best-affirmation-apps",
  "/affirmation-app/ja",
  "/affirmation-app/ja/shindan",
  "/affirmation-app/ja/shindan/night-anxiety",
  "/affirmation-app/ja/shindan/self-esteem",
  "/affirmation-app/ja/shindan/burnout",
  "/affirmation-app/ja/shindan/self-blame",
  "/affirmation-app/ja/shindan/heartbreak",
  "/affirmation-app/ja/shindan/morning",
  "/affirmation-app/ja/shindan/money-worry",
  "/affirmation-app/ja/shindan/comparison",
  "/affirmation-app/en/quiz",
  "/affirmation-app/en/quiz/burnout",
  "/affirmation-app/en/quiz/comparison",
  "/affirmation-app/en/quiz/heartbreak",
  "/affirmation-app/en/quiz/money-worry",
  "/affirmation-app/en/quiz/morning",
  "/affirmation-app/en/quiz/night-anxiety",
  "/affirmation-app/en/quiz/self-blame",
  "/affirmation-app/en/quiz/self-esteem",
  "/letter",
  "/tegami",
  "/en",
  "/honne",
  "/honne/ja",
  "/pdf-insight",
  "/dais",
  "/breath-calm",
  "/calmcortisol",
  "/thankful",
  "/dailydharma",
  "/sleepreset",
  "/studio-cherie",
  "/ai-cafe-tokyo/",
  "/ai-grave/",
  "/lm",
  "/lm/newsletter",
  "/lm/ja",
  "/lm/ja/departure-calculator",
  "/lm/guide",
  "/tools/social-jet-lag-calculator",
  "/lock-screen-affirmation-widget-iphone", // PK-SEO1 how-to (root route, canonical for this article)
  "/home-screen-affirmation-widget-iphone", // PK-SEO2 how-to (root route, canonical for this article)
  "/standby-affirmations-iphone", // PK-SEO3 how-to (root route, canonical for this article)
  "/lock-screen-affirmations-iphone", // PK-SEO4 how-to (root route, canonical for this article)
  "/affirmation-notifications-iphone", // PK-SEO5 how-to (root route, canonical for this article)
  "/affirmation-wallpaper-iphone", // PK-SEO6 how-to (root route, canonical for this article)
  "/affirmation-practice-iphone", // PK-SEO7 how-to (root route, canonical for this article)
  "/ai-monk-factory", // canonical has no trailing slash (the slash form 301s; GSC "Redirect error" 10/27–11/1)
  "/comedy", // AI comedian page (EN)
  "/comedy/ja", // AI comedian page (JA)
  "/research/model-comparison", // benchmark article scaffold, results pending
  "/research/model-comparison/ja",
  "/about", // founder profile
  "/about/ja",
  "/work", // four-week trial for apps, employers and cities
  "/work/ja",
  "/data", // Anicca Data Lab storefront (T1128-1310): free S1 sample, Lab Pro, Enterprise/Government
];

function tripleLanguagesForEnSlug(enSlug: string) {
  const triple = AFFIRMATION_HREFLANG_TRIPLES.find((t) => t.en === enSlug);
  return triple ? alternatesFor(triple) : undefined;
}

export default function sitemap(): MetadataRoute.Sitemap {
  const staticEntries: MetadataRoute.Sitemap = STATIC_PATHS.map((p) => ({
    url: `${BASE_URL}${p}`,
  }));

  // 2026-10-27 indexing fix: GSC showed 518/527 "Discovered - not indexed".
  // Google crawls fewer URLs on a new low-authority domain, so the sitemap now
  // lists only hand-picked hubs and evergreen pages. Timestamped auto posts,
  // sticker posts and archive pagination stay live (and linked) but are not
  // advertised here. Cap blog entries at the 40 newest evergreen posts.
  const isEvergreen = (slug: string) =>
    !/\d{4}-\d{2}-\d{2}/.test(slug) && !/^line-sticker/.test(slug);
  const blogEntries: MetadataRoute.Sitemap = loadAllBlogPosts().filter((post) => isEvergreen(post.slug)).slice(0, 40).map((post) => ({
    url: `${BASE_URL}/blog/${post.slug}`,
    lastModified: post.date || undefined,
  }));

  // One hub per business (2026-10-18): each business's articles form their own cluster.
  const businessHubEntries: MetadataRoute.Sitemap = Object.keys(BUSINESSES).map((key) => ({
    url: `${BASE_URL}/blog/c/${key}`,
  }));

  // Hand-written Japanese Life Manager guides (separate from the Writer's /blog posts).
  const lmGuideEntries: MetadataRoute.Sitemap = LM_JA_GUIDES.map((g) => ({
    url: `${BASE_URL}/lm/guide/${g.slug}`,
    lastModified: g.date,
  }));

  const jaAffirmationEntries: MetadataRoute.Sitemap =
    JA_AFFIRMATION_PROBLEMS.map((problem) => {
      const triple = AFFIRMATION_HREFLANG_TRIPLES.find((t) => t.ja === problem.slug);
      const languages = triple ? alternatesFor(triple) : undefined;
      return {
        url: `${BASE_URL}/affirmation-app/ja/a/${problem.slug}`,
        ...(languages ? { alternates: { languages } } : {}),
      };
    });

  const enAffirmationEntries: MetadataRoute.Sitemap = allEnAffirmationSlugs().map(
    (slug) => {
      const languages = tripleLanguagesForEnSlug(slug);
      return {
        url: `${BASE_URL}/affirmation-app/a/${slug}`,
        ...(languages ? { alternates: { languages } } : {}),
      };
    },
  );

  const esAffirmationEntries: MetadataRoute.Sitemap = allEsAffirmationSlugs().map(
    (slug) => {
      const triple = AFFIRMATION_HREFLANG_TRIPLES.find((t) => t.es === slug);
      const languages = triple ? alternatesFor(triple) : undefined;
      return {
        url: `${BASE_URL}/affirmation-app/es/a/${slug}`,
        ...(languages ? { alternates: { languages } } : {}),
      };
    },
  );

  const kokoroTypeEntries: MetadataRoute.Sitemap = allKokoroTypeIds().map((type) => ({
    url: `${BASE_URL}/affirmation-app/ja/shindan/${type}`,
  }));

  void esAffirmationEntries;
  void kokoroTypeEntries;

  // AEO intent hubs and pages (/uses, /alternatives, /models) come from the
  // same content module the routes render, so the sitemap grows automatically.
  const aeoEntries: MetadataRoute.Sitemap = allAeoPaths().map((p) => ({
    url: `${BASE_URL}${p}`,
    lastModified: "2026-12-20",
  }));

  // Keep both regional guides together even when dated posts leave the recent list.
  const en = `${BASE_URL}/blog/best-buddhist-apps-for-letting-go-2026-12-27`;
  const ja = `${BASE_URL}/blog/buddhist-app-for-letting-go-ja`;
  const all = [
    ...staticEntries,
    ...[en, ja].map(url => ({ url, alternates: { languages: { en, ja, "x-default": en } } })),
    ...jaAffirmationEntries,
    ...enAffirmationEntries,
    ...aeoEntries,

    ...lmGuideEntries,
    ...businessHubEntries,
    ...["/affirmation-app-faq/","/thankful-faq/","/honne-faq/","/guides/","/guides/best-free-affirmation-app-iphone/","/guides/affirmation-reminder-app/","/guides/simple-gratitude-journal-app/","/guides/gratitude-journal-prompts/","/guides/what-does-this-text-mean-app/","/guides/ai-reply-suggestions-text/","/guides/compare/affirmation-apps/","/guides/compare/gratitude-journal-apps/","/guides/compare/text-message-interpreter-apps/","/es/best-affirmation-apps","/compare/anicca-vs-i-am/","/compare/anicca-vs-thinkup/","/compare/anicca-vs-innertune/","/ja/compare/anicca-vs-i-am/","/ja/compare/anicca-vs-thinkup/","/ja/compare/anicca-vs-innertune/","/best-affirmation-apps-for-morning-anxiety/","/faq","/ai-monk-database","/open/","/open/faq/","/capafy"].map((p)=>({url:`${BASE_URL}${p}`, lastModified: "2026-11-29"})),
  ];

  // Deduplicate by URL (defensive).
  const seen = new Set<string>();
  const unique = (entry: MetadataRoute.Sitemap[number]) => {
    if (seen.has(entry.url)) return false;
    seen.add(entry.url);
    return true;
  };
  const primary = all.filter(unique);
  // Keep the crawl budget bounded as the guide and product catalogs grow.
  // GB-336 (2026-12-20): the AEO hubs and pages (/uses, /alternatives, /models)
  // add 27 fixed URLs, so the budget moved from 199 to 249. Reserve all fixed
  // routes first, then use remaining slots for recent articles.
  const SITEMAP_LIMIT = 249 + ELDER_PATHS.length;
  const slots = Math.max(0, SITEMAP_LIMIT - primary.length);
  const articles = blogEntries.filter(entry => !/-experiment-[a-f0-9]{12}$/.test(entry.url)).filter(unique);
  return [...primary, ...articles.slice(0, slots)];
}
