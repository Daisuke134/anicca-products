// Preloaded only for the pinned asset scripts. Their checks and writes stay outside the retry.
const originalFetch = globalThis.fetch;
const pinned = /^https:\/\/raw\.githubusercontent\.com\/Daisuke134\/life-manager\/[a-f0-9]{40}\//;
const transient = new Set([408, 429, 500, 502, 503, 504]);

globalThis.fetch = async (url, options) => {
  if (typeof url !== 'string' || !pinned.test(url) || (options?.method ?? 'GET') !== 'GET') {
    return originalFetch(url, options);
  }
  for (let attempt = 1; ; attempt++) {
    const response = await originalFetch(url, options);
    if (!transient.has(response.status) || attempt === 8) return response;
    await response.body?.cancel();
    console.warn('Pinned asset HTTP %d, retry %d/7: %s', response.status, attempt, url);
    await new Promise(done => setTimeout(done, attempt * 15000));
  }
};
