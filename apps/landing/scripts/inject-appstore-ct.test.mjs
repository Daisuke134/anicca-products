import { test } from "node:test";
import assert from "node:assert/strict";
import { runInNewContext } from "node:vm";
import { mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { tmpdir } from "node:os";
import {
  addCampaignToHref,
  addFallbackCampaign,
  HOMEPAGE_CAMPAIGNS,
  injectHtml,
  injectRuntime,
  injectTreeVerified,
  PROVIDER_TOKEN,
  MOUNT_PARAM,
  RUNTIME_MARKER,
  RUNTIME_SCRIPT,
} from "./inject-appstore-ct.mjs";

const PAGE_EN =
  '<html><body><p><a href="/affirmation-app">See the Anicca app page →</a> · ' +
  '<a href="https://apps.apple.com/app/id6755129214">Download on the App Store →</a></p></body></html>';

function fakeLink(href) {
  return {
    href,
    getAttribute() {
      return this.href;
    },
    setAttribute(_name, value) {
      this.href = value;
    },
  };
}

function runRuntime(search, links, path = "/en") {
  const body = RUNTIME_SCRIPT.replace(/^<script[^>]*>/, "").replace(/<\/script>$/, "");
  const window = { location: { search, href: "https://aniccaai.com" + path, origin: "https://aniccaai.com" } };
  runInNewContext(body, {
    window,
    document: { querySelectorAll: () => links },
    URL,
    URLSearchParams,
  });
  return links.map((link) => link.href);
}

test("the iPhone guide preserves its own campaign and the other apps' original links", () => {
  const route = "/buddhist-meditation-app/";
  const source = readFileSync(new URL("../public" + route + "index.html", import.meta.url), "utf8");
  const exportHtml = injectHtml(source, { route });
  const urls = (html) => Array.from(html.matchAll(/href="(https:\/\/apps\.apple\.com\/[^"]+)"/g),
    ([, raw]) => raw.replaceAll("&amp;", "&"));
  const original = urls(source);
  assert.equal(original.length, 5);
  for (const query of ["", "?ct=from_social"]) {
    const links = urls(exportHtml).map(fakeLink);
    if (exportHtml.includes(RUNTIME_MARKER)) runRuntime(query, links, route);
    assert.deepEqual(links.map((a) => a.href), original);
  }
});

test("homepage CTA gains the locale campaign and Apple's provider token", () => {
  const href = addCampaignToHref("https://apps.apple.com/app/id6755129214", "home_en");
  const url = new URL(href);
  assert.equal(url.searchParams.get("ct"), "home_en");
  assert.equal(url.searchParams.get("pt"), "93486075");
  assert.equal(url.searchParams.get("mt"), "8");
});

test("a CTA that already carries a query is never rewritten", () => {
  const existing = "https://apps.apple.com/jp/app/id6755129214?pt=93486075&ct=youtube_bio&mt=8";
  assert.equal(addCampaignToHref(existing, "home_ja"), existing);
});

test("developer pages and non-Apple links are not treated as App Store CTAs", () => {
  const developer = "https://apps.apple.com/us/developer/daisuke-narita/id1852117244";
  assert.equal(addCampaignToHref(developer, "home_en"), developer);
  assert.equal(addCampaignToHref("https://example.com/app/x", "home_en"), "https://example.com/app/x");
});

test("EN homepage pages get home_en, JA gets home_ja", () => {
  for (const [file, ct] of [
    ["index.html", "home_en"],
    ["en.html", "home_en"],
    ["ja.html", "home_ja"],
  ]) {
    const html = addFallbackCampaign(PAGE_EN, ct);
    assert.match(html, new RegExp(`ct=${ct}`), `${file} must carry ${ct}`);
    assert.match(html, /pt=93486075/);
  }
});

const banner = '<meta name="apple-itunes-app" content="app-id=6755129214">';

