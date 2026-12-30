// Cookieless first-party aggregate counters for aniccaai.com.
// No IPs, no cookies, no user ids — path/event tallies only.

const { createHash } = require('node:crypto');
const ELDER_SOURCES = require('./elder-sources');
const ELDER_TYPES = [...ELDER_SOURCES.values()];
const SITE_APP_IDS = new Set([
  '6755129214', '6766485903', '6759667221', '6757726663', '6762143790', '6759514159',
]);
const EBOOK_CHECKOUTS = new Map([
  ['ej_5joqufxxcelouyz7i3zi', { path: '/achan', ct: 'ebook_achan_jp_checkout' }],
  ['ee_sfyjaptusaxuuatu566x', { path: '/monk', ct: 'ebook_monk_en_checkout' }],
]);
const EBOOK_CODES = [...EBOOK_CHECKOUTS.keys()];
const ARTICLE_PATHS = new Map(require('./blog-end-slugs.json').map(slug => ['/blog/' + slug, slug]));
const ARTICLE_OUTCOMES = [...ARTICLE_PATHS.values()].flatMap(slug => [slug + ':end', slug + ':exit']);
const COUNTERS_KEY = 'counters';
const REDIRECT_KEY = 'anicca-store-redirects';
const REGISTERED = new Set(require('./anicca-redirect-codes.json'));
const REDIRECT_CODES = new Set([...REGISTERED, 'other']);
const DOOR_KEY = 'anicca-store-door';
const MAX_PATH_LEN = 180;
const MAX_ATTR_LEN = 64;
const MAX_ATTR_VALUES = 200;
const MAX_PATHS = 2000;
const MAX_EVENTS = 200;

const ALLOWED_EVENTS = new Set([
  'onboarding_completed',
  'paywall_shown',
  'trial_started',
  'purchase_completed',
  'quiz_start',
  'quiz_complete',
  'result_view',
  'checkout_click',
  'checkout_success',
  'game_link_click',
  'app_store_click',
  'line_sticker_click',
  'support_email_click',
  'bell_tap',
  'bell_share',
  'bell_copy',
  'bell_audio_error',
]);

function emptyState() {
  return {
    total_pageviews: 0,
    paths: {},
    events: {},
    events_by_campaign: {},
    updated_at: null,
  };
}

function sanitizeToken(value, max = MAX_ATTR_LEN) {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim().slice(0, max);
  if (!trimmed) return '';
  // Keep printable attribution tokens only (utm / ref / ct / type).
  if (!/^[a-zA-Z0-9_.:/=+-]+$/.test(trimmed)) return '';
  return trimmed;
}

function sanitizePath(raw) {
  if (typeof raw !== 'string') return '';
  let path = raw.trim();
  if (!path.startsWith('/')) path = `/${path}`;
  // Drop query/hash — attribution is stored separately.
  path = path.split('?')[0].split('#')[0];
  path = path.replace(/\/{2,}/g, '/');
  if (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1);
  if (path.length > MAX_PATH_LEN) path = path.slice(0, MAX_PATH_LEN);
  if (!/^\/[a-zA-Z0-9/_-]*$/.test(path)) return '';
  return path || '/';
}

function bumpMap(map, key, n = 1) {
  if (!key) return;
  const ownKey = Object.prototype.hasOwnProperty.call(map, key);
  const current = ownKey && typeof map[key] === 'number' ? map[key] : 0;
  Object.defineProperty(map, key, {
    configurable: true,
    enumerable: true,
    value: current + n,
    writable: true,
  });
}

function ensurePathEntry(state, path) {
  if (!state.paths[path]) {
    const keys = Object.keys(state.paths);
    if (keys.length >= MAX_PATHS) {
      // Drop a low-count path to bound blob size.
      let victim = keys[0];
      let min = state.paths[victim].count || 0;
      for (const k of keys) {
        const c = state.paths[k].count || 0;
        if (c < min) {
          min = c;
          victim = k;
        }
      }
      delete state.paths[victim];
    }
    state.paths[path] = {
      count: 0,
      utm_source: {},
      utm_medium: {},
      utm_campaign: {},
      ref: {},
      ct: {},
    };
  }
  const entry = state.paths[path];
  for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'ref', 'ct']) {
    if (!entry[key] || typeof entry[key] !== 'object') entry[key] = {};
  }
  return entry;
}

