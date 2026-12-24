
// Serves /contract/<lang> for enterprise buyers in their own language.
// The page is generated at request time by an AI model from the published Japanese/English
// /contract.html source. No pre-translated copy is stored in the repository.
// Generated pages are cached in Netlify Blobs keyed by language + sha256(source), so a changed
// source page regenerates. If generation fails, the source page is served with a notice and
// X-Contract-Lang: fallback (never presented as a translation).
const crypto = require('node:crypto');

const LANG_RE = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/;
const SOURCE_LANGS = new Set(['ja', 'en']);
const MODEL = process.env.CONTRACT_LANG_MODEL || 'google/gemini-2.5-flash-lite';
const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const SOURCE_URL = 'https://aniccaai.com/contract.html';
const CHUNKS = 4;
const JP = /[\u3040-\u30ff\u3400-\u9fff]/;
const VERSION = 'v2'; // v2 (2026-12-24): protect markup/JS syntax, retry untranslated Japanese, keep yen prices
const DIAG = { finish: [], errors: [] };

function splitParts(html) {
  return html.split(/(<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->|<[^>]+>)/g);
}

function collectSlots(parts) {
  const slots = [];
  let prevTag = '';
  parts.forEach((p, pi) => {
    if (!p) return;
    if (p.startsWith('<')) {
      if (!p.startsWith('</')) prevTag = p;
      if (/^<script(?![^>]*src)/.test(p)) {
        const re = /'((?:[^'\\]|\\.)*)'/g; let m;
        while ((m = re.exec(p))) if (JP.test(m[1])) { let src = m[1]; if (src.includes(' / ')) { const segs = src.split(' / '); if (segs.slice(1).every((x) => !JP.test(x))) src = segs[0]; } slots.push({ pi, kind: 'js', raw: m[1], src, start: m.index + 1, end: m.index + 1 + m[1].length }); }
      }
      for (const attr of ['placeholder', 'content']) {
        const re = new RegExp(attr + '="([^"]*)"', 'g'); let m;
        while ((m = re.exec(p))) {
          const v = m[1];
          const isMeta = /<meta/.test(p) && /Contract/.test(v);
          if ((JP.test(v) && attr === 'placeholder') || (attr === 'content' && (JP.test(v) || isMeta) && /<meta/.test(p))) {
            const s = m.index + attr.length + 2;
            slots.push({ pi, kind: 'attr', raw: v, start: s, end: s + v.length });
          }
        }
      }
      return;
    }
    if (/[A-Za-z\u3040-\u30ff\u4e00-\u9fff]/.test(p) && p.trim() !== '') {
      const raw = p.trim();
      const lead = p.match(/^\s*/)[0], trail = p.match(/\s*$/)[0];
      if (prevTag === '<br>' && !JP.test(raw) && /[A-Za-z]{3}/.test(raw)) { slots.push({ pi, kind: 'drop', raw, lead, trail }); return; }
      let src = raw;
      if (JP.test(raw) && raw.includes(' / ')) {
        const segs = raw.split(' / ');
        if (segs.slice(1).every((x) => !JP.test(x))) src = segs[0];
      }
      slots.push({ pi, kind: 'text', raw, src, lead, trail });
    }
  });
  return slots;
}

function systemPrompt(lang, name) {
  return 'You translate a business web page for enterprise buyers. Input is a JSON object whose values are text segments from a page written in Japanese and English. ' +
    'Return ONLY a JSON object with exactly the same keys, each value translated into ' + name + ' (language code ' + lang + '). Rules: ' +
    'write natural business language; when a segment gives the same message in Japanese and English (for example "A / B"), output that message only once, in the target language; ' +
    'keep brand and product names (Anicca, ANICCA, Claude Code, n8n, Dify, GAS, Stripe, ManagerBench, Slack, Gmail, Excel), URLs, email addresses, numbers and prices unchanged; ' +
    'tokens like [[0]], [[1]] stand for markup or code; copy every such token unchanged and keep it in the same position relative to the text around it; ' +
    'keep leading punctuation such as ":" or "：" if present; if a value is only a brand name, keep it; do not add commentary.';
}

