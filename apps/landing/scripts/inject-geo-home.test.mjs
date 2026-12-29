import { linkContractFromHomepage } from "./link-contract-home.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  injectGeoHomeIntoHtml,
  normalizeJaBrandTitle,
  BRAND_TITLE_FROM,
  BRAND_TITLE_TO,
  RSS_LINK,
  KNOWS_ABOUT,
  AUTHOR_META,
  MODIFIED_META,
  DATE_MODIFIED,
  WEBSITE_AUTHOR,
  OG_IMAGE_META,
  OG_IMAGE_URL,
  CAPAFY_FOOTER,
  stripFreeOfferLinks,
} from "./inject-geo-home.mjs";

const ORG_GRAPH =
  '<script type="application/ld+json">{"@context":"https://schema.org","@graph":[' +
  '{"@type":"Organization","name":"Anicca","url":"https://aniccaai.com"},' +
  '{"@type":"WebSite","name":"Anicca","url":"https://aniccaai.com/en"}]}</script>';

test("injects the RSS alternate link before </head> when missing", () => {
  const html = `<html><head><title>x</title></head><body>${ORG_GRAPH}</body></html>`;
  const out = injectGeoHomeIntoHtml(html);
  assert.ok(out.includes(RSS_LINK));
  assert.ok(out.indexOf(RSS_LINK) < out.indexOf("</head>"));
});

test("adds knowsAbout to the Organization node inside @graph", () => {
  const html = `<html><head></head><body>${ORG_GRAPH}</body></html>`;
  const out = injectGeoHomeIntoHtml(html);
  const match = out.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  const data = JSON.parse(match[1]);
  const org = data["@graph"].find((n) => n["@type"] === "Organization");
  assert.deepEqual(org.knowsAbout, KNOWS_ABOUT);
  const site = data["@graph"].find((n) => n["@type"] === "WebSite");
  assert.equal(site.knowsAbout, undefined);
});

test("injects author and modified-time metas before </head> when missing", () => {
  const html = `<html><head><title>x</title></head><body>${ORG_GRAPH}</body></html>`;
  const out = injectGeoHomeIntoHtml(html);
  assert.ok(out.includes(AUTHOR_META));
  assert.ok(out.includes(MODIFIED_META));
  assert.ok(out.indexOf(AUTHOR_META) < out.indexOf("</head>"));
});

test("adds dateModified and author to the WebSite node only", () => {
  const html = `<html><head></head><body>${ORG_GRAPH}</body></html>`;
  const out = injectGeoHomeIntoHtml(html);
  const match = out.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  const data = JSON.parse(match[1]);
  const site = data["@graph"].find((n) => n["@type"] === "WebSite");
  assert.equal(site.dateModified, DATE_MODIFIED);
  assert.deepEqual(site.author, WEBSITE_AUTHOR);
  // The author attribution must stay plain: no knowsAbout leaks into it
  // and the shared WEBSITE_AUTHOR constant is never mutated.
  assert.equal(site.author.knowsAbout, undefined);
  assert.deepEqual(WEBSITE_AUTHOR, {
    "@type": "Organization",
    name: "Anicca",
    url: "https://aniccaai.com",
  });
  const org = data["@graph"].find((n) => n["@type"] === "Organization");
  assert.equal(org.dateModified, undefined);
  assert.equal(org.author, undefined);
});

test("does not overwrite an existing WebSite dateModified", () => {
  const graph =
    '<script type="application/ld+json">{"@context":"https://schema.org","@type":"WebSite","name":"Anicca","dateModified":"2026-01-01"}</script>';
  const html = `<html><head></head><body>${graph}</body></html>`;
  const out = injectGeoHomeIntoHtml(html);
  assert.ok(out.includes('"dateModified":"2026-01-01"'));
});

test("injects og:image metas before </head> when missing", () => {
  const html = `<html><head><title>x</title></head><body>${ORG_GRAPH}</body></html>`;
  const out = injectGeoHomeIntoHtml(html);
  assert.ok(out.includes(OG_IMAGE_META));
  assert.ok(out.includes(`property="og:image" content="${OG_IMAGE_URL}"`));
  assert.ok(out.indexOf(OG_IMAGE_META) < out.indexOf("</head>"));
});

test("does not duplicate an existing og:image", () => {
  const existing =
    '<meta property="og:image" content="https://aniccaai.com/other.png">';
  const html = `<html><head>${existing}</head><body>${ORG_GRAPH}</body></html>`;
  const out = injectGeoHomeIntoHtml(html);
  assert.equal(out.split('property="og:image"').length - 1, 1);
  assert.ok(!out.includes(OG_IMAGE_META));
});