function bumpBoundedMap(map, key, limit) {
  if (!key) return;
  const keys = Object.keys(map);
  if (!Object.prototype.hasOwnProperty.call(map, key) && keys.length >= limit) {
    let victim = keys[0];
    let min = map[victim] || 0;
    for (const k of keys) {
      const c = map[k] || 0;
      if (c < min) {
        min = c;
        victim = k;
      }
    }
    delete map[victim];
  }
  bumpMap(map, key);
}

function bumpEvent(state, name) {
  bumpBoundedMap(state.events, name, MAX_EVENTS);
}

function normalizeHit(input) {
  if (input?.event === 'blog_end') {
    const slug = ARTICLE_PATHS.get(input.path);
    if (input.t !== 'event' || !slug || Object.keys(input).length !== 4 ||
        !['end', 'exit'].includes(input.type)) return null;
    return {kind: 'blog_end', outcome: slug + ':' + input.type};
  }
  const kind = input && input.t === 'event' ? 'event' : 'pageview';
  const path = sanitizePath(input && input.path);
  const utm_source = sanitizeToken(input && input.utm_source);
  const utm_medium = sanitizeToken(input && input.utm_medium);
  const utm_campaign = sanitizeToken(input && input.utm_campaign);
  const ref = sanitizeToken(input && (input.ref || input.referrer));
  const ct = sanitizeToken(input && input.ct);
  let event = sanitizeToken(input && input.event, 40);
  const type = sanitizeToken(input && input.type, 40);

  if (kind === 'event') {
    if (!ALLOWED_EVENTS.has(event)) return null;
    if (event === 'result_view' && type) event = `result_view:${type}`;
    if (event === 'app_store_click' && ct) event = `app_store_click:${ct}`;
    if (event === 'support_email_click') {
      if (input.event !== event || Object.keys(input).length !== 3 ||
          !['/support/ja', '/support/en'].includes(input.path)) return null;
      event += ':' + input.path.slice(-2);
    }
    if (event === 'line_sticker_click') {
      const articleSlug = path.startsWith('/blog/') ? path.slice('/blog/'.length) : '';
      if (!/^[0-9]{5,12}$/.test(type)
          || !/^line-sticker-[a-z0-9][a-z0-9-]{0,55}$/.test(articleSlug)
          || ct !== articleSlug) return null;
      event = 'line_sticker_click:' + type + ':' + articleSlug;
    }
  } else if (!path) {
    return null;
  }

  const hit = { kind, path, utm_source, utm_medium, utm_campaign, ref, event, type, ct };
  // Check raw values before accepting paths that sanitizePath would collapse.
  if (kind === 'event' && input.event === 'app_store_click' && SITE_APP_IDS.has(input.type)) {
    hit.siteAppId = input.type;
  }
  const tagged = input?.siteAppId === '6755129214';
  if (kind === 'event' && input.event === 'app_store_click' && Object.keys(input).length === (tagged ? 5 : 4)) {
    if (input.type === 'home_en' && (input.path === '/' || input.path === '/en')) hit.homeLang = 'en';
    if (input.type === 'home_ja' && input.path === '/ja') hit.homeLang = 'ja';
    const source = ELDER_SOURCES.get(input.path);
    if (source && source === input.type) hit.elderSource = source;
    if (tagged && (hit.homeLang || hit.elderSource)) hit.siteAppId = input.siteAppId;
  }
  if (kind === 'event' && input.event === 'checkout_click' &&
      input.utm_source === 'social' && input.utm_medium === 'owned_redirect') {
    const book = EBOOK_CHECKOUTS.get(input.utm_campaign);
    if (book && input.ct === book.ct && (input.path === book.path || input.path === book.path + '/')) {
      hit.ebookCode = input.utm_campaign;
    }
  }
  return hit;
}

function recentClicks(clicks, now, keys) {
  const recent = {};
  if (!clicks) return recent;
  const first = new Date(now.getTime() - 30 * 86400000).toISOString().slice(0, 10);
  const today = now.toISOString().slice(0, 10);
  for (const [day, counts] of Object.entries(clicks)) {
    if (day < first || day > today || !/^\d{4}-\d{2}-\d{2}$/.test(day)) continue;
    for (const key of keys) {
      if (Number.isSafeInteger(counts?.[key]) && counts[key] > 0) {
        (recent[day] ??= {})[key] = counts[key];
      }
    }
  }
  return recent;
}

