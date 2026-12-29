const { makeMarketingGoHandler, makePostHogCapture, makeSupabasePersist } = require("./_lib/marketing-go");
const { connectLambda, getStore } = require("@netlify/blobs");
const { openCounterStore, recordAniccaRedirect, recordAniccaDoor } = require("./_lib/site-hit-store");

const PRODUCTS = {
  ai: {
    productId: "aniccaios",
    kind: "app",
    appId: "6755129214",
    slug: "anicca",
    providerToken: "93486075",
    mediaType: "8",
    customProductPages: { sns: "c268c141-4d9c-4da7-a195-09cffe53028c" },
  },
  ho: { productId: "honne", kind: "app", appId: "6759667221" },
  ej: { productId: "ebook-ja", kind: "web", path: "/achan" },
  ee: { productId: "ebook-en", kind: "web", path: "/monk" },
  hl: { productId: "hook-lab", kind: "capafy", agentId: "8123079349", ct: "hooklab_ig" },
};

exports.handler = async (event) => {
  const providerToken = process.env.ASC_VENDOR_NUMBER;
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const receiptConfigured = Boolean(supabaseUrl && serviceKey);
  // Only the fixed Anicca link has no dependency on a receipt or affiliate backend.
  if (!receiptConfigured && !["/go/anicca", "/go/anicca/", "/.netlify/functions/marketing-go/anicca", "/.netlify/functions/marketing-go/anicca/"].includes(event.path)) // AFFILIATE_CTA_V2
    return { statusCode: 503, headers: { "cache-control": "no-store" }, body: "Attribution unavailable" };
  return makeMarketingGoHandler({
    products: PRODUCTS,
    providerToken: providerToken || "",
    persist: receiptConfigured ? makeSupabasePersist({ url: supabaseUrl, serviceKey })
      : async () => { throw new Error("Receipt storage unavailable"); },
    capturePostHog: makePostHogCapture(),
    recordDoor: async (stage, key, receivedAt) => {
      if (event.blobs) connectLambda(event);
      await recordAniccaDoor(openCounterStore(getStore), stage, key, receivedAt);
    },
    recordRedirect: async (ct, receivedAt) => {
      if (event.blobs) connectLambda(event);
      await recordAniccaRedirect(openCounterStore(getStore), ct, receivedAt);
    },
  })(event);
};
