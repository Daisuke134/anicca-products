// An iPhone app cannot be installed from a computer, so /go/anicca used to end there on Apple's web page.
// On 2026-12-29 50 of 64 store clicks came from computers. This page hands the visitor over to the phone.
// The QR is https://aniccaai.com/go/anicca?ct=pc_qr (npm qrcode, level M). Make it again if that address changes.
const TEXT = {
  ja: {
    title: "つづきは、iPhoneで",
    lead: "アニッチャは、iPhoneのアプリです。カメラをこの四角に向けると、App Storeが開きます。",
    qr: "アニッチャをApp Storeで開くQRコード",
    sit: "ここで1分、すわってみる",
    store: "App Storeのページを見る",
    hint: "App Storeで「アニッチャ」と検索しても見つかります。",
  },
  en: {
    title: "Open Anicca on your iPhone",
    lead: "Anicca is an iPhone app. Point your camera at the square and the App Store opens.",
    qr: "QR code that opens Anicca in the App Store",
    sit: "Sit for one minute, right here",
    store: "See the App Store page",
    hint: "Or search “anicca” in the App Store.",
  },
};

const attr = (value) => String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
// astryx-exception: the sprout is the elder mascot's own colour, the same drawing as on the store page and in the app
const ELDER = `<svg class="e" viewBox="0 0 420 530" aria-hidden="true"><g fill="var(--color-on-dark)" stroke="var(--color-border-emphasized)" stroke-width="6" paint-order="stroke"><ellipse cx="57" cy="345" rx="36" ry="58"/><ellipse cx="363" cy="345" rx="36" ry="58"/><circle cx="210" cy="235" r="155"/><ellipse cx="210" cy="385" rx="141" ry="104"/><ellipse cx="130" cy="482" rx="46" ry="34"/><ellipse cx="290" cy="482" rx="46" ry="34"/></g><g fill="var(--color-on-dark)"><circle cx="210" cy="235" r="153"/><ellipse cx="210" cy="385" rx="139" ry="102"/></g><path d="M210 78C190 76 140 61 138 20C170 4 206 28 210 78C214 28 250 4 282 20C280 61 230 76 210 78z" fill="#ff7a5c"/><g fill="none" stroke="var(--color-on-light)" stroke-width="9" stroke-linecap="round"><path d="M123 262q24 28 48 0M249 262q24 28 48 0M190 300q20 12 40 0"/></g></svg>`;