function parseObjects(text) {
  const out = {};
  const s = String(text || '').replace(/^\s*\x60\x60\x60(?:json)?/, '').replace(/\x60\x60\x60\s*$/, '').trim();
  try { Object.assign(out, JSON.parse(s)); return out; } catch (e) {}
  let depth = 0, start = -1, inStr = false, esc = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; continue; }
    if (c === '"') inStr = true;
    else if (c === '{') { if (depth === 0) start = i; depth++; }
    else if (c === '}') { depth--; if (depth === 0 && start >= 0) { try { Object.assign(out, JSON.parse(s.slice(start, i + 1))); } catch (e) {} start = -1; } }
  }
  return out;
}

async function callModel(fetchImpl, key, lang, name, obj) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8500);
  try {
    const res = await fetchImpl(OPENROUTER_URL, {
      method: 'POST', signal: ctrl.signal,
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: MODEL, reasoning: { enabled: false }, max_tokens: 8000, response_format: { type: 'json_object' },
        messages: [{ role: 'system', content: systemPrompt(lang, name) }, { role: 'user', content: JSON.stringify(obj) }] }),
    });
    if (!res.ok) { DIAG.errors.push('upstream_' + res.status); throw new Error('upstream_' + res.status); }
    const d = await res.json();
    DIAG.finish.push(d.choices && d.choices[0] && d.choices[0].finish_reason);
    return parseObjects(d.choices && d.choices[0] && d.choices[0].message && d.choices[0].message.content);
  } finally { clearTimeout(timer); }
}

async function translateAll(fetchImpl, key, lang, name, slots) {
  const out = {};
  const prot = slots.map((s) => protect(s.kind === 'drop' ? '' : (s.src || s.raw)));
  const idx = slots.map((s, i) => String(i)).filter((k) => slots[Number(k)].kind !== 'drop');
  let pending = idx;
  for (let round = 0; round < 3 && pending.length; round++) {
    const n = round === 0 ? CHUNKS : 2;
    const chunks = Array.from({ length: n }, () => ({}));
    pending.forEach((k, i) => { chunks[i % n][k] = prot[Number(k)].masked; });
    const rs = await Promise.allSettled(chunks.filter((c) => Object.keys(c).length).map((c) => callModel(fetchImpl, key, lang, name, c)));
    for (const r of rs) {
      if (r.status === 'rejected') DIAG.errors.push(String(r.reason && r.reason.name || 'rejected'));
      if (r.status !== 'fulfilled') continue;
      for (const [k, v] of Object.entries(r.value)) {
        const i = Number(k);
        if (!/^\d+$/.test(k) || !slots[i] || typeof v !== 'string' || !v.trim()) continue;
        const restored = unprotect(v, prot[i].toks, prot[i].masked);
        if (restored === null) { DIAG.errors.push('tokens_' + k); continue; }
        out[k] = fixCurrency(slots[i], restored);
      }
    }
    pending = idx.filter((k) => !(k in out) || looksUntranslated(slots[Number(k)], out[k], lang));
  }
  const missing = idx.filter((k) => !(k in out));
  return { out, missing };
}