function recentHomeClicks(clicks, now) {
  return recentClicks(clicks, now, ['ja', 'en']);
}

// A timed-out PUT may already have committed. The SDK retries thrown fetches,
// 429 and 5xx, and assumes conditional writes succeeded on any non-412.
// Signal a network error without retries and check it after the SDK returns.
// Keep that flag local to this call, including when callers share a store.
function openCounterStore(getStore, name = 'site-stats') {
  async function request(method, args) {
    let failed = false;
    const store = getStore({
      name,
      async fetch(url, options) {
        try {
          const response = await fetch(url, options);
          if (response.ok || response.status === (method === 'setJSON' ? 412 : 404)) return response;
        } catch {
          // Never turn a lost response into another increment.
        }
        failed = true;
        return Response.error();
      },
    });
    const result = await store[method](...args);
    if (failed) throw new Error('Counter request failed');
    return result;
  }
  return {
    get: (...args) => request('get', args),
    getWithMetadata: (...args) => request('getWithMetadata', args),
    setJSON: (...args) => request('setJSON', args),
  };
}

async function readLatest(store, key, method) {
  try {
    return await store[method](key, { type: 'json', consistency: 'strong' });
  } catch (error) {
    // Classic connectLambda only supplies the standard edge URL.
    if (error?.name !== 'BlobsConsistencyError') throw error;
    return store[method](key, { type: 'json' });
  }
}

async function updateCounter(store, key, increment) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const row = await readLatest(store, key, 'getWithMetadata');
    if (row !== null && !row?.etag) throw new Error('Counter version unavailable');
    const next = increment(row?.data);
    const condition = row === null ? { onlyIfNew: true } : { onlyIfMatch: row.etag };
    const result = await store.setJSON(key, next, condition);
    if (result?.modified === true) return next;
    if (result?.modified !== false) throw new Error('Counter write unconfirmed');
  }
  throw new Error('Counter write conflict');
}

// Only the redirect handler can update this separate key. Never retain unregistered input.
async function loadAniccaRedirects(store) {
  return recentClicks(await readLatest(store, REDIRECT_KEY, 'get'), new Date(), REDIRECT_CODES);
}

async function recordAniccaRedirect(store, ct, receivedAt) {
  const key = registeredRedirectCode(ct) || 'other';
  const day = receivedAt.toISOString().slice(0, 10);
  await updateCounter(store, REDIRECT_KEY, raw => {
    const days = recentClicks(raw, new Date(), REDIRECT_CODES);
    bumpMap(days[day] ??= {}, key);
    return days;
  });
}

function registeredRedirectCode(ct, submittedDigest) {
  const key = ct ? createHash('sha256').update(ct).digest('hex') : submittedDigest;
  return REGISTERED.has(key) ? key : null;
}

function recentDoor(raw) {
  const now = new Date();
  return { views: recentClicks(raw?.views, now, REGISTERED), presses: recentClicks(raw?.presses, now, REGISTERED) };
}

async function loadAniccaDoor(store) {
  return recentDoor(await readLatest(store, DOOR_KEY, 'get'));
}

async function recordAniccaDoor(store, stage, key, receivedAt) {
  if (!REGISTERED.has(key) || !['views', 'presses'].includes(stage)) return;
  const day = receivedAt.toISOString().slice(0, 10);
  await updateCounter(store, DOOR_KEY, raw => {
    const next = recentDoor(raw);
    bumpMap(next[stage][day] ??= {}, key);
    return next;
  });
}

