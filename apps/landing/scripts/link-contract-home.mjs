// Homepage link to the own-site contract-work intake (2026-12-24).
//
// The homepage documents (out/index.html, out/en.html, out/ja.html) are replaced at
// deploy time by the pinned canonical marketing overlay from Daisuke134/life-manager,
// so a source edit in this repository never reaches the live homepage. This step runs
// after that overlay (it is called from inject-geo-home.mjs, which already post-processes
// the same three files) and points the "Enterprise & client work" / 「法人・受託」 card and
// the footer Enterprise / 法人 link at /contract. It is idempotent: once the links point
// at /contract, re-running changes nothing. The diagnostic and ManagerBench quotes stay
// reachable from /contract and /enterprise.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

export const HOMEPAGE_FILES = ["en.html", "index.html", "ja.html"];

const REPLACEMENTS = [
  // EN card under "Enterprise & client work".
  [
    '<p>Paid simulation diagnostics for product teams, and a separate four-week ManagerBench pilot for financial-crime teams. Request a quote by email or with the online form.</p><a href="/enterprise">See enterprise services and request a quote</a>',
    '<p>Contract work: AI development, business automation, data work, apps and simulation. Entry package ¥30,000 for one workflow, with a working prototype first. Paid simulation diagnostics and the ManagerBench pilot are linked from the same page.</p><a href="/contract">See contract packages and request work</a>',
  ],
  // JA card under 「法人・受託」.
  [
    '<p>プロダクトチーム向けの有償シミュレーション診断と、金融犯罪チーム向けの4週間のManagerBenchパイロット。メールまたはオンラインフォームで見積もりを依頼できます。</p><a href="/enterprise">法人向けサービスと見積もり依頼</a>',
    '<p>AI開発・業務自動化・データ処理・アプリ・シミュレーションを受託します。入口パッケージは1業務30,000円、動く試作を先に確認できます。有償シミュレーション診断とManagerBenchパイロットも同じページから依頼できます。</p><a href="/contract">受託パッケージと依頼フォームを見る</a>',
  ],
  ['<a href="/enterprise">Enterprise</a>', '<a href="/contract">Enterprise</a>'],
  ['<a href="/enterprise">法人</a>', '<a href="/contract">法人・受託</a>'],
];

// 2026-12-24 23:42 JST: the contract card sits near the bottom of the homepage, so buyers had to
// scroll past the whole page. Put the paid entry offer (one workflow, ¥30,000, working prototype
// first) in the top navigation as well. Idempotent: skipped once the nav already links /contract.
const NAV_LINKS = [
  ['<a href="/blog">Articles</a>', '<a href="/contract" data-nav-contract>Contract work · ¥30,000</a><a href="/blog">Articles</a>'],
  ['<a href="/blog">記事</a>', '<a href="/contract" data-nav-contract>受託開発 · 30,000円</a><a href="/blog">記事</a>'],
];

export function linkContractFromHomepage(html) {
  // The app layout in check-home-release.mjs shares the old Articles link, not its enterprise offer.
  if (["app", "buddhism", "reviews", "faq"].every(id => html.includes(`id="${id}"`))) return html;
  let out = html;
  for (const [from, to] of REPLACEMENTS) out = out.split(from).join(to);
  if (!out.includes('data-nav-contract')) {
    for (const [from, to] of NAV_LINKS) {
      const navStart = out.indexOf('<nav>');
      const navEnd = out.indexOf('</nav>', navStart);
      if (navStart < 0 || navEnd < 0) continue;
      const nav = out.slice(navStart, navEnd);
      if (!nav.includes(from)) continue;
      out = out.slice(0, navStart) + nav.replace(from, to) + out.slice(navEnd);
      break;
    }
  }
  // Mobile hides every nav link except the language switch (nav a:not(.lang){display:none} under
  // 780px), so also add one visible line under the hero links. It uses the existing .dashboard style.
  if (!out.includes('data-hero-contract')) {
    const hero = [
      ['<a class="down" href="#surfaces">From chat to live comedy <span aria-hidden="true">↓</span></a>',
       '<a class="dashboard" href="/contract" data-hero-contract>Companies: automate one workflow with Claude Code, ¥30,000, working prototype first <span aria-hidden="true">→</span></a>\n'],
      ['<a class="down" href="#surfaces">チャットから舞台まで <span aria-hidden="true">↓</span></a>',
       '<a class="dashboard" href="/contract" data-hero-contract>法人の方へ：Claude Codeで1業務を自動化、30,000円、動く試作を先に確認 <span aria-hidden="true">→</span></a>\n'],
    ];
    for (const [from, to] of hero) {
      if (out.includes(from)) { out = out.replace(from, to + from); break; }
    }
  }
  return out;
}

export function linkContractInTree(root) {
  let scanned = 0;
  let changed = 0;
  for (const name of HOMEPAGE_FILES) {
    const file = path.join(root, name);
    if (!existsSync(file)) continue;
    scanned += 1;
    const before = readFileSync(file, "utf-8");
    const after = linkContractFromHomepage(before);
    if (after !== before) {
      writeFileSync(file, after);
      changed += 1;
    }
  }
  return { scanned, changed };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = process.argv[2] || "out";
  const r = linkContractInTree(root);
  console.log("link-contract-home: scanned " + r.scanned + " homepage files under " + root + ", linked /contract in " + r.changed + ".");
}
