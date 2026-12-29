const { randomUUID } = require("node:crypto");
const { isAffiliatePlacement } = require("./affiliate-placement");
const POSTHOG_CAPTURE_ENDPOINT = "https://us.i.posthog.com/i/v0/e/";
const POSTHOG_PROJECT_API_KEY = process.env.POSTHOG_PROJECT_API_KEY || "phc_Mw4K3aByYDRuAlfe55u5OYJrTwTcwhPextZjOw8z2nw";

const TOKEN = /^(?:(ai|ho|ej|ee|hl)_[a-z2-7]{20}|af_(elevenlabs-discovered-[a-z0-9][a-z0-9-]*-en(?:-experiment-[a-f0-9]{12})?-1))$/; // AFFILIATE_CTA_V1


// Click classification (2026-11-01): count only human clicks as app_store_click.
const BOT_UA = /bot\b|bot\/|crawler|spider|crawl|slurp|facebookexternalhit|facebookcatalog|meta-externalagent|twitterbot|slackbot|slack-imgproxy|discordbot|telegrambot|whatsapp|linkedinbot|bluesky|cardyb|mastodon|pleroma|misskey|akkoma|googlebot|google-inspectiontool|googleother|bingbot|bingpreview|yandex|baiduspider|duckduckbot|applebot|petalbot|embedly|iframely|skypeuripreview|redditbot|pinterest|vkshare|w3c_validator|preview|headless|phantomjs|python|curl\/|wget|go-http-client|okhttp|axios|node-fetch|undici|libwww|java\/|httpclient|postman|insomnia|scrapy|aiohttp|httpx|ahrefs|semrush|mj12bot|dotbot|gptbot|claudebot|perplexity|bytespider|amazonbot|chatgpt|oai-searchbot|uptime|pingdom|statuscake|monitor/i;
const INTERNAL_UA = /aniccacheck/i;
const INTERNAL_IPS = new Set(String(process.env.GO_INTERNAL_IPS || "220.26.108.31,104.28.211.106").split(",").map((v) => v.trim()).filter(Boolean));

function header(event, name) {
  const headers = event.headers || {};
  const key = Object.keys(headers).find((k) => k.toLowerCase() === name);
  return key ? String(headers[key] ?? "") : "";
}

function visitorIp(event) {
  const direct = header(event, "x-nf-client-connection-ip") || header(event, "cf-connecting-ip") || header(event, "x-real-ip");
  if (direct.trim()) return direct.trim();
  return header(event, "x-forwarded-for").split(",")[0].trim();
}

function classifyClick(event, ct, slug) {
  const ua = header(event, "user-agent");
  const ip = visitorIp(event);
  const q = event.queryStringParameters || {};
  if (/^test_/i.test(ct) || q.check === "1" || (slug === "anicca" && q.diagnostic === "1"))
    return { trafficClass: "test", reason: "test_ct_or_flag", ua, ip };
  const legacyShareCheck = slug === "anicca" && ua === "anicca-share-jar-readout/1";
  if (legacyShareCheck || INTERNAL_UA.test(ua) || header(event, "x-anicca-check"))
    return { trafficClass: "internal", reason: "internal_marker", ua, ip };
  if (ip && INTERNAL_IPS.has(ip)) return { trafficClass: "internal", reason: "internal_ip", ua, ip };
  if (event.httpMethod === "HEAD") return { trafficClass: "bot", reason: "head_request", ua, ip };
  if (!ua.trim()) return { trafficClass: "bot", reason: "empty_ua", ua, ip };
  if (BOT_UA.test(ua)) return { trafficClass: "bot", reason: "bot_ua", ua, ip };
  if (header(event, "purpose") === "prefetch" || /prefetch|preview/i.test(header(event, "sec-purpose") || header(event, "x-purpose")))
    return { trafficClass: "bot", reason: "prefetch", ua, ip };
  return { trafficClass: "human", reason: "", ua, ip };
}

function deviceOf(ua) {
  if (/iphone|ipad|ipod/i.test(ua)) return "ios";
  if (/android/i.test(ua)) return "android";
  return /macintosh|windows|x11|cros/i.test(ua) ? "computer" : "other";
}

const { registeredRedirectCode } = require("./site-hit-store");
const { isInAppIphone, storeDoorPage } = require("./store-door-page");
const { computerDoorPage } = require("./computer-door-page");
const ANICCA_WAIT_MS = 1000;

// Both sinks are optional for the public Anicca link. Give them one shared budget.
async function countBeforeRedirect(sinks, device, target) {
  const pending = new Set(Object.keys(sinks));
  let timer;
  const warn = (name, reason) => console.error(`go-click ${name} ${reason} device=${device} target=${target}`);
  try {
    await Promise.race([
      new Promise(resolve => { timer = setTimeout(resolve, ANICCA_WAIT_MS); }),
      Promise.all(Object.entries(sinks).map(async ([name, run]) => {
        try {
          await run();
        } catch {
          if (pending.has(name)) warn(name, "failed");
        } finally {
          pending.delete(name);
        }
      })),
    ]);
    for (const name of pending) warn(name, "timeout");
  } finally {
    pending.clear();
    clearTimeout(timer);
  }
}

