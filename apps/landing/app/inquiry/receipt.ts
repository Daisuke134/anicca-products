type Browser = {
  location: { hash: string };
  gtag?: (command: string, event: string, fields: Record<string, string>) => void;
};

export function inquiryOrigin(hash: string) {
  return hash === '#gh_main' ? 'gh_main' : hash === '#gh_bench' ? 'gh_bench' : 'unknown';
}

// A saved quote and its email notification have separate outcomes.
export function trackReceipt(browser: Browser, result: { ok?: boolean; stored?: boolean }, offer: string) {
  if (result.ok !== true || result.stored !== true) return;
  if (!['diagnostic', 'intervention', 'pilot', 'comparison'].includes(offer)) return;
  try {
    const hash = browser.location.hash;
    browser.gtag?.('event', 'inquiry_stored', {
      inquiry_origin: inquiryOrigin(hash),
      inquiry_offer: offer,
      page_location: 'https://aniccaai.com/inquiry',
      page_referrer: '',
    });
  } catch {
    // Analytics must not turn a successful receipt into a retry.
  }
}