function computerDoorPage({ store, sit, lang }) {
  const t = TEXT[lang === "ja" ? "ja" : "en"];
  return `<!doctype html><html lang="${lang === "ja" ? "ja" : "en"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${t.title}</title>
<script>/* an iPad says it is a Macintosh, and it can install the app */ if (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1) location.replace(${JSON.stringify(store).replace(/</g, "\\u003c")});</script>
<link rel="stylesheet" href="/sit/anicca-web.tokens.css"><style>
*{box-sizing:border-box}body{margin:0;min-height:100svh;display:grid;place-items:center;background:var(--color-background-body);color:var(--color-text-primary);font-family:var(--font-family-body);font-size:var(--text-body-size);line-height:1.7;text-align:center;word-break:auto-phrase}
main{width:min(100%,29rem);padding:var(--spacing-6) var(--spacing-5)}.e{width:6rem;height:auto;display:block;margin:0 auto var(--spacing-2)}h1{font-family:var(--font-family-heading);font-size:var(--text-heading-1-size);line-height:1.4;margin:0 0 var(--spacing-2);text-wrap:balance}p{margin:0 0 var(--spacing-5)}
.q{width:13rem;margin:0 auto var(--spacing-5);padding:var(--spacing-2);background:var(--color-on-dark);border:1px solid var(--color-border);border-radius:var(--radius-element)}.q svg{display:block;width:100%;height:auto}
a{display:flex;align-items:center;justify-content:center;min-height:3.25rem;margin:0 0 var(--spacing-2);border-radius:var(--radius-element);color:var(--color-text-primary);text-underline-offset:.25em}a.b{background:var(--color-accent);color:var(--color-on-accent);font-weight:var(--font-weight-semibold);text-decoration:none}a:focus-visible{outline:3px solid var(--color-text-accent);outline-offset:2px}.h{color:var(--color-text-secondary);margin:0}
</style></head><body><main>${ELDER}<h1>${t.title}</h1><p>${t.lead}</p><div class="q"><svg role="img" aria-label="${t.qr}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 33 33" shape-rendering="crispEdges"><path fill="var(--color-on-dark)" d="M0 0h33v33H0z"/><path stroke="var(--color-on-light)" d="M2 2.5h7m2 0h1m1 0h3m3 0h3m2 0h7M2 3.5h1m5 0h1m1 0h1m1 0h1m1 0h1m1 0h3m1 0h3m1 0h1m5 0h1M2 4.5h1m1 0h3m1 0h1m2 0h2m4 0h2m2 0h1m2 0h1m1 0h3m1 0h1M2 5.5h1m1 0h3m1 0h1m4 0h2m1 0h2m3 0h1m2 0h1m1 0h3m1 0h1M2 6.5h1m1 0h3m1 0h1m1 0h1m1 0h1m1 0h1m2 0h1m1 0h3m2 0h1m1 0h3m1 0h1M2 7.5h1m5 0h1m4 0h3m1 0h1m2 0h3m1 0h1m5 0h1M2 8.5h7m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h7M12 9.5h1m2 0h3m1 0h2m1 0h1M2 10.5h1m1 0h1m1 0h1m1 0h1m5 0h2m3 0h1m1 0h2m3 0h1m2 0h1M4 11.5h4m1 0h1m2 0h2m1 0h2m1 0h2m3 0h2m2 0h1m2 0h1M3 12.5h1m1 0h1m1 0h3m1 0h1m2 0h3m3 0h1m3 0h2m2 0h3M4 13.5h2m3 0h3m1 0h3m1 0h6m1 0h2m3 0h1M3 14.5h1m1 0h4m1 0h1m1 0h3m1 0h2m1 0h1m1 0h4m2 0h1m1 0h2M4 15.5h4m1 0h3m1 0h1m8 0h3m2 0h1m2 0h1M3 16.5h1m1 0h1m2 0h1m1 0h2m2 0h2m2 0h2m4 0h4m1 0h2M2 17.5h3m4 0h1m1 0h2m1 0h1m2 0h3m2 0h1m2 0h3m1 0h1M3 18.5h1m1 0h2m1 0h5m1 0h1m4 0h1m1 0h4m2 0h1m1 0h2M3 19.5h1m2 0h2m1 0h2m1 0h4m2 0h1m3 0h3m2 0h2m1 0h1M2 20.5h1m1 0h3m1 0h3m5 0h1m3 0h1m3 0h1m4 0h2M3 21.5h1m3 0h1m1 0h1m1 0h1m2 0h3m2 0h2m5 0h2m1 0h1M2 22.5h1m2 0h5m2 0h3m1 0h1m1 0h2m2 0h5M10 23.5h2m2 0h1m1 0h1m1 0h2m1 0h2m3 0h1m1 0h3M2 24.5h7m3 0h1m2 0h1m3 0h4m1 0h1m1 0h2m1 0h2M2 25.5h1m5 0h1m3 0h3m3 0h3m1 0h1m3 0h2m2 0h1M2 26.5h1m1 0h3m1 0h1m1 0h1m1 0h2m3 0h1m1 0h1m2 0h5m2 0h2M2 27.5h1m1 0h3m1 0h1m3 0h4m3 0h1m1 0h2m2 0h2m1 0h3M2 28.5h1m1 0h3m1 0h1m1 0h2m1 0h2m1 0h1m2 0h3m3 0h3m2 0h1M2 29.5h1m5 0h1m2 0h2m1 0h4m1 0h6m4 0h1M2 30.5h7m1 0h1m2 0h1m1 0h1m2 0h2m2 0h3m1 0h1m2 0h2"/></svg></div><a class="b" href="${attr(sit)}">${t.sit}</a><a href="${attr(store)}">${t.store}</a><p class="h">${t.hint}</p></main></body></html>`;
}

module.exports = { computerDoorPage };
