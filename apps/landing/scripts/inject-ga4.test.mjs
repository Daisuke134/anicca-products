import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { injectGaIntoTree, injectGaIntoHtml, GA_MEASUREMENT_ID, GA_SNIPPET } from "./inject-ga4.mjs";

test("the exported bell page keeps shared text off external scripts", t => {
  const root = mkdtempSync(path.join(tmpdir(), "bell-export-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const bell = readFileSync(new URL("../public/bell/index.html", import.meta.url), "utf8");
  mkdirSync(path.join(root, "bell"));
  const target = path.join(root, "bell", "index.html");
  writeFileSync(target, bell);
  writeFileSync(path.join(root, "index.html"), "<html><head></head><body></body></html>");
  injectGaIntoTree(root);
  assert.ok(readFileSync(path.join(root, "index.html"), "utf8").includes(GA_SNIPPET));
  assert.equal(readFileSync(target, "utf8") === bell, true);
  assert.doesNotMatch(bell, /googletagmanager|google-analytics|<script\b[^>]*\bsrc=/i);
  assert.match(bell, /bell_tap/);
});

test("injects the GA4 snippet before </head> when missing", () => {
  const html = "<html><head><title>x</title></head><body>hi</body></html>";
  const out = injectGaIntoHtml(html);
  assert.ok(out.includes(GA_MEASUREMENT_ID));
  assert.ok(out.indexOf(GA_SNIPPET) < out.indexOf("</head>"));
});

test("is idempotent on pages that already carry the tag", () => {
  const html = `<html><head>${GA_SNIPPET}</head><body>hi</body></html>`;
  assert.equal(injectGaIntoHtml(html), html);
});

test("falls back to </body>, and leaves headless fragments untouched", () => {
  const bodyOnly = "<html><body>hi</body></html>";
  assert.ok(injectGaIntoHtml(bodyOnly).includes(GA_MEASUREMENT_ID));
  const fragment = "<p>no document structure</p>";
  assert.equal(injectGaIntoHtml(fragment), fragment);
});

import { runInNewContext } from "node:vm";
test("only the direct river link emits a click, without game or example data", () => {
  const href = "https://anicca-let-go.successfulaloes64.chatgpt.site/";
  const page = injectGaIntoHtml('<head></head><body><a href="' + href + '">Play</a></body>');
  assert.equal(injectGaIntoHtml(page), page);
  assert.equal((page.match(/game_link_click/g) || []).length, 1);
  assert.ok(!injectGaIntoHtml('<head></head>').includes('game_link_click'));
  let onClick;
  const events = [];
  const hits = [];
  const document = {addEventListener(type, fn) { if(type==="click") onClick=fn; }};
  runInNewContext(page.match(/<script id="river-click">([\s\S]+?)<\/script>/)[1], {
    document, fetch: async (url, opts) => hits.push([url, JSON.parse(opts.body), opts.credentials, opts.referrerPolicy, opts.keepalive, opts.method]), gtag: (...args) => events.push(args)
  });
  for (const target of [null, {href:"https://example.org/"}, {href}]) onClick({target:{closest:()=>target}});
  assert.deepEqual(hits, [["/.netlify/functions/hit", {t:"event",event:"game_link_click"}, "omit", "no-referrer", true, "POST"]]);
  assert.deepEqual(events, [["event","game_link_click"]]);
});

test("only known README links mark the quote form, without forwarding raw fields", () => {
  const html = '<head>' + GA_SNIPPET + '</head><body><a href="/inquiry?offer=diagnostic">Quote</a></body>';
  const page = injectGaIntoHtml(html);
  assert.equal(injectGaIntoHtml(page), page);
  const script = page.match(/<script id="inquiry-origin">([\s\S]+?)<\/script>/)?.[1];
  assert.ok(script);
  const main = "https://aniccaai.com/enterprise?utm_source=github&utm_medium=referral&utm_campaign=paid_services&utm_content=readme_en#simulation-diagnostic";
  const compare = "https://aniccaai.com/managerbench?utm_source=github&utm_medium=referral&utm_campaign=paid_services&utm_content=readme_en#compare";
  const diagnostic = "/inquiry?offer=diagnostic";
  const comparison = "/inquiry?offer=comparison";
  const untouched = [diagnostic + "#details", "https://example.org/inquiry?offer=pilot", "#compare"];
  const links = [diagnostic, comparison, ...untouched];
  const document = { querySelectorAll: () => links.map((href, i) => ({
    getAttribute: () => href, setAttribute: (_, value) => { links[i] = value; }
  })) };
  const location = new URL(main);
  const handlers = {};
  runInNewContext(script, { document, location, URLSearchParams, addEventListener: (event, fn) => { handlers[event] = fn; } });
  function visit(url, event, first = diagnostic, second = comparison) {
    location.href = url;
    handlers[event]();
    assert.deepEqual(links, [first, second, ...untouched]);
  }
  handlers.pageshow();
  assert.equal(links[0], diagnostic + "#gh_main");
  links[1] = comparison; // A newly rendered link after client-side navigation.
  visit("https://aniccaai.com/managerbench#compare", "click");
  visit(main, "popstate", diagnostic + "#gh_main");
  visit(compare, "click", diagnostic, comparison + "#gh_main");
  visit(compare.replace("readme_en", "managerbench"), "click", diagnostic, comparison + "#gh_bench");
  visit(main.replace("readme_en", "managerbench"), "pageshow", diagnostic + "#gh_bench");
  for (const url of [main.replace("enterprise", "blog"), main.replace("github", "other"),
    main.replace("readme_en", "private"), main.replace("readme_en", "readme_en&utm_content=other")]) {
    visit(main.replace("readme_en", "readme_en&other=private"), "click", diagnostic + "#gh_main");
    visit(url, "click");
  }
});

test("one localized sit link follows the introduction only on homes and registered elder pages", t => {
  const root = mkdtempSync(path.join(tmpdir(), "sit-links-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const pages = [
    ["index.html", "en", "home"], ["en.html", "en", "home"], ["ja.html", "ja", "home"],
    ["affirmation-app/elder/index.html", "en", "elder"],
    ["ja/affirmation-app/elder/one-step/index.html", "ja", "elder"],
    ["affirmation-app/elder/unknown/index.html"], ["blog/ja.html"], ["sit/index.html"],
  ];
  const store = '<a class="store" href="https://apps.apple.com/app/id6755129214?ct=home_en">iPhone</a>';
  for (const [file, , source] of pages) {
    const target = path.join(root, file);
    mkdirSync(path.dirname(target), { recursive: true });
    const intro = source === "home" ? '<p class="lead">' : "<p>";
    writeFileSync(target, `<head>${GA_SNIPPET}</head><body><h1>Title</h1>\n${intro}Intro</p>\n${store}</body>`);
  }
  injectGaIntoTree(root);
  assert.equal(injectGaIntoTree(root).injected, 0);
  for (const [file, lang, source] of pages) {
    const html = readFileSync(path.join(root, file), "utf8");
    assert.equal(html.split('href="/sit/').length - 1, source ? 1 : 0, file);
    assert.ok(html.includes(store));
    if (!source) continue;
    const link = html.slice(html.indexOf("Intro</p>") + 9, html.indexOf(store));
    assert.ok(link.includes(`href="/sit/?lang=${lang}&amp;from=${source}"`));
    assert.ok(link.includes(lang === "ja" ? "1分だけ、アニッチャと座る" : "Sit with Anicca for one minute"));
  }
});
