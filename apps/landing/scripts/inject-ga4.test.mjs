import { test } from "node:test";
import assert from "node:assert/strict";
import { injectGaIntoHtml, GA_MEASUREMENT_ID, GA_SNIPPET } from "./inject-ga4.mjs";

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
  function visit(content, source = "github", trigger = "pageshow") {
    const links = ["/inquiry?offer=diagnostic", "/inquiry?offer=comparison", "https://example.org/inquiry?offer=pilot"];
    const document = { querySelectorAll: () => links.map((href, i) => ({
      getAttribute: () => href, setAttribute: (_, value) => { links[i] = value; }
    })) };
    const search = "?utm_source=" + source + "&utm_medium=referral&utm_campaign=paid_services&utm_content=" + content;
    runInNewContext(script, { document, location: { search }, URLSearchParams, addEventListener: (event, fn) => { if (event === trigger) fn(); } });
    return links;
  }
  assert.equal(visit("readme_en&other=private")[0], "/inquiry?offer=diagnostic#gh_main");
  assert.equal(visit("managerbench", "github", "click")[1], "/inquiry?offer=comparison#gh_bench");
  assert.equal(visit("managerbench")[1], "/inquiry?offer=comparison#gh_bench");
  assert.equal(visit("readme_en")[2], "https://example.org/inquiry?offer=pilot");
  for (const links of [visit("other"), visit("readme_en", "unknown"), visit("readme_en&utm_content=other")]) {
    assert.equal(links[0], "/inquiry?offer=diagnostic");
  }
});