test("only Anicca homes and registered elder pages advertise the app in Safari", () => {
  const page = PAGE_EN.replace("<html>", "<html><head></head>");
  for (const file of ["index.html", "en.html", "ja.html"]) {
    const options = { fallbackCt: HOMEPAGE_CAMPAIGNS.get(file) };
    const html = injectHtml(page, options);
    assert.ok(html.includes(`<head>${banner}</head>`), file);
    assert.equal(injectHtml(html, options), html);
    assert.doesNotMatch(injectHtml(page.replace("6755129214", "6759667221"), options), /apple-itunes-app/);
  }
  for (const route of ["/blog/old/", "/clients/", "/affirmation-app/elder/unknown/"]) {
    assert.doesNotMatch(injectHtml(page, { route }), /apple-itunes-app/);
  }
});

test("the runtime rewrite is injected once, before </body>", () => {
  const once = injectRuntime(PAGE_EN);
  assert.ok(once.includes(RUNTIME_MARKER));
  assert.ok(once.indexOf(RUNTIME_MARKER) < once.indexOf("</body>"));
  assert.equal(injectRuntime(once), once);
});

test("pages without an App Store CTA and Next.js export pages are left untouched", () => {
  const plain = "<html><body><a href=\"/open\">Open</a></body></html>";
  assert.equal(injectHtml(plain), plain);
  const nextPage = '<html><body><a href="https://apps.apple.com/app/id6755129214">x</a>' +
    '<script src="/_next/static/chunks/main.js"></script></body></html>';
  assert.equal(injectHtml(nextPage, { fallbackCt: "home_en" }), nextPage);
});

test("incoming ct overrides the campaign and follows the visitor into /affirmation-app", () => {
  const links = [
    fakeLink("https://apps.apple.com/app/id6755129214?pt=93486075&ct=home_en&mt=8"),
    fakeLink("/affirmation-app"),
    fakeLink("/ja"),
    fakeLink("https://apps.apple.com/us/developer/daisuke-narita/id1852117244"),
    fakeLink("/blog"),
  ];
  const [appStore, appPage, jaPage, developer, blog] = runRuntime("?ct=probe-20261115", links);
  const appStoreUrl = new URL(appStore);
  assert.equal(appStoreUrl.searchParams.get("ct"), "probe-20261115");
  assert.equal(appStoreUrl.searchParams.get("pt"), "93486075");
  assert.equal(appStoreUrl.searchParams.get("mt"), "8");
  assert.equal(appPage, "/affirmation-app?ct=probe-20261115");
  assert.equal(jaPage, "/ja?ct=probe-20261115");
  assert.equal(developer, "https://apps.apple.com/us/developer/daisuke-narita/id1852117244");
  assert.equal(blog, "/blog");
});

test("the last homepage rewrite keeps the overlay campaign rules", () => {
  const hrefs = ["https://apps.apple.com/app/id6755129214?ct=home_en", "/ja"];
  for (const ct of ["a".repeat(31), "a%00b", "a%1Fb", "a%7Fb", "%20"]) {
    for (const path of ["/", "/en", "/ja", "/ja/"]) {
      assert.deepEqual(runRuntime("?ct=" + ct, hrefs.map(fakeLink), path), hrefs);
    }
  }
  const other = "x".repeat(31);
  const [untouched] = runRuntime("?ct=" + other, hrefs.map(fakeLink), "/article");
  assert.equal(new URL(untouched).searchParams.get("ct"), other);
  const valid = "v".repeat(30);
  const [store, lang] = runRuntime("?ct=%20" + valid + "%20", hrefs.map(fakeLink));
  assert.equal(new URL(store).searchParams.get("ct"), valid);
  assert.equal(lang, "/ja?ct=" + valid);
});

test("no incoming ct means the served campaign stays exactly as built", () => {
  const links = [fakeLink("https://apps.apple.com/app/id6755129214?ct=home_en")];
  assert.deepEqual(runRuntime("", links), ["https://apps.apple.com/app/id6755129214?ct=home_en"]);
});

