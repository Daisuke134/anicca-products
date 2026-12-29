const { test } = require("node:test");
const assert = require("node:assert/strict");
const { runInNewContext } = require("node:vm");

const { makeMarketingGoHandler, makePostHogCapture, makeSupabasePersist } = require("../marketing-go");
const productionHandler = require("../../marketing-go");

const products = {
  ai: { productId: "aniccaios", kind: "app", appId: "6755129214", slug: "anicca", providerToken: "93486075", mediaType: "8" },
  ho: { productId: "honne", kind: "app", appId: "6759667221" },
  ej: { productId: "ebook-ja", kind: "web", path: "/achan" },
  ee: { productId: "ebook-en", kind: "web", path: "/monk" },
  hl: { productId: "hook-lab", kind: "capafy", agentId: "8123079349", ct: "hooklab_ig" },
};

const COMPUTER_UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15";
const BROWSER_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";

function event(token, method = "GET", queryStringParameters) {
  const result = {
    httpMethod: method,
    path: `/go/${token}`,
    rawUrl: `https://aniccaai.com/go/${token}`,
    headers: { "user-agent": BROWSER_UA },
  };
  if (queryStringParameters) result.queryStringParameters = queryStringParameters;
  return result;
}

test("redirect counter records only successful human Anicca GETs at receipt time", async () => {
  const before = "2026-12-25T23:59:59.999Z";
  let time = before;
  const writes = [];
  const handler = makeMarketingGoHandler({
    products: { ...products, ho: { ...products.ho, slug: "honne" } },
    providerToken: "123456",
    now: () => time,
    persist: async () => {},
    capturePostHog: async ({ properties }) => {
      time = "2026-12-26T00:00:00.000Z";
      if (properties.ct === "fail") throw new Error("unavailable");
    },
    recordRedirect: async (...args) => writes.push(args),
  });
  for (const [request, status] of [
    [event("anicca", "GET", { ct: "Link_A" }), 302],
    [event("anicca", "GET", { ct: "fail" }), 302],
    [event("anicca", "GET", { diagnostic: "1" }), 302],
    [event("anicca", "GET", { check: "1" }), 302],
    [event("anicca", "HEAD"), 302],
    [event("other/anicca"), 302],
    [event("anicca", "POST"), 405],
    [event("honne"), 302],
    [event("ai_abcdefghijklmnopqrst"), 302],
    [goEvent("curl/8"), 302],
    [goEvent(BROWSER_UA + " AniccaCheck"), 302],
  ]) assert.equal((await handler(request)).statusCode, status);
  assert.deepEqual(writes, [["Link_A", new Date(before)], ["fail", new Date("2026-12-26T00:00:00.000Z")]]);
});

test("additional counter failure or delay preserves the redirect", { timeout: 2500 }, async () => {
  let calls = 0;
  const handler = makeMarketingGoHandler({
    products,
    persist: async () => {},
    capturePostHog: async () => {},
    recordRedirect: async () => {
      if (++calls === 1) throw new Error("unavailable");
      return new Promise(() => {});
    },
  });
  for (let i = 0; i < 2; i++) {
    const response = await handler(event("anicca"));
    assert.equal(response.statusCode, 302);
    assert.equal(new URL(response.headers.location).searchParams.get("ct"), "anicca_go_direct");
  }
  assert.equal(calls, 2);
});

test("persists a minimal click receipt before redirecting an app campaign", async () => {
  const writes = [];
  const handler = makeMarketingGoHandler({
    products,
    providerToken: "123456",
    now: () => "2026-08-01T00:00:00.000Z",
    receiptId: () => "click-1",
    persist: async (key, value) => writes.push([key, value]),
  });
  const token = "ai_abcdefghijklmnopqrst";
  const response = await handler(event(token));
  assert.equal(response.statusCode, 302);
  assert.match(response.headers.location, /apps\.apple\.com\/app\/id6755129214/);
  assert.match(response.headers.location, new RegExp(`ct=${token}`));
  assert.equal(response.headers["x-click-receipt"], "click-1");
  assert.deepEqual(writes, [["clicks/click-1", {
    schema_version: 1,
    receipt_id: "click-1",
    campaign_token: token,
    product_id: "aniccaios",
    clicked_at: "2026-08-01T00:00:00.000Z",
  }]]);
});

test("Anicca app slug captures an anonymous PostHog event before preserving Apple campaign parameters", async () => {
  const captures = [];
  const handler = makeMarketingGoHandler({
    products,
    providerToken: "123456",
    persist: async () => {},
    capturePostHog: async (capture) => { captures.push(capture); },
    distinctId: () => "anon-test-id",
  });
  const response = await handler(event("anicca", "GET", { ct: "campaign-test_1" }));

  assert.equal(response.statusCode, 302);
  const destination = new URL(response.headers.location);
  assert.equal(destination.origin, "https://apps.apple.com");
  assert.equal(destination.pathname, "/app/id6755129214");
  assert.equal(destination.searchParams.get("ct"), "campaign-test_1");
  assert.equal(destination.searchParams.get("pt"), "93486075");
  assert.equal(destination.searchParams.get("mt"), "8");
  assert.deepEqual(captures, [{
    distinctId: "anon-test-id",
    event: "app_store_click",
    properties: {
      app: "anicca",
      ct: "campaign-test_1",
      pt: "93486075",
      source: "web_redirect",
      human: true,
      traffic_class: "human",
      bot_reason: "",
      visitor_ip: "",
      user_agent: BROWSER_UA,
      device: "ios",
      http_method: "GET",
      referrer: "",
      $raw_user_agent: BROWSER_UA,
      "$process_person_profile": false,
    },
  }]);
});

