import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { renderMarkdown } from "../lib/render-article-markdown.js";
import { businessOf } from "../lib/blog-business.mjs";

import { fileURLToPath } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { compiled } from "./helpers/render-module.mjs";

test("日本語の比較記事は出典と専用のApp Storeリンクを本文だけで示す", () => {
  const slug = "buddhist-app-for-letting-go-ja";
  const post = JSON.parse(readFileSync(new URL(`../data/research/${slug}.json`, import.meta.url)));
  assert.equal(post.slug, slug);
  assert.equal(post.lang, "ja");
  assert.equal(businessOf(slug, post.project), "anicca");
  assert.equal(post.app_store_link_in_body, true);
  assert.equal(post.character_count, [...post.markdown].length);
  const html = renderMarkdown(post.markdown);
  assert.match(html, /<table\b/);
  assert.match(html, /アニッチャを作っている/);
  const links = [...html.matchAll(/href="([^"]+)"/g)].map(m => new URL(m[1].replaceAll("&amp;", "&")));
  const store = links.filter(u => u.hostname === "apps.apple.com");
  assert.deepEqual(store.map(u => u.pathname).sort(), ["/jp/app/id1273719339", "/jp/app/id6755129214"]);
  const link = store.find(u => u.pathname.endsWith("6755129214"));
  assert.deepEqual(Object.fromEntries(link.searchParams), { pt: "93486075", ct: "letting-go-ja", mt: "8" });
  assert.ok(links.some(u => u.href === "https://www.dhammatalks.org/suttas/SN/SN36_6.html"));
  assert.doesNotMatch(html, /whop\.com|capafy\.ai|\/products\/|音声通話|チャット/);
});

test("日本語の実践案内は商品棚を重ねず、既存の比較記事は変えない", async () => {
  process.chdir(fileURLToPath(new URL("../", import.meta.url)));
  const { default: Page } = await import(compiled(new URL("../app/blog/[slug]/page.tsx", import.meta.url)));
  const render = (slug) => renderToStaticMarkup(React.createElement(Page, { params: { slug } }));
  const guide = render("buddhist-app-for-letting-go-ja");
  assert.doesNotMatch(guide, /id="faq"/);
  assert.match(guide, /<article lang="ja"/);
  assert.equal((guide.match(/href="[^"]*id6755129214/g) || []).length, 1);
  assert.doesNotMatch(guide, /capafy\.ai|whop\.com|href="\/products\/?"|Subscribe to the next one/);
  const existing = render("best-buddhist-apps-for-letting-go-2026-12-27");
  assert.equal(existing.match(/href="\/products\/?"/g)?.length, 1);
});