function applyHit(state, hit, now = new Date(), receivedAt = now) {
  const next = state && typeof state === 'object' ? state : emptyState();
  next.updated_at = now.toISOString();
  next.home_store_clicks = recentHomeClicks(next.home_store_clicks, now);
  next.site_store_clicks = recentClicks(next.site_store_clicks, now, SITE_APP_IDS);
  next.elder_store_clicks = recentClicks(next.elder_store_clicks, now, ELDER_TYPES);
  next.ebook_checkout_clicks = recentClicks(next.ebook_checkout_clicks, now, EBOOK_CODES);
  if (!next.paths) next.paths = {};
  if (!next.events) next.events = {};
  if (!next.events_by_campaign) next.events_by_campaign = {};
  if (typeof next.total_pageviews !== 'number') next.total_pageviews = 0;

  if (hit.kind === 'blog_end') {
    next.blog_end = recentClicks(next.blog_end, now, ARTICLE_OUTCOMES);
    const day = receivedAt.toISOString().slice(0, 10);
    bumpMap(next.blog_end[day] ??= {}, hit.outcome);
    return next;
  }
  if (hit.kind === 'pageview') {
    next.total_pageviews += 1;
    const entry = ensurePathEntry(next, hit.path);
    entry.count += 1;
    bumpMap(entry.utm_source, hit.utm_source);
    bumpBoundedMap(entry.utm_medium, hit.utm_medium, MAX_ATTR_VALUES);
    bumpMap(entry.utm_campaign, hit.utm_campaign);
    bumpMap(entry.ref, hit.ref);
    bumpBoundedMap(entry.ct, hit.ct, MAX_ATTR_VALUES);
  } else {
    bumpEvent(next, hit.event);
    if (hit.siteAppId) {
      const day = receivedAt.toISOString().slice(0, 10);
      bumpMap(next.site_store_clicks[day] ??= {}, hit.siteAppId);
    }
    if (hit.ebookCode) {
      const day = receivedAt.toISOString().slice(0, 10);
      bumpMap(next.ebook_checkout_clicks[day] ??= {}, hit.ebookCode);
    }
    if (hit.homeLang || hit.elderSource) {
      const day = receivedAt.toISOString().slice(0, 10);
      const days = hit.homeLang ? next.home_store_clicks : next.elder_store_clicks;
      bumpMap(days[day] ??= {}, hit.homeLang || hit.elderSource);
    }
    // Also keep bare name totals for funnel math.
    const bare = hit.event.split(':')[0];
    if (bare !== hit.event) bumpEvent(next, bare);
    bumpBoundedMap(
      next.events_by_campaign,
      [hit.event, hit.utm_source, hit.utm_medium, hit.utm_campaign, hit.ct].join('|'),
      MAX_EVENTS,
    );
  }

  return next;
}

async function loadCounters(store) {
  if (!store) return emptyState();
  const data = await store.get(COUNTERS_KEY, { type: 'json' });
  return data && typeof data === 'object' ? data : emptyState();
}

async function recordHit(store, rawInput) {
  const receivedAt = new Date();
  const hit = normalizeHit(rawInput || {});
  if (!hit) return { ok: false, reason: 'bad_payload' };
  const next = await updateCounter(store, COUNTERS_KEY, state =>
    applyHit(state, hit, new Date(), receivedAt));
  return { ok: true, hit, state: next };
}

function publicStats(state) {
  const src = state && typeof state === 'object' ? state : emptyState();
  return {
    total_pageviews: src.total_pageviews || 0,
    paths: src.paths || {},
    blog_end: recentClicks(src.blog_end, new Date(), ARTICLE_OUTCOMES),
    events: src.events || {},
    events_by_campaign: src.events_by_campaign || {},
    home_store_clicks: recentHomeClicks(src.home_store_clicks, new Date()),
    site_store_clicks: recentClicks(src.site_store_clicks, new Date(), SITE_APP_IDS),
    elder_store_clicks: recentClicks(src.elder_store_clicks, new Date(), ELDER_TYPES),
    ebook_checkout_clicks: recentClicks(src.ebook_checkout_clicks, new Date(), EBOOK_CODES),
    updated_at: src.updated_at || null,
    note: 'Aggregate counts only. No cookies, IPs, or personal data stored.',
  };
}

module.exports = {
  COUNTERS_KEY,
  ALLOWED_EVENTS,
  emptyState,
  sanitizePath,
  sanitizeToken,
  normalizeHit,
  applyHit,
  loadCounters,
  openCounterStore,
  updateCounter,
  readLatest,
  recordHit,
  recordAniccaRedirect,
  loadAniccaRedirects,
  registeredRedirectCode,
  loadAniccaDoor,
  recordAniccaDoor,
  publicStats,
};