test("PostHog capture sends a minimal anonymous event to the fixed US endpoint", async () => {
  let request;
  const capture = makePostHogCapture({
    apiKey: "test-project-token",
    fetchImpl: async (url, options) => {
      request = { url, options };
      return { ok: true, status: 200 };
    },
  });
  await capture({
    distinctId: "anon-test-id",
    event: "app_store_click",
    properties: { app: "anicca", ct: "campaign-test", "$process_person_profile": false },
  });

  assert.equal(request.url, "https://us.i.posthog.com/i/v0/e/");
  assert.equal(request.options.method, "POST");
  assert.deepEqual(JSON.parse(request.options.body), {
    api_key: "test-project-token",
    distinct_id: "anon-test-id",
    event: "app_store_click",
    properties: { app: "anicca", ct: "campaign-test", "$process_person_profile": false },
  });
});

test("PostHog capture rejects non-success responses without exposing the project token", async () => {
  const capture = makePostHogCapture({
    apiKey: "test-project-token",
    fetchImpl: async () => ({ ok: false, status: 503 }),
  });
  await assert.rejects(
    capture({ distinctId: "anon-test-id", event: "app_store_click", properties: { ct: "test" } }),
    (error) => error.message.includes("503") && !error.message.includes("test-project-token"),
  );
});

test("Anicca app slug without ct still redirects to the App Store with a default campaign", async () => {
  for (const query of [undefined, {}, { ct: " " }]) {
    const captures = [];
    const handler = makeMarketingGoHandler({ products, providerToken: "1", persist: async () => {}, capturePostHog: async (c) => { captures.push(c); } });
    const response = await handler(event("anicca", "GET", query));
    assert.notEqual(response.statusCode, 400);
    assert.equal(response.statusCode, 302);
    assert.equal(response.headers.location, "https://apps.apple.com/app/id6755129214?ct=anicca_go_direct&pt=93486075&mt=8");
    assert.equal(captures.length, 1);
    assert.equal(captures[0].properties.ct, "anicca_go_direct");
  }
});

test("a person still reaches the App Store when PostHog does not accept the event", async () => {
  const handler = makeMarketingGoHandler({
    products,
    persist: async () => {},
    capturePostHog: async () => { throw new Error("capture unavailable"); },
  });
  const response = await handler(event("anicca", "GET", { ct: "campaign-test" }));
  assert.equal(response.statusCode, 302);
  assert.equal(response.headers.location, "https://apps.apple.com/app/id6755129214?ct=campaign-test&pt=93486075&mt=8");
});

test("an Android phone gets the one-minute sit, everyone else the App Store", async () => {
  const captures = [];
  const handler = makeMarketingGoHandler({ products, persist: async () => {}, capturePostHog: async (x) => captures.push(x) });
  const android = "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36";
  const iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1";
  const go = async (ua, lang) => {
    const request = event("anicca", "GET", { ct: "tt_jp" });
    request.headers = { "user-agent": ua, "accept-language": lang };
    return (await handler(request)).headers.location;
  };
  assert.equal(await go(android, "ja-JP,ja;q=0.9"), "https://aniccaai.com/sit/?lang=ja&from=android");
  assert.equal(await go(android, "en-US"), "https://aniccaai.com/sit/?lang=en&from=android");
  for (const ua of [iphone, BROWSER_UA]) assert.match(await go(ua, "ja"), /^https:\/\/apps\.apple\.com\/app\/id6755129214/);
  assert.deepEqual(captures.map((x) => [x.event, x.properties.device]),
    [["go_android_to_sit", "android"], ["go_android_to_sit", "android"], ["app_store_click", "ios"], ["app_store_click", "ios"]]);
});

test("routes ebook tokens only to their fixed product page", async () => {
  const handler = makeMarketingGoHandler({
    products,
    providerToken: "123456",
    receiptId: () => "click-2",
    persist: async () => {},
  });
  const token = "ej_cs6k5hu42kvx65x66imw"; // Life Manager creative.contract.1 golden vector
  const response = await handler(event(token));
  assert.equal(response.statusCode, 302);
  assert.equal(
    response.headers.location,
    `https://aniccaai.com/achan?utm_source=social&utm_medium=owned_redirect&utm_campaign=${token}`,
  );
});

test("rejects invalid tokens and non-GET methods without writing", async () => {
  let writes = 0;
  const handler = makeMarketingGoHandler({
    products,
    providerToken: "123456",
    persist: async () => { writes += 1; },
  });
  assert.equal((await handler(event("ai_bad"))).statusCode, 404);
  assert.equal((await handler(event("ai_abcdefghijklmnopqrst", "POST"))).statusCode, 405);
  assert.equal(writes, 0);
});

test("storage failure returns 503 and never emits a redirect", async () => {
  const handler = makeMarketingGoHandler({
    products,
    providerToken: "123456",
    persist: async () => { throw new Error("blob unavailable"); },
  });
  const response = await handler(event("ee_abcdefghijklmnopqrst"));
  assert.equal(response.statusCode, 503);
  assert.equal(response.headers.location, undefined);
  assert.doesNotMatch(response.body, /blob unavailable/);
});

