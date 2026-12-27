import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { compiled } from "./helpers/render-module.mjs";

const root = new URL("../", import.meta.url);
const readPublic = (name) => readFileSync(new URL(`public/${name}`, root), "utf8");

test("AEO pages: use cases, alternatives and models have unique slugs and complete fields", async () => {
  const aeo = await import(compiled(new URL("../lib/aeo/index.ts", import.meta.url)));
  assert.ok(aeo.USE_PAGES.length >= 11, `uses=${aeo.USE_PAGES.length}`);
  assert.ok(aeo.ALTERNATIVE_PAGES.length >= 10, `alternatives=${aeo.ALTERNATIVE_PAGES.length}`);
  assert.ok(aeo.MODEL_PAGES.length >= 3, `models=${aeo.MODEL_PAGES.length}`);

  const useSlugs = aeo.USE_PAGES.map((p) => p.slug);
  const altSlugs = aeo.ALTERNATIVE_PAGES.map((p) => p.slug);
  const modelSlugs = aeo.MODEL_PAGES.map((p) => p.slug);
  for (const [label, slugs] of [["uses", useSlugs], ["alternatives", altSlugs], ["models", modelSlugs]]) {
    assert.equal(new Set(slugs).size, slugs.length, `${label} slugs must be unique`);
    for (const s of slugs) assert.match(s, /^[a-z0-9-]+$/, `${label} slug format: ${s}`);
  }

  for (const p of aeo.USE_PAGES) {
    for (const field of ["h1", "title", "description", "answer", "limits"]) {
      assert.ok(typeof p[field] === "string" && p[field].length > 10, `use ${p.slug}.${field}`);
    }
    assert.equal(p.checked, "2026-12-27", `use ${p.slug}.checked`);
    assert.equal(p.steps.length, 3, `use ${p.slug} needs 3 steps`);
    assert.ok(p.moment.length >= 3, `use ${p.slug} moment bullets`);
    assert.ok(p.faq.length >= 3, `use ${p.slug} FAQ`);
    for (const rel of p.relatedUses) assert.ok(useSlugs.includes(rel), `use ${p.slug} related ${rel}`);
    assert.ok(p.limits.includes("not a medical treatment"), `use ${p.slug} limits disclaimer`);
  }

  for (const p of aeo.ALTERNATIVE_PAGES) {
    for (const field of ["appStoreName", "seller", "version", "updated", "h1", "title", "description", "answer", "bestForCompetitor", "bestForAnicca", "aniccaLimits"]) {
      assert.ok(typeof p[field] === "string" && p[field].length > 1, `alt ${p.slug}.${field}`);
    }
    for (const field of ["what", "priceFreeTier", "timing", "widgets", "platforms", "privacy"]) {
      assert.ok(typeof p[field] === "string" && p[field].length > 10, `alt ${p.slug}.${field}`);
    }
    assert.ok(p.rating > 0 && p.rating <= 5, `alt ${p.slug} rating`);
    assert.ok(p.ratingCount > 0, `alt ${p.slug} ratingCount`);
    assert.ok(p.appStoreUrl.startsWith("https://apps.apple.com/"), `alt ${p.slug} appStoreUrl`);
    assert.ok(p.faq.length >= 3, `alt ${p.slug} FAQ`);
    for (const rel of p.relatedAlternatives) assert.ok(altSlugs.includes(rel), `alt ${p.slug} related ${rel}`);
  }

  for (const p of aeo.MODEL_PAGES) {
    assert.ok(p.sections.length >= 2, `model ${p.slug} sections`);
    assert.ok(p.faq.length >= 3, `model ${p.slug} FAQ`);
    for (const { href } of p.related) assert.ok(href.startsWith("/"), `model ${p.slug} related href`);
  }
});

test("AEO paths: every hub and slug has a route module, and the sitemap auto-includes all of them", async () => {
  const aeo = await import(compiled(new URL("../lib/aeo/index.ts", import.meta.url)));
  const paths = aeo.allAeoPaths();
  assert.equal(paths.length, 3 + aeo.USE_PAGES.length + aeo.ALTERNATIVE_PAGES.length + aeo.MODEL_PAGES.length);
  for (const p of paths) assert.match(p, /^\/(uses|alternatives|models)(\/[a-z0-9-]+)?$/);

  for (const route of ["app/uses/page.tsx", "app/uses/[slug]/page.tsx", "app/alternatives/page.tsx", "app/alternatives/[slug]/page.tsx", "app/models/page.tsx", "app/models/[slug]/page.tsx"]) {
    assert.ok(existsSync(new URL(route, root)), `missing route ${route}`);
  }

  const { default: sitemap } = await import(compiled(new URL("../app/sitemap.ts", import.meta.url)));
  const urls = sitemap().map(({ url }) => url);
  for (const p of paths) assert.ok(urls.includes(`https://aniccaai.com${p}`), `sitemap missing ${p}`);
  assert.ok(urls.filter(url => !url.includes("/affirmation-app/elder/")).length <= 249, "non-story URLs exceed the budget");
});

