// iPhone links opened inside X, Instagram, TikTok, LINE and similar apps run in an in-app
// browser that can swallow a redirect to the App Store and leave a blank screen. This page
// lets WebKit paint the button and search hint before trying the same jump.
const TEXT = {
  ja: {
    title: "アニッチャをApp Storeで開く",
    lead: "アニッチャと1日1分の瞑想を。無料で始められます。",
    button: "App Storeで開く",
    hint: "開かない時は、App Storeで「アニッチャ」と検索してください。",
  },
  en: {
    title: "Open Anicca in the App Store",
    lead: "Meditate with Anicca for one minute a day. Free to start.",
    button: "Open the App Store",
    hint: "If nothing opens, search “anicca” in the App Store.",
  },
};

const IN_APP = /twitter for iphone|instagram|barcelona|fban|fbav|musical_ly|bytedancewebview|tiktok|trill_|linkedinapp|\bline\//i;

// Every browser on an iPhone says "Safari/"; an in-app web view normally does not.
function isInAppIphone(ua) {
  return /iphone|ipod/i.test(ua) && (IN_APP.test(ua) || (/applewebkit/i.test(ua) && !/safari\//i.test(ua)));
}

const attr = (value) => String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const js = (value) => JSON.stringify(value).replace(/</g, "\\u003c");

function storeDoorPage({ store, count, lang, doorCode }) {
  const pressHeaders = { "x-anicca-store-door": "press" };
  if (doorCode) pressHeaders["x-anicca-door-code"] = doorCode;
  const t = TEXT[lang === "ja" ? "ja" : "en"];
  return `<!doctype html><html lang="${lang === "ja" ? "ja" : "en"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex"><title>${t.title}</title>
<script>
window.addEventListener("load", () => {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    try { location.replace(${js(store)}) } catch (e) {}
  }));
}, { once: true });
</script>
<noscript><meta http-equiv="refresh" content="0;url=${attr(store)}"></noscript>
<link rel="stylesheet" href="/sit/anicca-web.tokens.css"><style>
*{box-sizing:border-box}body{margin:0;min-height:100svh;display:grid;place-items:center;background:var(--color-background-body);color:var(--color-text-primary);font-family:var(--font-family-body);font-size:var(--text-body-size);line-height:1.7;text-align:center;word-break:auto-phrase;-webkit-text-size-adjust:100%}
main{width:min(100%,27rem);padding:var(--spacing-6) var(--spacing-5)}h1{font-family:var(--font-family-heading);font-size:var(--text-heading-1-size);line-height:1.4;margin:0 0 var(--spacing-2);text-wrap:balance}p{margin:0 0 var(--spacing-5)}
a{display:flex;align-items:center;justify-content:center;min-height:3.25rem;margin:0 0 var(--spacing-5);border-radius:var(--radius-element);background:var(--color-accent);color:var(--color-on-accent);font-weight:var(--font-weight-semibold);text-decoration:none}a:focus-visible{outline:3px solid var(--color-text-accent);outline-offset:2px}.h{color:var(--color-text-secondary)}
</style></head><body><main><h1>${t.title}</h1><p>${t.lead}</p><a id="open" href="${attr(store)}">${t.button}</a><p class="h">${t.hint}</p></main>${count ? `<script>
document.getElementById("open").addEventListener("click",function(){try{
  fetch("/go/anicca",{method:"POST",headers:${js(pressHeaders)},keepalive:true,redirect:"error",referrerPolicy:"no-referrer",credentials:"omit"}).catch(function(){})
}catch(e){}});
</script>` : ""}</body></html>`;
}

module.exports = { isInAppIphone, storeDoorPage };