test("receipt excludes IP, user agent, referrer, cookies, and raw query", async () => {
  let receipt;
  const handler = makeMarketingGoHandler({
    products,
    providerToken: "123456",
    receiptId: () => "click-3",
    persist: async (_key, value) => { receipt = value; },
  });
  const input = event("ho_abcdefghijklmnopqrst");
  input.headers = {
    "x-forwarded-for": "203.0.113.5",
    "user-agent": "private-agent",
    referer: "https://private.example/",
    cookie: "private-cookie",
  };
  input.rawQuery = "secret=private";
  await handler(input);
  const serialized = JSON.stringify(receipt);
  for (const privateValue of ["203.0.113.5", "private-agent", "private.example", "private-cookie", "secret"])
    assert.equal(serialized.includes(privateValue), false);
});

test("Supabase persistence writes only the receipt to the locked table", async () => {
  let request;
  const persist = makeSupabasePersist({
    url: "https://project.supabase.co",
    serviceKey: "service-secret",
    fetchImpl: async (url, options) => {
      request = { url, options };
      return { ok: true, status: 201 };
    },
  });
  const receipt = {
    schema_version: 1,
    receipt_id: "00000000-0000-4000-8000-000000000001",
    campaign_token: "ee_abcdefghijklmnopqrst",
    product_id: "ebook-en",
    clicked_at: "2026-08-01T00:00:00.000Z",
  };
  await persist("ignored", receipt);
  assert.equal(request.url, "https://project.supabase.co/rest/v1/marketing_click_receipts");
  assert.equal(request.options.method, "POST");
  assert.deepEqual(JSON.parse(request.options.body), receipt);
  assert.equal(request.options.headers.apikey, "service-secret");
  assert.equal(request.options.headers.Authorization, "Bearer service-secret");
  assert.equal(request.options.headers.Prefer, "return=minimal");
});

test("Supabase persistence fails closed without leaking its key", async () => {
  const persist = makeSupabasePersist({
    url: "https://project.supabase.co",
    serviceKey: "service-secret",
    fetchImpl: async () => ({ ok: false, status: 503 }),
  });
  await assert.rejects(
    persist("ignored", { receipt_id: "x" }),
    (error) => error.message.includes("503") && !error.message.includes("service-secret"),
  );
});

// AFFILIATE_CTA_V1
test("affiliate tokens persist exact placement before fixed-host redirect", async () => {
  const writes = [];
  const handler = makeMarketingGoHandler({
    products, providerToken: "123456", receiptId: () => "click-affiliate",
    persist: async (_key, value) => writes.push(value),
  });
  const placement = "elevenlabs-discovered-voice-changer-en-1";
  const response = await handler(event(`af_${placement}`));
  assert.equal(response.statusCode, 302);
  assert.equal(response.headers.location, `https://try.elevenlabs.io/${placement}`);
  assert.equal(writes[0].product_id, placement);
  assert.equal(JSON.stringify(writes[0]).includes("try.elevenlabs.io"), false);
});

test("compact affiliate experiment tokens preserve exact placement redirect", async () => {
  const writes = [];
  const handler = makeMarketingGoHandler({
    products, providerToken: "", receiptId: () => "click-experiment",
    persist: async (_key, value) => writes.push(value),
  });
  const placement = "elevenlabs-discovered-subtitle-translator-en-experiment-c682536aed63-1";
  const response = await handler(event(`af_${placement}`));
  assert.equal(response.statusCode, 302);
  assert.equal(response.headers.location, `https://try.elevenlabs.io/${placement}`);
  assert.equal(writes[0].product_id, placement);
  assert.equal((await handler(event(
    "af_elevenlabs-discovered-subtitle-translator-en-experiment-nothex123456-1",
  ))).statusCode, 404);
  assert.equal((await handler(event(
    `af_elevenlabs-discovered-${"a".repeat(61)}-en-experiment-c682536aed63-1`,
  ))).statusCode, 404);
});

// AFFILIATE_CTA_V2
test("affiliate redirect does not require App Store provider token", async () => {
  const writes = [];
  const handler = makeMarketingGoHandler({
    products, providerToken: "", persist: async (_key, value) => writes.push(value),
  });
  const placement = "elevenlabs-discovered-voice-changer-en-1";
  assert.equal((await handler(event(`af_${placement}`))).statusCode, 302);
  assert.equal(writes.length, 1);
  assert.equal((await handler(event("af_bad"))).statusCode, 404);
  assert.equal(writes.length, 1);
  assert.equal((await handler(event("ai_abcdefghijklmnopqrst"))).statusCode, 503);
  assert.equal(writes.length, 1);
});