// v2: markup, quotes and escapes inside a segment are replaced by [[n]] tokens before the model sees
// them and restored afterwards. A translation that drops, duplicates or reorders tokens is rejected,
// so inline HTML and the JavaScript string boundaries of the request form cannot be broken.
const PROTECT_RE = /<[^<>]*>|\\"|\\'|&[a-zA-Z#0-9]+;|"/g;
function protect(text) {
  const toks = [];
  const masked = String(text).replace(PROTECT_RE, (m) => { toks.push(m); return '[[' + (toks.length - 1) + ']]'; });
  return { masked, toks };
}
function unprotect(masked, toks, maskedSrc) {
  let found = [...String(masked).matchAll(/\[\[(\d+)\]\]/g)].map((m) => Number(m[1]));
  let str = String(masked);
  const ms0 = String(maskedSrc || '');
  const lastTok = '[[' + (toks.length - 1) + ']]';
  // Repair a missing boundary token by putting it back at the boundary; any other loss is rejected.
  if (toks.length && found.length === toks.length - 1) {
    if (ms0.startsWith('[[0]]') && !found.includes(0) && found.every((n, i) => n === i + 1)) str = '[[0]]' + str.trimStart();
    else if (ms0.endsWith(lastTok) && !found.includes(toks.length - 1) && found.every((n, i) => n === i)) str = str.trimEnd() + lastTok;
    found = [...str.matchAll(/\[\[(\d+)\]\]/g)].map((m) => Number(m[1]));
  }
  if (found.length !== toks.length) return null;
  for (let i = 0; i < toks.length; i++) if (found[i] !== i) return null;
  // Boundary tokens (a quote or tag at the very start or end of a segment) must stay at that boundary,
  // otherwise e.g. href="' + ENTRY + '" loses its closing quote and the payment link breaks.
  const ms = String(maskedSrc || '');
  const last = '[[' + (toks.length - 1) + ']]';
  if (toks.length && ms.startsWith('[[0]]') && !/^\s*\[\[0\]\]/.test(str)) return null;
  if (toks.length && ms.endsWith(last) && !str.trimEnd().endsWith(last)) return null;
  return str.replace(/\[\[(\d+)\]\]/g, (_, n) => toks[Number(n)]);
}
const KANA_NOT_DOT = /[\u3040-\u30fa\u30fc-\u30ff]/;
const CJK_LANGS = /^(zh|ja)/;
const NAV_LABELS = new Set(['日本語', '简体中文', '繁體中文']); // language switcher labels stay in their own language
function looksUntranslated(slot, v, lang) {
  const src = (slot.src || slot.raw).trim();
  if (NAV_LABELS.has(src)) return false;
  if (!JP.test(src)) return false;
  const t = String(v).trim();
  if (t === src || t === slot.raw.trim()) return true;
  if (!CJK_LANGS.test(lang) && KANA_NOT_DOT.test(t)) return true;
  return false;
}
// Prices on /contract are yen. Some languages (seen for Dutch) rewrite 円/¥ as €, which changes the price.
// Put the yen sign back instead of dropping the translation.
function fixCurrency(slot, v) {
  const src = slot.src || slot.raw;
  if (!/[円¥]/.test(src) || /[€£]/.test(src)) return v;
  return String(v).replace(/€\s?(?=\d)/g, '¥').replace(/(\d)\s?€/g, '$1 ¥').replace(/\bEUR\s?(?=\d)/g, '¥');
}

function escapeText(v) { return v.replace(/<(?!\/?(a|strong|br|em|b)\b)/gi, '&lt;'); }