function clickStore(pathname, fallbackCt, fetch, href = "https://apps.apple.com/app/id6755129214", search = "") {
  const html = injectHtml(PAGE_EN, { fallbackCt });
  assert.equal(injectHtml(html, { fallbackCt }), html);
  return clickPage(html, pathname, fetch, href, search);
}

function clickPage(html, pathname, fetch, href, search = "", isTrusted = false, origin = "https://aniccaai.com") {
  const link = fakeLink(href);
  const listeners = [];
  const document = {
    querySelectorAll: () => [link],
    addEventListener(name, listener) {
      if (name === "click") listeners.push(listener);
    },
  };
  for (const [, script] of html.matchAll(/<script data-(?:app-store-ct|home-store-click|elder-store-click)>([\s\S]*?)<\/script>/g)) {
    runInNewContext(script, {
      window: { location: new URL(origin + pathname + search) },
      document, fetch, URL, URLSearchParams,
    });
  }
  const before = link.href;
  let prevented = false;
  for (const listener of listeners) {
    listener({ isTrusted, target: { closest: () => link }, preventDefault() { prevented = true; } });
  }
  assert.equal(prevented, false);
  assert.equal(link.href, before);
  return link.href;
}

test("static homes send one fixed, anonymous event while Apple keeps the incoming campaign", () => {
  for (const pathname of ["/", "/en", "/en/", "/ja", "/ja/"]) {
    const type = pathname.startsWith("/ja") ? "home_ja" : "home_en";
    const requests = [];
    const href = clickStore(pathname, type, async (...args) => requests.push(args),
      "https://apps.apple.com/jp/app/anicca/id6755129214", "?ct=private");
    assert.equal(new URL(href).searchParams.get("ct"), "private");
    assert.equal(requests.length, 1);
    const [[endpoint, options]] = requests;
    assert.equal(endpoint, "/.netlify/functions/hit");
    assert.equal(options.method, "POST");
    assert.equal(options.keepalive, true);
    assert.equal(options.credentials, "omit");
    assert.equal(options.referrerPolicy, "no-referrer");
    assert.deepEqual(JSON.parse(options.body), {
      t: "event", event: "app_store_click", path: pathname.replace(/\/$/, "") || "/", type,
    });
  }
});

test("static store taps keep one event and add Anicca only on trusted production clicks", () => {
  const html = injectHtml(PAGE_EN, { fallbackCt: "home_en" });
  const href = "https://apps.apple.com/app/id6755129214";
  for (const [search, origin, expected] of [
    ["", "https://aniccaai.com", "6755129214"],
    ["?diagnostic", "https://aniccaai.com", undefined],
    ["", "https://preview.example", undefined],
  ]) {
    const calls = [];
    clickPage(html, "/", async (_, opts) => calls.push(JSON.parse(opts.body)), href, search, true, origin);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].siteAppId, expected);
    assert.equal(calls[0].type, "home_en");
  }
});

test("other pages, hosts and apps never count as home clicks", () => {
  let calls = 0;
  const fetch = async () => { calls++; };
  clickStore("/en", null, fetch);
  clickStore("/affirmation-app", "home_en", fetch);
  for (const href of [
    "http://apps.apple.com/app/id6755129214", "https://apps.apple.com.example.org/app/id6755129214",
    "https://apps.apple.com/app/id67551292140", "https://apps.apple.com/developer/id6755129214",
    "https://apps.apple.com/app/id123?ct=id6755129214",
  ]) clickStore("/", "home_en", fetch, href);
  assert.equal(calls, 0);
});

test("without incoming ct even failed tracking leaves the direct Apple link usable", () => {
  let calls = 0;
  function fail() { calls++; throw new Error("offline"); }
  for (const fetch of [undefined, fail, async () => fail()]) clickStore("/", "home_en", fetch);
  assert.equal(calls, 2);
});

