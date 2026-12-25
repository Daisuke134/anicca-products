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

import { mkdtempSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

test("final EN/JA homepage exports retire the contract offer, retain primary links and never modify /contract", () => {
  const root = mkdtempSync(join(tmpdir(), "brand-home-"));
  const enPromo = '<a href="/contract" data-nav-contract>Contract work · ¥30,000</a><a class="dashboard" href="/contract" data-hero-contract>Companies: automate one workflow with Claude Code, ¥30,000, working prototype first <span aria-hidden="true">→</span></a><p>Contract work: AI development, business automation, data work, apps and simulation. Entry package ¥30,000 for one workflow, with a working prototype first. Paid simulation diagnostics and the ManagerBench pilot are linked from the same page.</p><a href="/contract">See contract packages and request work</a><a href="/contract">Enterprise</a>';
  const jaPromo = '<a href="/contract" data-nav-contract>受託開発 · 30,000円</a><a class="dashboard" href="/contract" data-hero-contract>法人の方へ：Claude Codeで1業務を自動化、30,000円、動く試作を先に確認 <span aria-hidden="true">→</span></a><p>AI開発・業務自動化・データ処理・アプリ・シミュレーションを受託します。入口パッケージは1業務30,000円、動く試作を先に確認できます。有償シミュレーション診断とManagerBenchパイロットも同じページから依頼できます。</p><a href="/contract">受託パッケージと依頼フォームを見る</a><a href="/contract">法人・受託</a>';
  const primary = '<a href="https://apps.apple.com/app/id6755129214">App Store</a><a href="/open/">Dashboard</a><a href="#surfaces">Interventions</a><a href="/blog">Articles</a>';
  try {
    for (const [file, lang, promo] of [["index.html","en",enPromo],["en.html","en",enPromo],["ja.html","ja",jaPromo]]) writeFileSync(join(root,file), '<html lang="'+lang+'"><head></head><body><h1>End suffering.</h1>'+primary+promo+'</body></html>');
    const contract = '<html><body>Claude Code ¥30,000 /contract</body></html>';
    writeFileSync(join(root,"contract.html"),contract);
    const cli = fileURLToPath(new URL("./inject-geo-home.mjs", import.meta.url));
    const run = () => spawnSync(process.execPath,[cli,root],{encoding:"utf8"});
    const first = run(); assert.equal(first.status,0,first.stderr);
    const files = ["index.html","en.html","ja.html"];
    const after = files.map(file=>readFileSync(join(root,file),"utf8"));
    for (const html of after) {
      assert.doesNotMatch(html,/href="\/contract"|data-(?:hero|nav)-contract|Claude Code|¥30,000|30,000円/);
      for (const href of ["https://apps.apple.com/app/id6755129214","/open/","#surfaces","/blog","/enterprise"]) assert.ok(html.includes('href="'+href+'"'),href);
      assert.match(html,/<h1>End suffering\.<\/h1>/);
    }
    assert.equal(readFileSync(join(root,"contract.html"),"utf8"),contract);
    const second = run(); assert.equal(second.status,0,second.stderr);
    assert.deepEqual(files.map(file=>readFileSync(join(root,file),"utf8")),after);
  } finally { rmSync(root,{recursive:true,force:true}); }
});
