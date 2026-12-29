// Post-build instrumentation for the static export.
//
// Why this exists: app/layout.tsx renders the GA4 tag only into Next.js pages. The deploy then
// overlays canonical static pages on top of the export (Manager marketing overlay: /, /en, /ja,
// /lm, /dais, ...) and the repo also ships hand-written static pages under public/. Those pages
// never pass through the root layout, so they were served without GA4 (measured 2026-11-07:
// aniccaai.com/ had no tag while /blog did). This step runs on the final export tree right
// before `netlify deploy`, so eligible HTML pages carry the tag exactly once, whoever
// produced the page. The Measurement ID is public by design (it ships in the served HTML and
// is already inlined in .github/workflows/netlify-deploy.yml for the Next build).
//
// The same overlay/static pages are also the reason the homepage App Store CTA dropped an
// incoming ?ct= (2026-11-15): React components rewrite the CTA on Next pages, but these pages
// have no runtime to do it. So this final pre-deploy step, which is the one place every exported
// page already passes through, applies both pieces of page-level instrumentation: GA4 coverage
// (below) and the App Store campaign pass-through (scripts/inject-appstore-ct.mjs).
import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import elderSources from "../netlify/functions/_lib/elder-sources.js";
import { HOMEPAGE_CAMPAIGNS, injectTreeVerified } from "./inject-appstore-ct.mjs";

export const GA_MEASUREMENT_ID = "G-EYBC69XQ24";
export const GA_SNIPPET =
  `<script async src="https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}"></script>` +
  `<script>window.dataLayer = window.dataLayer || [];function gtag(){dataLayer.push(arguments);}` +
  `gtag('js', new Date());gtag('config', '${GA_MEASUREMENT_ID}');</script>`;

// Files that must never be modified (ownership-verification tokens etc.).
const SKIP_FILE = /^(google[0-9a-f]+\.html|.*verification.*\.html)$/i;

export function injectGaIntoHtml(html) {
  // Only carry a fixed README marker to local quote links. Never copy the query.
  if (html.includes('href="/inquiry?offer=') && !html.includes('id="inquiry-origin"')) {
    const marker = `<script id="inquiry-origin">(()=>{
      function markLinks(){
        const query=new URLSearchParams(location.search);
        const single=key=>query.getAll(key).length===1?query.get(key):null;
        const github=single("utm_source")==="github"&&single("utm_medium")==="referral"&&single("utm_campaign")==="paid_services";
        const content=github&&single("utm_content");
        const hash=content==="readme_en"?"#gh_main":content==="managerbench"?"#gh_bench":"";
        for(const a of document.querySelectorAll('a[href^="/inquiry?offer="]')){
          const href=a.getAttribute("href");
          const match=href.match(/^(\\/inquiry\\?offer=(diagnostic|intervention|pilot|comparison))(?:#gh_(?:main|bench))?$/);
          if(!match)continue;
          const path=match[2]==="comparison"?"/managerbench":"/enterprise";
          const next=match[1]+(location.pathname===path||location.pathname===path+"/"?hash:"");
          if(next!==href)a.setAttribute("href",next);
        }
      }
      addEventListener("popstate",markLinks);
      addEventListener("pageshow",markLinks);
      addEventListener("click",markLinks,true);
    })()</script>`;
    html = html.replace(/<\/body>/i, marker + "</body>");
  }
  const game = 'https://anicca-let-go.successfulaloes64.chatgpt.site/';
  if (html.includes('href="' + game + '"') && !html.includes('id="river-click"')) {
    const listener = `<script id="river-click">document.addEventListener("click",function(e){
      if(e.target.closest("a")?.href!=="${game}") return;
      const event="game_link_click";
      if(typeof fetch==="function") fetch("/.netlify/functions/hit",{
        method:"POST",credentials:"omit",referrerPolicy:"no-referrer",keepalive:true,
        body:JSON.stringify({t:"event",event})
      }).catch(()=>{});
      if(typeof gtag==="function") gtag("event",event);
    });</script>`;
    html = html.replace(/<\/body>/i, listener + '</body>');
  }
  if (html.includes(GA_MEASUREMENT_ID)) return html;
  // Checkout returns contain a download credential. Never load GA on that visit.
  if (html.includes('id="sale"') && html.includes('let_go_offline')) {
    const tag = `<script id="let-go-analytics">(()=>{
      const query=new URLSearchParams(location.search);
      if(query.has("session_id")||query.has("success"))return;
      window.dataLayer=window.dataLayer||[];
      window.gtag=function(){window.dataLayer.push(arguments)};
      window.gtag("js",new Date());
      window.gtag("config","${GA_MEASUREMENT_ID}");
      const script=document.createElement("script");
      script.async=true;
      script.src="https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}";
      document.head.appendChild(script);
    })()</script>`;
    return html.replace(/<\/head>/i, tag + "</head>");
  }
  if (/<\/head>/i.test(html)) return html.replace(/<\/head>/i, `${GA_SNIPPET}</head>`);
  if (/<\/body>/i.test(html)) return html.replace(/<\/body>/i, `${GA_SNIPPET}</body>`);
  return html;
}

function* walkHtml(dir) {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) yield* walkHtml(full);
    else if (name.endsWith(".html") && !SKIP_FILE.test(name)) yield full;
  }
}

// Use the same static routes as App Store attribution, after the marketing overlay.
function addSitLink(html, file) {
  const home = HOMEPAGE_CAMPAIGNS.has(file);
  if (!home && !(file.endsWith("/index.html") && elderSources.has("/" + file.replace(/index\.html$/, "")))) return html;
  if (html.includes('href="/sit/')) return html;
  const lang = file === "ja.html" || file.startsWith("ja/") ? "ja" : "en";
  const label = lang === "ja" ? "1分だけ、アニッチャと座る" : "Sit with Anicca for one minute";
  const href = `/sit/?lang=${lang}&amp;from=${home ? "home" : "elder"}`;
  const style = "display:flex;align-items:center;justify-content:center;min-height:var(--spacing-12);"
    + "margin-bottom:var(--spacing-3);color:var(--color-text-accent);font-size:var(--text-body-size);"
    + "text-decoration:underline;text-underline-offset:0.2em";
  return html.replace(/<\/h1>\s*<p(?: class="lead")?>[\s\S]*?<\/p>/i,
    `$&\n<a href="${href}" style="${style}">${label}</a>`);
}

export function injectGaIntoTree(root) {
  let scanned = 0;
  let injected = 0;
  for (const file of walkHtml(root)) {
    scanned += 1;
    const before = readFileSync(file, "utf-8");
    const relative = path.relative(root, file).split(path.sep).join("/");
    // Keep third-party scripts off shared bell links and the live meditation room.
    if (relative === "bell/index.html" || relative === "sit/live/index.html") continue;
    const after = injectGaIntoHtml(addSitLink(before, relative));
    if (after !== before) {
      writeFileSync(file, after);
      injected += 1;
    }
  }
  return { scanned, injected };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = process.argv[2] || "out";
  const { scanned, injected } = injectGaIntoTree(root);
  console.log(`inject-ga4: scanned ${scanned} html files under ${root}, injected GA4 into ${injected}.`);
  const attribution = injectTreeVerified(root);
  console.log(
    `inject-appstore-ct: attributed the App Store CTA on ${attribution.injected} of ` +
      `${attribution.scanned} html files under ${root}.`,
  );
}