test("each published elder page keeps its source and shares one Apple campaign", () => {
  const root = mkdtempSync(join(tmpdir(), "elder-clicks-"));
  try {
    const sources = new Map();
    for (const prefix of ["", "ja/"]) {
      const dir = prefix + "affirmation-app/elder/";
      const original = new URL("../public/" + dir, import.meta.url);
      const slugs = readdirSync(original, { withFileTypes: true }).filter(entry => entry.isDirectory());
      assert.ok(slugs.length > 0);
      for (const slug of ["", ...slugs.map(entry => entry.name + "/")]) {
        const source = readFileSync(new URL(slug + "index.html", original), "utf8");
        const filename = join(root, dir, slug, "index.html");
        mkdirSync(dirname(filename), { recursive: true });
        writeFileSync(filename, source);
        sources.set("/" + dir + slug, { filename, src: source.match(/\?src=(seo_elder[^"]+)"/)[1] });
      }
    }
    assert.equal(injectTreeVerified(root).injected, sources.size);
    for (const [route, { filename, src }] of sources) {
      const html = readFileSync(filename, "utf8");
      assert.ok(html.split("</head>")[0].includes(banner), route);
      assert.equal(html.match(/apple-itunes-app/g)?.length, 1, route);
      const href = html.match(/class="cta" href="([^"]+)"/)[1];
      assert.deepEqual(Object.fromEntries(new URL(href).searchParams), {
        src, pt: PROVIDER_TOKEN, mt: MOUNT_PARAM, ct: "elder_web",
      }, route);
      const calls = [];
      const final = clickPage(html, route, async (...args) => calls.push(args), href, "?ct=known_inbound&private=secret");
      assert.equal(new URL(final).searchParams.get("ct"), "known_inbound");
      const trusted = [];
      clickPage(html, route, async (_, opts) => trusted.push(JSON.parse(opts.body)), href, "", true);
      assert.deepEqual(trusted, [{ t: "event", event: "app_store_click", path: route, type: src, siteAppId: "6755129214" }]);
      const noSlash = clickPage(html, route.slice(0, -1), undefined, href, "?ct=" + "x".repeat(31));
      assert.equal(new URL(noSlash).searchParams.get("ct"), "elder_web", route);
      assert.equal(calls.length, 1);
      const [endpoint, opts] = calls[0];
      assert.equal(endpoint, "/.netlify/functions/hit");
      assert.deepEqual(JSON.parse(opts.body), { t: "event", event: "app_store_click", path: route, type: src });
      assert.equal(opts.credentials, "omit");
      assert.equal(opts.referrerPolicy, "no-referrer");
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("the elder fallback is limited to the matching page and exact plain source", () => {
  const route = "/ja/affirmation-app/elder/second-arrow/";
  const base = "https://apps.apple.com/app/id6755129214?src=seo_elder-st-08-ja";
  const page = href => '<body><a href="' + href + '">Anicca</a></body>';
  for (const href of [base + "&ct=old", base + "&x=other", base.replace("08", "01"), base.replace("6755129214", "123")]) {
    const html = injectHtml(page(href), { route });
    assert.ok(html.includes('href="' + href + '"'));
    assert.ok(!html.includes("data-elder-store-click"));
  }
  assert.ok(!injectHtml(page(base), { route: "/ja/not-elder/" }).includes("elder_web"));
  const html = injectHtml(page(base), { route });
  const href = html.match(/href="([^"]+)"/)[1];
  let count = 0;
  const fail = () => { count++; throw new Error("offline"); };
  for (const search of ["", "?ct=%0A", "?ct=" + "x".repeat(31)]) {
    const final = clickPage(html, route, fail, href, search);
    assert.equal(new URL(final).searchParams.get("ct"), "elder_web");
  }
  assert.equal(count, 3);
  for (const wrong of [href.replace("08", "01"), href.replace("6755129214", "123")]) clickPage(html, route, fail, wrong);
  clickPage(html, "/ja/", fail, href);
  assert.equal(count, 3);
});