function destination(product, token, providerToken) {
  if (product.kind === "affiliate") return `https://try.elevenlabs.io/${product.placementId}`;
  if (product.kind === "capafy")
    return `https://capafy.ai/agent/${product.agentId}?ct=${encodeURIComponent(product.ct)}`;
  if (product.kind === "app") {
    const query = new URLSearchParams({ pt: providerToken, ct: token, mt: "8" });
    return `https://apps.apple.com/app/id${product.appId}?${query}`;
  }
  const query = new URLSearchParams({
    utm_source: "social",
    utm_medium: "owned_redirect",
    utm_campaign: token,
  });
  return `https://aniccaai.com${product.path}?${query}`;
}

function makeSupabasePersist({ url, serviceKey, fetchImpl = fetch }) {
  if (!url || !serviceKey) throw new Error("Supabase receipt storage is not configured");
  const endpoint = `${url.replace(/\/$/, "")}/rest/v1/marketing_click_receipts`;
  return async (_key, receipt) => {
    const response = await fetchImpl(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        Prefer: "return=minimal",
      },
      body: JSON.stringify(receipt),
    });
    if (!response.ok) throw new Error(`click receipt storage failed: HTTP ${response.status}`);
  };
}

function makePostHogCapture({ apiKey = POSTHOG_PROJECT_API_KEY, fetchImpl = fetch } = {}) {
  return async ({ distinctId, event, properties }) => {
    if (!apiKey) throw new Error("PostHog project token is not configured");
    const response = await fetchImpl(POSTHOG_CAPTURE_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ api_key: apiKey, distinct_id: distinctId, event, properties }),
      signal: AbortSignal.timeout(properties.app === "anicca" ? ANICCA_WAIT_MS : 2000),
    });
    if (!response.ok) throw new Error(`PostHog capture failed: HTTP ${response.status}`);
  };
}