const WEBSITE_ONLY_DOC =
  '<html><head><meta name="description" content="JA description of Anicca.">' +
  '<script type="application/ld+json">{"@context":"https://schema.org","@type":"WebSite","name":"Anicca","url":"https://aniccaai.com/ja","publisher":{"@type":"Organization","name":"Anicca","url":"https://aniccaai.com"}}</script>' +
  "</head><body><h1>x</h1></body></html>";

test("appends the entity @graph when the document has no Organization node", () => {
  const out = injectGeoHomeIntoHtml(WEBSITE_ONLY_DOC);
  const blocks = [
    ...out.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g),
  ].map((m) => JSON.parse(m[1]));
  const graphs = blocks.filter((b) => Array.isArray(b["@graph"]));
  assert.equal(graphs.length, 1);
  const org = graphs[0]["@graph"].find((n) => n["@type"] === "Organization");
  assert.ok(org);
  // The description is the page's own meta description, never invented.
  assert.equal(org.description, "JA description of Anicca.");
  assert.deepEqual(org.knowsAbout, KNOWS_ABOUT);
  assert.deepEqual(org.sameAs, [
    "https://github.com/Daisuke134/anicca",
    "https://apps.apple.com/app/id6755129214",
  ]);
  assert.equal(org.contactPoint.email, "contact@aniccaai.com");
  const app = graphs[0]["@graph"].find(
    (n) => n["@type"] === "SoftwareApplication",
  );
  assert.ok(app);
  assert.equal(app.downloadUrl, "https://apps.apple.com/app/id6755129214");
});

test("does not append the entity @graph when an Organization node exists", () => {
  const html = `<html><head><meta name="description" content="EN description."></head><body>${ORG_GRAPH}</body></html>`;
  const out = injectGeoHomeIntoHtml(html);
  assert.ok(!out.includes("SoftwareApplication"));
  assert.ok(!out.includes("contact@aniccaai.com"));
});

test("entity @graph injection is idempotent", () => {
  const once = injectGeoHomeIntoHtml(WEBSITE_ONLY_DOC);
  assert.equal(injectGeoHomeIntoHtml(once), once);
});

test("normalizes the JA brand title separator in title and og:title only", () => {
  const jaTitle = "Anicca｜苦しみを終わらせるAIラボ";
  const html =
    `<html lang="ja"><head><title>${jaTitle}</title>` +
    `<meta property="og:title" content="${jaTitle}"></head>` +
    `<body><p>Anicca｜本文の区切りは変えない</p>${ORG_GRAPH}</body></html>`;
  const out = injectGeoHomeIntoHtml(html);
  assert.ok(out.includes(`<title>${BRAND_TITLE_TO}苦しみを終わらせるAIラボ</title>`));
  assert.ok(
    out.includes(`property="og:title" content="${BRAND_TITLE_TO}苦しみを終わらせるAIラボ"`),
  );
  // Body text is never touched.
  assert.ok(out.includes("Anicca｜本文の区切りは変えない"));
  assert.equal(out.split(BRAND_TITLE_FROM).length - 1, 1);
});

test("does not normalize titles in non-JA documents", () => {
  const html =
    '<html lang="en"><head><title>Anicca｜Some tagline</title></head>' +
    `<body>${ORG_GRAPH}</body></html>`;
  assert.equal(normalizeJaBrandTitle(html), html);
  assert.ok(injectGeoHomeIntoHtml(html).includes("Anicca｜Some tagline"));
});

test("JA brand title normalization is idempotent", () => {
  const html =
    '<html lang="ja"><head><title>Anicca｜苦しみを終わらせるAIラボ</title></head>' +
    `<body>${ORG_GRAPH}</body></html>`;
  const once = injectGeoHomeIntoHtml(html);
  assert.equal(injectGeoHomeIntoHtml(once), once);
  assert.ok(!once.includes(BRAND_TITLE_FROM));
});

test("is idempotent", () => {
  const html = `<html><head><title>x</title></head><body>${ORG_GRAPH}</body></html>`;
  const once = injectGeoHomeIntoHtml(html);
  assert.equal(injectGeoHomeIntoHtml(once), once);
});

test("leaves invalid JSON-LD and headless fragments untouched except RSS rule", () => {
  const bad = '<html><head></head><body><script type="application/ld+json">{oops</script></body></html>';
  const out = injectGeoHomeIntoHtml(bad);
  assert.ok(out.includes("{oops"));
  const fragment = "<p>no document structure</p>";
  assert.equal(injectGeoHomeIntoHtml(fragment), fragment);
});

