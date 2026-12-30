/**
 * Cookieless first-party hit helper.
 * Posts aggregate pageviews / named events to /.netlify/functions/hit.
 * No cookies, localStorage ids, or fingerprinting.
 */

export type SiteHitEventName =
  | 'onboarding_completed'
  | 'paywall_shown'
  | 'trial_started'
  | 'purchase_completed'
  | 'quiz_start'
  | 'quiz_complete'
  | 'result_view'
  | 'checkout_click'
  | 'checkout_success'
  | 'app_store_click'
  | 'line_sticker_click';

type HitPayload = {
  t: 'pageview' | 'event';
  path?: string;
  event?: SiteHitEventName | 'support_email_click';
  type?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  ref?: string;
  ct?: string;
};

const ENDPOINT = '/.netlify/functions/hit';

function attributionFromLocation(search: string): Pick<
  HitPayload,
  'utm_source' | 'utm_medium' | 'utm_campaign' | 'ref' | 'ct'
> {
  try {
    const q = new URLSearchParams(search);
    return {
      utm_source: q.get('utm_source') || undefined,
      utm_medium: q.get('utm_medium') || undefined,
      utm_campaign: q.get('utm_campaign') || undefined,
      ref: q.get('ref') || undefined,
      ct: q.get('ct') || undefined,
    };
  } catch {
    return {};
  }
}

function send(payload: HitPayload, noReferrer = false): void {
  if (typeof window === 'undefined') return;
  try {
    const body = JSON.stringify(payload);
    if (!noReferrer && typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const ok = navigator.sendBeacon(
        ENDPOINT,
        new Blob([body], { type: 'application/json' }),
      );
      if (ok) return;
    }
    void fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
      credentials: 'omit',
      referrerPolicy: noReferrer ? 'no-referrer' : '',
      mode: 'cors',
    }).catch(() => {});
  } catch {
    // swallow — analytics must never break UX
  }
}

function supportPage(path: string): string | undefined {
  return /^\/support\/(en|ja)\/?$/.test(path) ? path.replace(/\/$/, '') : undefined;
}

export function trackSupportEmail(href: string, trusted: boolean): void {
  if (!trusted || typeof window === 'undefined' || !/^mailto:[^?]/i.test(href)) return;
  const path = supportPage(window.location.pathname);
  if (!path || new URLSearchParams(window.location.search).has('diagnostic')) return;
  send({ t: 'event', event: 'support_email_click', path }, true);
}

export function trackPageview(pathname?: string): void {
  if (typeof window === 'undefined') return;
  const path = pathname || window.location.pathname || '/';
  const support = supportPage(path);
  if (support) {
    if (!new URLSearchParams(window.location.search).has('diagnostic')) {
      send({ t: 'pageview', path: support }, true);
    }
    return;
  }
  const attr = attributionFromLocation(window.location.search || '');
  send({ t: 'pageview', path, ...attr });
}

export function trackEvent(
  event: SiteHitEventName,
  extra: { type?: string; ct?: string; path?: string } = {},
): void {
  if (typeof window === 'undefined') return;
  const attr = attributionFromLocation(window.location.search || '');
  send({
    t: 'event',
    event,
    path: extra.path || window.location.pathname || '/',
    type: extra.type,
    ct: extra.ct || attr.ct,
    utm_source: attr.utm_source,
    utm_medium: attr.utm_medium,
    utm_campaign: attr.utm_campaign,
    ref: attr.ref,
  });
}

export function ctFromHref(href: string): string | undefined {
  try {
    const u = new URL(href, typeof window !== 'undefined' ? window.location.origin : 'https://aniccaai.com');
    return u.searchParams.get('ct') || undefined;
  } catch {
    return undefined;
  }
}

// Never infer a product from a caller-controlled campaign or from the page hosting a link.
export function storeAppId(href: string, trusted: boolean): string | undefined {
  if (!trusted || typeof window === 'undefined' || window.location.origin !== 'https://aniccaai.com'
      || new URLSearchParams(window.location.search).has('diagnostic')) return;
  try {
    const url = new URL(href, window.location.origin);
    if (url.origin === window.location.origin && /^\/go\/anicca\/?$/.test(url.pathname)) return '6755129214';
    if (url.origin !== 'https://apps.apple.com') return;
    return url.pathname.match(/^\/(?:[a-z]{2}\/)?app\/(?:[^/]+\/)?id(\d{10})\/?$/)?.[1];
  } catch {
    return;
  }
}

export function isAppStoreLink(href: string): boolean {
  try {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://aniccaai.com';
    const url = new URL(href, origin);
    if (url.origin === 'https://apps.apple.com') return true;
    return (url.origin === origin || url.origin === 'https://aniccaai.com')
      && (url.pathname === '/go/anicca' || url.pathname === '/go/anicca/');
  } catch {
    return false;
  }
}