function makeMarketingGoHandler({
  products,
  providerToken,
  persist,
  capturePostHog,
  recordRedirect,
  recordDoor,
  distinctId = randomUUID,
  now = () => new Date().toISOString(),
  receiptId = randomUUID,
}) {
  if (!products || typeof persist !== "function") // AFFILIATE_CTA_V2
    throw new Error("marketing-go dependencies are required");
  return async (event) => {
    const token = decodeURIComponent(String(event.path || "").split("/").filter(Boolean).at(-1) || "");
    const appProduct = Object.values(products).find(
      (product) => product.kind === "app" && product.slug === token,
    );
    const press = appProduct?.slug === "anicca" && event.httpMethod === "POST"
      && header(event, "x-anicca-store-door") === "press";
    if (!press && event.httpMethod !== "GET" && !(appProduct && event.httpMethod === "HEAD"))
      return { statusCode: 405, headers: { allow: "GET" }, body: "Method Not Allowed" };
    if (appProduct) {
      const receivedAt = new Date(now());
      // Links shared without ?ct= (bios, copied URLs, old posts) must still reach the
      // App Store instead of dying on HTTP 400. Attribute them to a default campaign.
      const requestedCt = String(event.queryStringParameters?.ct ?? "").trim();
      const ct = requestedCt || appProduct.slug + "_go_direct";
      const page = appProduct.customProductPages?.[ct];
      const ppid = appProduct.slug === "anicca" && event.queryStringParameters?.ct === ct
        && typeof page === "string" && page === event.queryStringParameters.ppid ? page : null;
      const configuredProviderToken = appProduct.providerToken || providerToken;
      const anicca = appProduct.slug === "anicca";
      if (!configuredProviderToken || (!anicca && typeof capturePostHog !== "function"))
        return { statusCode: 503, headers: { "cache-control": "no-store" }, body: "Attribution unavailable" };
      const click = classifyClick(event, ct, appProduct.slug);
      const human = click.trafficClass === "human";
      const device = deviceOf(click.ua);
      const routeCheck = anicca && /^test_/i.test(ct) && event.queryStringParameters?.check === "route";
      const routeByDevice = anicca && (human || routeCheck) && event.httpMethod === "GET";
      const toSit = routeByDevice && device === "android";
      // ?store=1 is the link on that page for people who still want Apple's own page.
      const toComputerPage = routeByDevice && device === "computer" && event.queryStringParameters?.store !== "1";
      const inApp = routeByDevice && isInAppIphone(click.ua);
      const lang = /^ja(?:[-,;]|$)/i.test(header(event, "accept-language").trim()) ? "ja" : "en";
      const location = new URL(`https://apps.apple.com/app/id${appProduct.appId}`);
      location.searchParams.set("ct", ct);
      location.searchParams.set("pt", configuredProviderToken);
      location.searchParams.set("mt", appProduct.mediaType || "8");
      if (ppid) location.searchParams.set("ppid", ppid);

      // A page response and an explicit press are neither an Apple redirect nor a download.
      if (inApp || press) {
        let doorCode = null;
        if (human && isInAppIphone(click.ua)) {
          const sinks = { capture: () => capturePostHog({
            distinctId: distinctId(),
            event: press ? "store_door_press" : "store_door_view",
            properties: { app: "anicca", source: "web_redirect", device, in_app: true, $process_person_profile: false },
          }) };
          if (event.path === "/go/anicca" || event.path === "/go/anicca/") {
            doorCode = press ? registeredRedirectCode(null, header(event, "x-anicca-door-code"))
              : registeredRedirectCode(requestedCt);
            if (doorCode && recordDoor) {
              sinks.counter = () => recordDoor(press ? "presses" : "views", doorCode, receivedAt);
            }
          }
          await countBeforeRedirect(sinks, device, "door");
        }
        if (press) return { statusCode: 204, headers: { "cache-control": "no-store" }, body: "" };
        return {
          statusCode: 200,
          headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "referrer-policy": "no-referrer" },
          body: storeDoorPage({ store: location.toString(), count: !routeCheck, lang, doorCode }),
        };
      }
      const capture = () => capturePostHog({
        distinctId: distinctId(),
        event: toSit ? "go_android_to_sit" : toComputerPage ? "go_computer_page" : human ? "app_store_click" : "app_store_click_nonhuman",
        properties: {
          app: appProduct.slug,
          ct,
          ...(!toSit && { pt: configuredProviderToken }),
          ...(!toSit && ppid && { ppid }),
          source: "web_redirect",
          ...(anicca && { device }),
          human,
          traffic_class: click.trafficClass,
          bot_reason: click.reason,
          visitor_ip: click.ip,
          user_agent: click.ua.slice(0, 400),
          http_method: event.httpMethod,
          referrer: header(event, "referer").slice(0, 300),
          ...(click.ip && { $ip: click.ip }),
          ...(click.ua && { $raw_user_agent: click.ua.slice(0, 400) }),
          "$process_person_profile": false,
        },
      });
      if (anicca) {
        const sinks = { capture };
        if (recordRedirect && !toSit && !toComputerPage && human && event.httpMethod === "GET"
            && (event.path === "/go/anicca" || event.path === "/go/anicca/")) {
          sinks.counter = () => recordRedirect(ct, receivedAt);
        }
        if (!routeCheck) await countBeforeRedirect(sinks, device, toSit ? "sit" : toComputerPage ? "computer" : "store");
        if (toSit) {
          const location = `https://aniccaai.com/sit/?lang=${lang}&from=android${routeCheck ? "&diagnostic=1" : ""}`;
          return { statusCode: 302, headers: { location, "cache-control": "no-store" }, body: "" };
        }
        if (toComputerPage) {
          const store = new URLSearchParams({ ct, ...(ppid && { ppid }), store: "1", ...(routeCheck && { check: "route" }) });
          return {
            statusCode: 200,
            headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "referrer-policy": "no-referrer", "x-robots-tag": "noindex" },
            body: computerDoorPage({ store: `/go/anicca?${store}`, sit: `/sit/?lang=${lang}${routeCheck ? "&diagnostic=1" : ""}`, lang }),
          };
        }
      } else {
        try {
          await capture();
        } catch {
          return { statusCode: 503, headers: { "cache-control": "no-store" }, body: "Attribution unavailable" };
        }
      }
      return { statusCode: 302, headers: { location: location.toString(), "cache-control": "no-store" }, body: "" };
    }
    const match = TOKEN.exec(token);
    const product = match && (!match[2] || isAffiliatePlacement(match[2])) && (match[2]
      ? { productId: match[2], kind: "affiliate", placementId: match[2] }
      : products[match[1]]);
    if (!product)
      return { statusCode: 404, headers: { "cache-control": "no-store" }, body: "Not Found" };
    if (product.kind === "app" && !providerToken)
      return { statusCode: 503, headers: { "cache-control": "no-store" }, body: "Attribution unavailable" };
    if (event.queryStringParameters?.diagnostic === "1")
      return { statusCode: 204, headers: { "cache-control": "no-store" }, body: "" };
    const id = receiptId();
    const receipt = {
      schema_version: 1,
      receipt_id: id,
      campaign_token: token,
      product_id: product.productId,
      clicked_at: now(),
    };
    let stored = true;
    try {
      await persist(`clicks/${id}`, receipt);
    } catch (error) {
      // Affiliate attribution is owned by PartnerStack; a lost receipt must not block the click.
      if (product.kind !== "affiliate") return {
        statusCode: 503,
        headers: { "cache-control": "no-store", "retry-after": "60" },
        body: "Click receipt unavailable",
      };
      stored = false;
      console.error(`marketing-go affiliate receipt failed token=${token}: ${error.message}`);
    }
    return {
      statusCode: 302,
      headers: {
        location: destination(product, token, providerToken),
        "cache-control": "no-store",
        ...(stored && { "x-click-receipt": id }),
      },
      body: "",
    };
  };
}

module.exports = { TOKEN, classifyClick, visitorIp, destination, makeMarketingGoHandler, makePostHogCapture, makeSupabasePersist };