function rebuild(parts, slots, out) {
  const byPi = new Map();
  slots.forEach((s, i) => { if (!byPi.has(s.pi)) byPi.set(s.pi, []); byPi.get(s.pi).push({ ...s, i }); });
  return parts.map((p, pi) => {
    const ss = byPi.get(pi); if (!ss) return p;
    if (ss[0].kind === 'drop') return '';
    if (ss[0].kind === 'text') { const s = ss[0]; const v = out[s.i]; return s.lead + (typeof v === 'string' ? escapeText(v) : (s.src || s.raw)) + s.trail; }
    let q = p;
    for (const s of [...ss].sort((a, b) => b.start - a.start)) {
      let v = out[s.i]; if (typeof v !== 'string') continue;
      if (s.kind === 'js') v = v.replace(/\\?'/g, "\\'");
      if (s.kind === 'attr') v = v.replace(/"/g, '&quot;');
      q = q.slice(0, s.start) + v + q.slice(s.end);
    }
    return q;
  }).join('');
}

function langName(lang) {
  try { return new Intl.DisplayNames(['en'], { type: 'language' }).of(lang) || lang; } catch (e) { return lang; }
}

function scriptStats(html) {
  const body = html.split('<body>')[1] || html;
  const text = body.split('<script>')[0].replace(/<nav class="langs"[\s\S]*?<\/nav>/, '').replace(/<[^>]+>/g, ' ');
  const count = (re) => (text.match(re) || []).length;
  return { hangul: count(/[\uac00-\ud7af]/g), kana: count(/[\u3040-\u30ff]/g), han: count(/[\u4e00-\u9fff]/g), latin: count(/[A-Za-z]/g) };
}

const LINK_LANGS = ['en', 'ja', 'ko', 'zh-Hans', 'zh-Hant', 'es', 'pt', 'fr', 'de', 'it', 'vi', 'th', 'id', 'hi', 'ar', 'tr', 'ru', 'nl', 'pl', 'uk'];

function alternatesHtml() {
  const lines = ['<link rel="alternate" hreflang="ja" href="https://aniccaai.com/contract">', '<link rel="alternate" hreflang="en" href="https://aniccaai.com/contract">'];
  for (const l of LINK_LANGS) if (!SOURCE_LANGS.has(l)) lines.push('<link rel="alternate" hreflang="' + l + '" href="https://aniccaai.com/contract/' + l + '">');
  lines.push('<link rel="alternate" hreflang="x-default" href="https://aniccaai.com/contract">');
  return lines.join('\n');
}

function languageNav(current) {
  const items = LINK_LANGS.map((l) => {
    let label = l; try { label = new Intl.DisplayNames([l], { type: 'language' }).of(l) || l; } catch (e) {}
    const href = SOURCE_LANGS.has(l) ? '/contract' : '/contract/' + l;
    return '<a href="' + href + '" hreflang="' + l + '" lang="' + l + '"' + (l === current ? ' aria-current="page"' : '') + '>' + label + '</a>';
  });
  return '<nav class="langs" aria-label="Language" style="display:flex;flex-wrap:wrap;gap:6px 12px;font-size:13px;padding:10px 0">' + items.join(' · ') + '</nav>';
}

function addNav(html, current) {
  return html.replace('<main class="wrap">', '<div class="wrap">' + languageNav(current) + '</div>\n<main class="wrap">');
}

function htmlResponse(status, body, extra) {
  return { statusCode: status, headers: Object.assign({ 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=300' }, extra || {}), body };
}

function requestedLang(event) {
  const q = (event.queryStringParameters || {}).lang;
  if (q) return q;
  const m = /\/contract\/([^/?#]+)/.exec(event.path || '');
  return m ? decodeURIComponent(m[1]) : '';
}

async function handle(event, opts) {
  const { store, fetchImpl = fetch, env = process.env } = opts || {};
  if (event.httpMethod && event.httpMethod !== 'GET' && event.httpMethod !== 'HEAD') return { statusCode: 405, body: 'method_not_allowed' };
  let lang = requestedLang(event).trim().replace(/_/g, '-');
  if (!LANG_RE.test(lang)) return { statusCode: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' }, body: 'unknown language' };
  const bits = lang.split('-');
  lang = bits[0].toLowerCase() + (bits[1] ? '-' + (bits[1].length === 4 ? bits[1][0].toUpperCase() + bits[1].slice(1).toLowerCase() : bits[1].toUpperCase()) : '');

  const srcRes = await fetchImpl(SOURCE_URL, { headers: { 'cache-control': 'no-cache' } });
  if (!srcRes.ok) return { statusCode: 502, body: 'source_unavailable' };
  const source = await srcRes.text();
  const alternates = alternatesHtml();

  if (SOURCE_LANGS.has(lang)) {
    const h = addNav(source.replace('</head>', alternates + '\n</head>'), lang);
    return htmlResponse(200, h, { 'X-Contract-Lang': 'source' });
  }

  const hash = crypto.createHash('sha256').update(VERSION + source).digest('hex').slice(0, 16);
  const cacheKey = lang + '-' + hash;
  if (store) {
    try { const cached = await store.get(cacheKey); if (cached) return htmlResponse(200, cached, { 'X-Contract-Lang': lang, 'X-Contract-Lang-Cache': 'hit' }); } catch (e) {}
  }

  const key = env.OPENROUTER_API_KEY || env.HONNE_LLM_KEY;
  const parts = splitParts(source);
  const slots = collectSlots(parts);
  let result = { out: {}, missing: slots.map((_, i) => String(i)) };
  if (key) { try { result = await translateAll(fetchImpl, key, lang, langName(lang), slots); } catch (e) { DIAG.errors.push('translate_' + (e && e.name)); } }

  const translatable = slots.filter((s) => s.kind !== 'drop').length;
  const done = translatable - result.missing.length;
  const changed = slots.filter((s, i) => s.kind !== 'drop' && typeof result.out[i] === 'string' && result.out[i].trim() !== (s.src || s.raw).trim()).length;
  const ok = Boolean(key) && done >= Math.ceil(translatable * 0.9) && changed >= Math.ceil(translatable * 0.6);

  if (!ok) {
    let h = addNav(source.replace('</head>', alternates + '\n</head>'), '');
    h = h.replace('<main class="wrap">', '<main class="wrap"><p class="note" role="status">This page is shown in Japanese and English because the ' + langName(lang) + ' version could not be generated right now.</p>');
    return htmlResponse(503, h, { 'X-Contract-Lang': 'fallback', 'X-Contract-Lang-Diag': ['key=' + (key ? 'set' : 'missing'), 'slots=' + slots.length, 'translatable=' + translatable, 'done=' + done, 'changed=' + changed, 'finish=' + DIAG.finish.join('/'), 'errors=' + DIAG.errors.join('/')].join(';'), 'Cache-Control': 'no-store', 'Retry-After': '60' });
  }

  let h = rebuild(parts, slots, result.out);
  const rtl = /^(ar|he|fa|ur)$/.test(lang.split('-')[0]);
  h = h.replace(/<html lang="[^"]*"/, '<html lang="' + lang + '" dir="' + (rtl ? 'rtl' : 'ltr') + '"');
  h = h.replace(/<link rel="canonical" href="[^"]*">/, '<link rel="canonical" href="https://aniccaai.com/contract/' + lang + '">\n' + alternates);
  h = h.replace(/<meta property="og:url" content="[^"]*">/, '<meta property="og:url" content="https://aniccaai.com/contract/' + lang + '">');
  h = h.replace('</head>', '<meta name="x-generated-language" content="' + lang + '">\n<style>.en,p.lead.en{display:none}</style>\n</head>');
  h = addNav(h, lang);
  h = h.replace('</body>', '<!-- generated at request time from https://aniccaai.com/contract into ' + lang + ' by ' + MODEL + '; slots ' + done + '/' + slots.length + '; source ' + hash + ' -->\n</body>');
  const leftJP = slots.filter((sl, i) => sl.kind !== 'drop' && looksUntranslated(sl, typeof result.out[i] === 'string' ? result.out[i] : (sl.src || sl.raw), lang)).length;
  if (store && leftJP === 0) { try { await store.set(cacheKey, h); } catch (e) {} }
  return htmlResponse(200, h, { 'X-Contract-Lang': lang, 'X-Contract-Lang-Cache': leftJP === 0 ? 'miss' : 'miss-partial', 'X-Contract-Lang-Slots': done + '/' + slots.length, 'X-Contract-Lang-Left': String(leftJP) });
}

exports.handle = handle;
exports.collectSlots = collectSlots;
exports.splitParts = splitParts;
exports.scriptStats = scriptStats;
exports.protect = protect;
exports.unprotect = unprotect;
exports.looksUntranslated = looksUntranslated;

exports.handler = async (event) => {
  let store = null;
  try {
    const { connectLambda, getStore } = require('@netlify/blobs');
    connectLambda(event);
    store = getStore('contract-lang');
  } catch (e) {}
  return handle(event, { store });
};