test("production Hook Lab route records the exact publication token and fixed registered CT", async () => {
  const originalUrl = process.env.SUPABASE_URL;
  const originalKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const originalFetch = globalThis.fetch;
  let request;
  process.env.SUPABASE_URL = "https://project.supabase.co";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-key";
  globalThis.fetch = async (url, options) => {
    request = { url, options };
    return { ok: true, status: 201 };
  };
  try {
    const token = "hl_abcdefghijklmnopqrst";
    const response = await productionHandler.handler(event(token));
    assert.equal(response.statusCode, 302);
    assert.equal(response.headers.location, "https://capafy.ai/agent/8123079349?ct=hooklab_ig");
    assert.equal(response.headers["x-click-receipt"] !== undefined, true);
    assert.equal(request.url, "https://project.supabase.co/rest/v1/marketing_click_receipts");
    assert.equal(request.options.method, "POST");
    const receipt = JSON.parse(request.options.body);
    assert.equal(receipt.campaign_token, token);
    assert.equal(receipt.product_id, "hook-lab");
    assert.equal(receipt.receipt_id, response.headers["x-click-receipt"]);
  } finally {
    if (originalUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = originalUrl;
    if (originalKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    else process.env.SUPABASE_SERVICE_ROLE_KEY = originalKey;
    globalThis.fetch = originalFetch;
  }
});

test("production Anicca route captures PostHog before returning the App Store redirect", async () => {
  const originalUrl = process.env.SUPABASE_URL;
  const originalServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const originalProviderToken = process.env.ASC_VENDOR_NUMBER;
  const originalFetch = globalThis.fetch;
  let posthogRequest;
  process.env.SUPABASE_URL = "https://project.supabase.co";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-key";
  process.env.ASC_VENDOR_NUMBER = "123456";
  globalThis.fetch = async (url, options) => {
    posthogRequest = { url, options };
    return { ok: true, status: 200 };
  };
  try {
    const response = await productionHandler.handler(event("anicca", "GET", { ct: "codex-test" }));
    assert.equal(response.statusCode, 302);
    const destination = new URL(response.headers.location);
    assert.equal(destination.searchParams.get("ct"), "codex-test");
    assert.equal(destination.searchParams.get("pt"), "93486075");
    assert.equal(posthogRequest.url, "https://us.i.posthog.com/i/v0/e/");
    const capture = JSON.parse(posthogRequest.options.body);
    assert.equal(capture.api_key.length > 0, true);
    assert.equal(capture.event, "app_store_click");
    assert.equal(capture.properties.ct, "codex-test");
    assert.equal(capture.properties.pt, "93486075");
    assert.equal(Object.hasOwn(capture.properties, "ppid"), false);
    const ppid = "c268c141-4d9c-4da7-a195-09cffe53028c";
    const campaign = await productionHandler.handler(event("anicca", "GET", { ct: "sns", ppid, diagnostic: "1" }));
    assert.equal(campaign.statusCode, 302);
    assert.equal(new URL(campaign.headers.location).searchParams.get("ppid"), ppid);
    const diagnostic = JSON.parse(posthogRequest.options.body);
    assert.equal(diagnostic.event, "app_store_click_nonhuman");
    assert.equal(diagnostic.properties.ppid, ppid);
    await productionHandler.handler(event("anicca", "HEAD", { ct: "sns", ppid: "unlisted", check: "1" }));
    assert.equal(Object.hasOwn(JSON.parse(posthogRequest.options.body).properties, "ppid"), false);
  } finally {
    if (originalUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = originalUrl;
    if (originalServiceKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    else process.env.SUPABASE_SERVICE_ROLE_KEY = originalServiceKey;
    if (originalProviderToken === undefined) delete process.env.ASC_VENDOR_NUMBER;
    else process.env.ASC_VENDOR_NUMBER = originalProviderToken;
    globalThis.fetch = originalFetch;
  }
});

test("Hook Lab diagnostics do not persist a click receipt or redirect", async () => {
  let writes = 0;
  const handler = makeMarketingGoHandler({
    products,
    providerToken: "",
    persist: async () => { writes += 1; },
  });
  const response = await handler(event(
    "hl_abcdefghijklmnopqrst", "GET", { diagnostic: "1" },
  ));
  assert.equal(response.statusCode, 204);
  assert.equal(response.headers.location, undefined);
  assert.equal(writes, 0);
});

test("affiliate storage failure still redirects to the fixed affiliate host and logs", async () => {
  const placement = "elevenlabs-discovered-voice-changer-en-1";
  const logged = [];
  const originalError = console.error;
  console.error = (...args) => logged.push(args.join(" "));
  try {
    const handler = makeMarketingGoHandler({
      products,
      receiptId: () => "click-af",
      persist: async () => { throw new Error("click receipt storage failed: HTTP 400"); },
    });
    const response = await handler(event(`af_${placement}`));
    assert.equal(response.statusCode, 302);
    assert.equal(response.headers.location, `https://try.elevenlabs.io/${placement}`);
    assert.equal(response.headers["x-click-receipt"], undefined);
    assert.equal(logged.length, 1);
    assert.match(logged[0], /HTTP 400/);
  } finally {
    console.error = originalError;
  }
  const web = makeMarketingGoHandler({
    products,
    persist: async () => { throw new Error("down"); },
  });
  assert.equal((await web(event("ej_abcdefghijklmnopqrst"))).statusCode, 503);
});

function goEvent(ua, extra = {}) {
  return {
    httpMethod: extra.method || "GET",
    path: "/go/anicca",
    queryStringParameters: { ct: extra.ct || "bluesky_x_bio" },
    headers: { "user-agent": ua, "x-nf-client-connection-ip": extra.ip || "203.0.113.9", "x-forwarded-for": "203.0.113.9, 10.0.0.1" },
  };
}

test("classifies human, bot, internal and test clicks and records the real visitor IP", async () => {
  const captures = [];
  const handler = makeMarketingGoHandler({ products, providerToken: "1", persist: async () => {}, capturePostHog: async (c) => { captures.push(c); }, distinctId: () => "d" });
  const iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
  for (const [ev, cls] of [
    [goEvent(iphone), "human"],
    [goEvent("Mozilla/5.0 (compatible; Bluesky Cardyb/1.1; +mailto:support@bsky.app)"), "bot"],
    [goEvent("facebookexternalhit/1.1"), "bot"],
    [goEvent(""), "bot"],
    [goEvent(iphone, { method: "HEAD" }), "bot"],
    [goEvent("curl/8.5.0"), "bot"],
    [goEvent(iphone + " AniccaCheck"), "internal"],
    [goEvent("anicca-share-jar-readout/1", { ct: "app_jar" }), "internal"],
    [goEvent(iphone, { ct: "test_tracking_check" }), "test"],
  ]) {
    const response = await handler(ev);
    assert.equal(response.statusCode, 302);
    assert.match(response.headers.location, /ct=/);
    const c = captures.at(-1);
    assert.equal(c.properties.traffic_class, cls, ev.headers["user-agent"]);
    assert.equal(c.event, cls === "human" ? "app_store_click" : "app_store_click_nonhuman");
    assert.equal(c.properties.visitor_ip, "203.0.113.9");
    assert.equal(c.properties.$ip, "203.0.113.9");
  }
});

test("iOS sharing and AEO campaign codes pass through to the App Store redirect", async () => {
  for (const ct of ["app_friend", "app_jar", "app_seven", "uses_stop-doomscrolling", "uses_morning-anxiety", "alt_finch", "alt_one-sec", "models_manager-behavior-model"]) {
    const captures = [];
    const handler = makeMarketingGoHandler({
      products,
      providerToken: "93486075",
      persist: async () => {},
      capturePostHog: async (c) => { captures.push(c); },
      distinctId: () => "anon-aeo",
    });
    const response = await handler(event("anicca", "GET", { ct }));
    assert.equal(response.statusCode, 302);
    const destination = new URL(response.headers.location);
    assert.equal(destination.searchParams.get("ct"), ct);
    assert.equal(destination.searchParams.get("pt"), "93486075");
    assert.equal(captures.length, 1);
    assert.equal(captures[0].properties.ct, ct);
  }
});

test("only an exact registered Anicca campaign and page pair reaches the App Store with ppid", async () => {
  const ppid = "74b07e98-e5a1-4f0c-b389-9267a8a9dca1";
  const handler = makeMarketingGoHandler({
    products: {
      ...products,
      ai: { ...products.ai, customProductPages: { sns: ppid } },
      ho: { ...products.ho, slug: "honne" },
    },
    providerToken: "123456",
    persist: async () => {},
    capturePostHog: async () => {},
  });
  for (const method of ["GET", "HEAD"]) {
    for (const [slug, query, ct, pages] of [
      ["anicca", {}, "anicca_go_direct", []],
      ["anicca", { ppid }, "anicca_go_direct", []],
      ["anicca", { ct: "sns" }, "sns", []],
      ["anicca", { ct: "other", ppid }, "other", []],
      ["anicca", { ct: " sns ", ppid }, "sns", []],
      ["anicca", { ct: "sns", ppid: "74b07e98-e5a1-4f0c-b389-9267a8a9dca2" }, "sns", []],
      ["anicca", { ct: "sns", ppid: ppid + "&ct=other" }, "sns", []],
      ["honne", { ct: "sns", ppid }, "sns", []],
      ["anicca", { ct: "sns", ppid }, "sns", [ppid]],
      ["anicca", { ct: "sns", ppid, pt: "other", mt: "1" }, "sns", [ppid]],
    ]) {
      const response = await handler(event(slug, method, query));
      assert.equal(response.statusCode, 302);
      const url = new URL(response.headers.location);
      const app = slug === "anicca" ? products.ai : products.ho;
      assert.equal(url.origin + url.pathname, `https://apps.apple.com/app/id${app.appId}`);
      assert.deepEqual(url.searchParams.getAll("ct"), [ct]);
      assert.deepEqual(url.searchParams.getAll("pt"), [app.providerToken || "123456"]);
      assert.deepEqual(url.searchParams.getAll("mt"), ["8"]);
      assert.deepEqual(url.searchParams.getAll("ppid"), pages, `${method} ${slug} ${JSON.stringify(query)}`);
    }
  }
});

test("Anicca observes both counters in parallel with one deadline, even if neither resolves", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  t.mock.method(console, "error", () => {});
  const started = [];
  const wait = name => {
    started.push(name);
    t.mock.timers.tick(15); // Simulate synchronous setup before the asynchronous wait.
    return new Promise(() => {});
  };
  const handle = makeMarketingGoHandler({
    products, persist: async () => {},
    capturePostHog: () => wait("capture"), recordRedirect: () => wait("counter"),
  });
  const pending = handle(event("anicca"));
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(started.sort(), ["capture", "counter"]);
  t.mock.timers.tick(970);
  const result = await Promise.race([pending, new Promise(resolve => setImmediate(() => resolve(null)))]);
  assert.equal(result?.statusCode, 302, "deadline includes both 15ms setup steps");
  assert.ok(console.error.mock.calls.some(c => /timeout/.test(c.arguments.join(" "))));
});

test("missing or broken analytics never leak input or prevent Anicca redirects", async (t) => {
  t.mock.method(console, "error", () => {});
  t.mock.method(console, "log", () => {});
  const logs = () => [console.error, console.log].flatMap(m => m.mock.calls.flatMap(c => c.arguments)).join(" ");
  for (const capturePostHog of [undefined, () => { throw null; }, async () => { throw new Error("secret-test-message"); }]) {
    const handle = makeMarketingGoHandler({
      products: { ...products, ho: { ...products.ho, slug: "honne" } }, providerToken: "123456",
      persist: async () => {}, capturePostHog,
    });
    const req = event("anicca", "GET", { ct: "untrusted-text" });
    req.headers["user-agent"] = "Mozilla/5.0 (iPhone) synthetic-agent";
    req.headers["x-nf-client-connection-ip"] = "192.0.2.150";
    assert.equal((await handle(req)).statusCode, 302);
    assert.equal((await handle(event("honne"))).statusCode, 503);
    assert.doesNotMatch(logs(), /secret-test-message|untrusted-text|synthetic-agent|192\.0\.2\.150/);
  }
  assert.ok(console.error.mock.calls.length >= 3);
});

test("Android sit stays separate from store attribution even with a known Apple page and broken analytics", async () => {
  const captures = [], writes = [];
  const handle = makeMarketingGoHandler({
    products: { ...products, ai: { ...products.ai, customProductPages: { sns: "registered" } } },
    persist: async () => {}, capturePostHog: async entry => { captures.push(entry); throw null; },
    recordRedirect: async (...args) => writes.push(args),
  });
  for (const [method, extra, ua, expected] of [
    ["GET", {}, "Mozilla/5.0 (Linux; Android 15)", "aniccaai.com"],
    ["HEAD", {}, "Mozilla/5.0 (Linux; Android 15)", "apps.apple.com"],
    ["GET", { diagnostic: "1" }, "Mozilla/5.0 (Linux; Android 15)", "apps.apple.com"],
    ["GET", {}, "Mozilla/5.0 (Linux; Android 15) Googlebot", "apps.apple.com"],
  ]) {
    const req = event("anicca", method, { ct: "sns", ppid: "registered", ...extra });
    req.headers["user-agent"] = ua;
    const response = await handle(req);
    assert.equal(response.statusCode, 302);
    assert.equal(new URL(response.headers.location).hostname, expected);
  }
  assert.equal(captures[0].event, "go_android_to_sit");
  assert.ok(captures.slice(1).every(c => c.event === "app_store_click_nonhuman"));
  assert.equal(Object.hasOwn(captures[0].properties, "pt"), false);
  assert.equal(Object.hasOwn(captures[0].properties, "ppid"), false);
  assert.deepEqual(writes, []);
});

test("only the fixed Anicca link is independent of Supabase configuration", async t => {
  const env = ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"];
  const restore = env.map(name => process.env[name]);
  t.after(() => env.forEach((k,i) => restore[i] === undefined ? delete process.env[k] : process.env[k] = restore[i]));
  env.forEach(k => delete process.env[k]);
  t.mock.method(globalThis, "fetch", async () => ({ ok: false, status: 503 }));
  for (const path of ["/go/anicca", "/go/anicca/", "/.netlify/functions/marketing-go/anicca"]) {
    const req = event("anicca", "GET", { diagnostic: "1" });
    req.path = path;
    const res = await productionHandler.handler(req);
    assert.equal(res.statusCode, 302);
    assert.equal(new URL(res.headers.location).pathname, "/app/id6755129214");
  }
  assert.equal((await productionHandler.handler(event("ai_abcdefghijklmnopqrst"))).statusCode, 503);
});

test("a 300ms PostHog capture completes within the 1s Anicca budget without dropping the count", async () => {
  let delivered = false;
  const capturePostHog = makePostHogCapture({
    apiKey: "phc_test",
    fetchImpl: async (_url, opts) => await new Promise((resolve, reject) => {
      const t = setTimeout(() => { delivered = true; resolve({ ok: true, status: 200 }); }, 300);
      opts.signal?.addEventListener("abort", () => { clearTimeout(t); reject(opts.signal.reason); });
    }),
  });
  const handle = makeMarketingGoHandler({ products, persist: async () => {}, capturePostHog });
  const res = await handle(event("anicca", "GET", { ct: "slow-ok" }));
  assert.equal(res.statusCode, 302);
  assert.equal(delivered, true);
});

test("leading whitespace in Accept-Language still selects Japanese for Android sit", async () => {
  const handle = makeMarketingGoHandler({ products, persist: async () => {}, capturePostHog: async () => {} });
  const req = event("anicca", "GET", { ct: "tt_jp" });
  req.headers = {
    "user-agent": "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36",
    "accept-language": " ja-JP,ja;q=0.9",
  };
  const res = await handle(req);
  assert.equal(res.statusCode, 302);
  assert.equal(res.headers.location, "https://aniccaai.com/sit/?lang=ja&from=android");
});

const WEBVIEW = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148";

test("an iPhone in-app browser gets the same store destination for automatic and manual navigation", async () => {
  const captures = [];
  const handler = makeMarketingGoHandler({ products, persist: async () => {}, capturePostHog: async (x) => captures.push(x) });
  const go = (ua, lang, query = {}) => {
    const request = event("anicca", "GET", { ct: "x_jp", ...query });
    request.headers = { "user-agent": ua, "accept-language": lang };
    return handler(request);
  };
  const store = "https://apps.apple.com/app/id6755129214?ct=x_jp&pt=93486075&mt=8";
  for (const app of [" Twitter for iPhone/11.40", " Instagram 360.0", " musical_ly_38.1.0 BytedanceWebview/d8a21c6", " Safari Line/15.1.0", ""]) {
    const res = await go(WEBVIEW + app, "ja-JP");
    assert.equal(res.statusCode, 200, app);
    assert.match(res.headers["content-type"], /text\/html/);
    assert.ok(res.body.includes(`location.replace(${JSON.stringify(store)})`));
    assert.ok(res.body.includes(`href="${store.replace(/&/g, "&#38;")}"`));
    assert.match(res.body, /App Storeで「アニッチャ」と検索/);
    assert.match(res.body, /アニッチャと/);
    assert.doesNotMatch(res.body, /長老/);
  }
  const english = (await go(WEBVIEW, "en-US")).body;
  assert.match(english, /search “anicca” in the App Store/);
  assert.match(english, /with Anicca/);
  assert.doesNotMatch(english, /AI elder/i);
  assert.equal(captures.at(-1).event, "store_door_view");
  assert.equal(captures.at(-1).properties.in_app, true);

  const press = await go(WEBVIEW, "en-US", { via: "door" });
  assert.equal(press.statusCode, 200);
  assert.equal(captures.at(-1).event, "store_door_view");
});

test("the fallback page can paint before the only automatic App Store navigation", async () => {
  const handler = makeMarketingGoHandler({ products, persist: async () => {} });
  const request = event("anicca", "GET", { ct: "test_anicca", check: "route" });
  request.headers = { "user-agent": WEBVIEW };
  const { body } = await handler(request);
  const visits = [], frames = [];
  const window = new EventTarget();
  runInNewContext(body.match(/<script>([\s\S]*?)<\/script>/)[1], {
    window,
    requestAnimationFrame: fn => frames.push(fn),
    location: { replace: url => visits.push(url) },
  });
  assert.deepEqual(visits, [], "the browser is still parsing the document");
  window.dispatchEvent(new Event("load"));
  frames.shift()();
  assert.deepEqual(visits, [], "the first frame has not been painted yet");
  frames.shift()();
  assert.deepEqual(visits, ["https://apps.apple.com/app/id6755129214?ct=test_anicca&pt=93486075&mt=8"]);
  assert.equal(frames.length, 0);
});

test("a campaign name cannot inject markup into the in-app page", async () => {
  const handler = makeMarketingGoHandler({ products, persist: async () => {}, capturePostHog: async () => {} });
  const request = event("anicca", "GET", { ct: `"></a><script>alert(1)</script>'` });
  request.headers = { "user-agent": WEBVIEW };
  const { body } = await handler(request);
  assert.equal(body.match(/<script>/g).length, 2);
  assert.ok(!body.includes("alert(1)</script>"));
});

test("registered in-app views and presses stay separate from redirects and personal data", async () => {
  const store = require("./memory-store")();
  const { recordAniccaDoor } = require("../site-hit-store");
  const { statsHandler } = require("../../stats");
  const code = "ig_anicca.en_twin88";
  const hash = require("node:crypto").createHash("sha256").update(code).digest("hex");
  const captures = [], writes = [];
  const now = new Date();
  const handle = makeMarketingGoHandler({ products, persist: async () => {}, now: () => now,
    capturePostHog: async x => captures.push(x), recordRedirect: async () => writes.push("redirect"),
    recordDoor: (...args) => recordAniccaDoor(store, ...args) });
  const req = event("anicca", "GET", { ct: code });
  req.headers = { "user-agent": WEBVIEW, "x-real-ip": "203.0.113.27" };
  const page = await handle(req);
  assert.equal(page.statusCode, 200);
  let click, post;
  const script = [...page.body.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)[1];
  require("node:vm").runInNewContext(script, {
    document: { getElementById: () => ({ addEventListener: (_, fn) => { click = fn; } }) },
    fetch: async (url, options) => { post = { url, ...options }; },
  });
  click();
  assert.equal(post.url, "/go/anicca");
  assert.equal(post.headers["x-anicca-door-code"], hash);
  assert.equal(post.credentials, "omit");
  const press = { ...req, httpMethod: post.method, queryStringParameters: {}, headers: { ...req.headers, ...post.headers } };
  assert.equal((await handle(press)).statusCode, 204);
  await handle({ ...press, headers: { ...press.headers, "x-anicca-door-code": "f".repeat(64) } });
  await handle({ ...req, queryStringParameters: { ct: "private-input" } });
  await handle({ ...req, queryStringParameters: { ct: code, diagnostic: "1" } });
  const stats = JSON.parse((await statsHandler({ httpMethod: "GET" }, {
    getStore: () => store, connectLambda() {}, env: {},
  })).body);
  const day = { [now.toISOString().slice(0, 10)]: { [hash]: 1 } };
  assert.deepEqual(stats.anicca_store_door, { views: day, presses: day });
  assert.deepEqual(stats.anicca_redirect_clicks, {});
  assert.equal(writes.length, 0);
  for (const c of captures.filter(c => c.event.startsWith("store_door_"))) {
    assert.doesNotMatch(JSON.stringify(c), /private-input|203\.0\.113|AppleWebKit|twin88/);
    assert.ok(!JSON.stringify(c).includes(hash));
  }
});

test("the fallback button reports only the press, never another redirect or the raw visitor", async () => {
  const visits = [], captures = [];
  const handle = makeMarketingGoHandler({ products, persist: async () => {}, capturePostHog: async x => captures.push(x), recordRedirect: async ct => visits.push(ct) });
  const req = event("anicca", "GET", { ct: "private-input", via: "door" });
  req.headers = { "user-agent": WEBVIEW, "referer": "https://example.com/private-input", "x-real-ip": "203.0.113.27" };
  const { headers, body } = await handle(req);
  assert.equal(headers["referrer-policy"], "no-referrer");
  assert.match(body, /<noscript><meta http-equiv="refresh"/);
  assert.ok(body.indexOf("location.replace(") < body.indexOf('rel="stylesheet"'));
  assert.match(body, /method:"POST".*x-anicca-store-door.*press/);
  assert.match(body, /referrerPolicy:"no-referrer"/);
  assert.match(body, /redirect:"error"/);
  req.httpMethod = "POST";
  assert.equal((await handle(req)).statusCode, 405);
  req.headers["x-anicca-store-door"] = "press";
  assert.equal((await handle(req)).statusCode, 204);
  assert.deepEqual(visits, []);
  assert.deepEqual(captures.map(c => c.event), ["store_door_view", "store_door_press"]);
  for (const x of captures) {
    assert.doesNotMatch(JSON.stringify(x), /private-input|203\.0\.113|AppleWebKit|visitor_ip|raw_user_agent|referrer/);
    assert.equal(x.properties.$process_person_profile, false);
  }
  req.path = "/go/ho";
  assert.equal((await handle(req)).statusCode, 405);
});

test("a labelled route check exercises actual device routing without adding any measurements", async () => {
  const calls = [];
  const handle = makeMarketingGoHandler({ products, persist: async () => {}, capturePostHog: async x => calls.push(x), recordRedirect: async ct => calls.push(ct) });
  for (const [ua, code, target] of [[WEBVIEW, 200], [WEBVIEW+" Safari/604.1",302,"apps.apple.com"],["Android 15",302,"aniccaai.com"]]) {
    const req = event("anicca","GET",{ct:"test_in_app",check:"route"});
    req.headers = {"user-agent": ua};
    const res = await handle(req);
    assert.equal(res.statusCode, code);
    if (target) assert.equal(new URL(res.headers.location).hostname, target);
    else assert.doesNotMatch(res.body, /fetch\(/);
    if (target === "aniccaai.com") assert.equal(new URL(res.headers.location).searchParams.get("diagnostic"), "1");
  }
  assert.deepEqual(calls, []);
});

test("a computer gets a page with a QR for the phone, and can still ask for Apple's page", async () => {
  const captured = [], counted = [];
  const handler = makeMarketingGoHandler({
    products, providerToken: "123456", persist: async () => {},
    capturePostHog: async (value) => captured.push([value.event, value.properties.device, value.properties.ct]),
    recordRedirect: async (ct) => counted.push(ct),
  });
  const go = (query, language = "en-US,en", ua = COMPUTER_UA) => {
    const request = event("anicca", "GET", query);
    request.headers = { "user-agent": ua, "accept-language": language };
    return handler(request);
  };
  const page = await go({ ct: "x_bio" });
  assert.equal(page.statusCode, 200);
  assert.equal(page.headers["x-robots-tag"], "noindex");
  assert.match(page.body, /<html lang="en">[\s\S]*Open Anicca on your iPhone[\s\S]*QR code that opens Anicca/);
  assert.match(page.body, /href="\/go\/anicca\?ct&#61;x_bio|href="\/go\/anicca\?ct=x_bio&#38;store=1"/);
  assert.match((await go({ ct: "x_bio" }, "ja-JP,ja")).body, /<html lang="ja">[\s\S]*つづきは、iPhoneで/);
  assert.deepEqual(counted, [], "seeing the page is not an App Store click");
  const store = await go({ ct: "x_bio", store: "1" });
  assert.equal(store.statusCode, 302);
  assert.match(store.headers.location, /^https:\/\/apps\.apple\.com\/app\/id6755129214\?ct=x_bio/);
  assert.deepEqual(counted, ["x_bio"]);
  assert.deepEqual(captured.map(([name]) => name), ["go_computer_page", "go_computer_page", "app_store_click"]);
  // Our own checks and robots keep the plain redirect, so no monitor changes.
  assert.equal((await go({ ct: "test_probe" })).statusCode, 302);
  assert.equal((await go({ ct: "x_bio" }, "en", "Googlebot/2.1")).statusCode, 302);
  assert.equal((await go({ ct: "test_probe", check: "route" })).statusCode, 200);
  assert.equal((await go({ ct: 'a"><script>' })).body.includes('a"><script>'), false);
});