test("llms.txt lists every AEO page and founder Daisuke Narita is named in llms.txt / company.md (2026-12-26 positioning)", async () => {
  const aeo = await import(compiled(new URL("../lib/aeo/index.ts", import.meta.url)));
  const llms = readPublic("llms.txt");
  for (const p of aeo.allAeoPaths()) {
    assert.ok(llms.includes(`https://aniccaai.com${p}`), `llms.txt missing ${p}`);
  }
  assert.ok(llms.includes("## Use cases"));
  assert.ok(llms.includes("## Alternatives"));
  assert.ok(llms.includes("## Models and capabilities"));
  for (const name of ["llms.txt", "company.md"]) {
    assert.ok(readPublic(name).includes("Daisuke Narita"), `${name} must name founder Daisuke Narita`);
    assert.ok(!/run (entirely )?by AI agents/i.test(readPublic(name)), `${name} still agent-fronted`);
  }
});

test("AEO pages state the current product truth: no Manager model serves the product today", async () => {
  const aeo = await import(compiled(new URL("../lib/aeo/index.ts", import.meta.url)));
  assert.ok(aeo.ANICCA_FACTS.timing.includes("no Manager model serves the product today"));
  assert.ok(aeo.ANICCA_FACTS.limits.includes("not a medical treatment"));
  for (const p of [...aeo.USE_PAGES, ...aeo.ALTERNATIVE_PAGES, ...aeo.MODEL_PAGES]) {
    const text = `${p.answer} ${JSON.stringify(p.faq)} ${p.aniccaLimits ?? ""} ${p.limits ?? ""} ${JSON.stringify(p.sections ?? "")}`;
    assert.ok(!/\bManager\b[^.]{0,40}\b(is shipped|is live|is running|powers|drives)\b/i.test(text), `${p.slug} implies Manager is live`);
    assert.ok(!/cures? (anxiety|depression|adhd|ocd)/i.test(text), `${p.slug} medical cure claim`);
  }
});

test("AEO pages describe the elder app (1.13), not the old one-line notification app", async () => {
  const aeo = await import(compiled(new URL("../lib/aeo/index.ts", import.meta.url)));
  const old = /one short,? (personal )?line|check-ins and chat|no streaks|no guided audio|no audio library|Nudges & Streaks|1\.12\./i;
  const own = ({ version, updated, ...page }) => JSON.stringify(page);
  for (const page of [aeo.ANICCA_FACTS, aeo.USES_HUB, aeo.ALTERNATIVES_HUB, aeo.MODELS_HUB, ...aeo.USE_PAGES, ...aeo.ALTERNATIVE_PAGES, ...aeo.MODEL_PAGES]) {
    assert.doesNotMatch(own(page), old, page.slug ?? page.h1 ?? page.name);
  }
  assert.ok(existsSync(new URL(`public${aeo.USE_SCREENSHOT.src}`, root)), "screenshot file");
});

test("Anicca comparison tables and FAQs defer purchase terms to Apple", async () => {
  const { ANICCA_FACTS, ALTERNATIVE_PAGES, USE_PAGES, MODEL_PAGES } = await import(compiled(new URL("../lib/aeo/index.ts", import.meta.url)));
  const { price } = ANICCA_FACTS;
  assert.match(price, /free to download/i);
  assert.match(price, /optional in-app purchases/i);
  assert.match(price, /Apple purchase screen.*before/i);
  assert.doesNotMatch(price, /\$\d|monthly is not offered|free trial/i);
  for (const page of [...USE_PAGES, ...MODEL_PAGES]) {
    for (const { a } of page.faq) {
      if (/free to download/i.test(a)) assert.equal(a, price, page.slug);
    }
  }
  for (const page of ALTERNATIVE_PAGES) {
    const faq = page.faq.find(({ q }) => /Anicca (?:free|cost)/i.test(q));
    assert.ok(faq?.a.startsWith(price), page.slug);
    assert.doesNotMatch(faq.a, /\$\d|monthly is not offered|free trial/i, page.slug);
  }
});
