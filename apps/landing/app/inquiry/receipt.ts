type Browser = Window & {
  gtag?: (command: string, event: string, fields: Record<string, string>) => void;
};

export function inquiryOrigin(hash: string) {
  if (hash === '#twin_enterprise') return 'twin_enterprise';
  return hash === '#gh_main' ? 'gh_main' : hash === '#gh_bench' ? 'gh_bench' : 'unknown';
}

// A saved quote and its email notification have separate outcomes.
export function trackReceipt(browser: Browser, result: { ok?: boolean; stored?: boolean }, offer: string,
                             origin: ReturnType<typeof inquiryOrigin>) {
  if (result.ok !== true || result.stored !== true) return;
  if (!['diagnostic', 'intervention', 'pilot', 'comparison'].includes(offer)) return;
  try {
    browser.gtag?.('event', 'inquiry_stored', {
      inquiry_origin: origin === 'gh_main' || origin === 'gh_bench' || origin === 'twin_enterprise' ? origin : 'unknown',
      inquiry_offer: offer,
      page_location: 'https://aniccaai.com/inquiry',
      page_referrer: '',
    });
  } catch {
    // Analytics must not turn a successful receipt into a retry.
  }
}