test("appends a WebSite node with freshness when the homepage lacks one (2026-12-14 redesign)", () => {
  const html =
    '<html lang="en"><head><title>Anicca | Let go of clinging</title>' +
    '<meta property="article:modified_time" content="2026-11-21"></head>' +
    '<body><script type="application/ld+json">{"@context":"https://schema.org","@graph":[' +
    '{"@type":"Organization","name":"Anicca","url":"https://aniccaai.com"}]}</script>' +
    '<img src="/home/mascot.png" alt=""></body></html>';
  const out = injectGeoHomeIntoHtml(html);
  assert.ok(out.includes('"@type":"WebSite"'));
  assert.ok(out.includes(`"dateModified":"${DATE_MODIFIED}"`));
  assert.ok(out.includes(`article:modified_time" content="${DATE_MODIFIED}"`));
  assert.ok(out.includes('<img src="/home/mascot.png" alt="Anicca mascot">'));
  assert.equal(injectGeoHomeIntoHtml(out), out);
});

for (const [lang, label, enterprise] of [["en", "Articles", "Enterprise"], ["ja", "記事", "法人"]]) {
  const nav = `<nav><a href="/blog">${label}</a></nav>`;
  test(`${lang} app home keeps article navigation without contract offers`, () => {
    const home = nav + '<section id="app"><a class="store">App Store</a></section>' +
      '<section id="buddhism"></section><section id="reviews"></section><section id="faq"></section>';
    assert.equal(linkContractFromHomepage(home), home);
  });

  test(`${lang} legacy home keeps contract navigation and footer link`, () => {
    const legacy = nav + `<footer><a href="/enterprise">${enterprise}</a></footer>`;
    const out = linkContractFromHomepage(legacy);
    assert.match(out, /<nav><a href="\/contract" data-nav-contract>[^<]*30,000/);
    assert.ok(out.includes(`<a href="/blog">${label}</a>`));
    assert.match(out, /<footer><a href="\/contract">/);
    assert.equal(linkContractFromHomepage(out), out);
  });
}

for (const lang of ["en", "ja"]) {
  test(`${lang} exported home links to its elder index once without changing campaign links`, () => {
    const href = lang === "ja" ? "/ja/affirmation-app/elder/" : "/affirmation-app/elder/";
    const store = '<a class="store" href="https://apps.apple.com/app/id6755129214?ct=home">App Store</a>';
    const language = `<a class="lang" href="/${lang === "en" ? "ja" : "en"}">Language</a>`;
    const html = `<html lang="${lang}"><body>${store}<footer>${language}</footer></body></html>`;
    const out = injectGeoHomeIntoHtml(html);
    assert.ok(out.match(/<footer>.*?<\/footer>/s)?.[0].includes(`<a href="${href}">`));
    assert.equal(out.split("affirmation-app/elder/").length, 2);
    assert.ok(out.includes(store) && out.includes(language));
    assert.equal(injectGeoHomeIntoHtml(out), out);
    const linked = html.replace("<body>", `<body><a href='${href}'>Stories</a>`);
    assert.equal(injectGeoHomeIntoHtml(linked).split("affirmation-app/elder/").length, 2);
  });
}


test("strips the $0 sample and Free Clip Map links from the overlay home, keeping paid links", () => {
  const html =
    '<html lang="en"><body><nav><a href="/products/">Products</a>' +
    '<a href="https://whop.com/anicca-ac43/ai-monk-database-free-sample/">Free AI monk data sample</a>' +
    '<a href="https://capafy.ai/agent/7095835081">Free Clip Map on Capafy</a>' +
    '<a href="https://whop.com/checkout/plan_HHeYgZIoZLVWj/">AI Monk Database bundle — $29</a>' +
    '<a href="https://capafy.ai/agent/8123079349">Hook Lab</a></nav></body></html>';
  const out = injectGeoHomeIntoHtml(html);
  assert.ok(!out.includes("ai-monk-database-free-sample"));
  assert.ok(!out.includes("7095835081"));
  assert.ok(out.includes("plan_HHeYgZIoZLVWj"));
  assert.ok(out.includes("capafy.ai/agent/8123079349"));
  assert.ok(out.includes('<a href="/products/">Products</a>'));
  assert.equal(stripFreeOfferLinks(out), out);
  assert.ok(!CAPAFY_FOOTER.includes("7095835081"));
  assert.ok(CAPAFY_FOOTER.includes("capafy.ai/agent/8123079349"));
});
