// One terminal event per eligible document view. No visitor or session state.
export function watchArticleEnd(marker: HTMLElement, slug: string) {
  const path = '/blog/' + slug;
  const url = 'https://aniccaai.com' + path;
  if (window !== window.top || window.location.href !== url || navigator.webdriver ||
      document.visibilityState !== 'visible' || window.scrollY !== 0) return;

  let active = false;
  let lastY = 0;
  const frame = window.requestAnimationFrame(() => {
    active = window.scrollY === 0 && document.visibilityState === 'visible' &&
      marker.getBoundingClientRect().top > window.innerHeight;
  });
  function finish(type: 'end' | 'exit') {
    if (!active) return;
    active = false;
    void fetch('/.netlify/functions/hit', {
      method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: true,
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({t:'event', event:'blog_end', path, type}),
    }).catch(() => {});
  }
  function scroll() {
    if (!active || document.visibilityState !== 'visible') return;
    const y = window.scrollY;
    const top = marker.getBoundingClientRect().top;
    if (y > lastY && top >= 0 && top < window.innerHeight) finish('end');
    lastY = y;
  }
  function stop() {
    window.cancelAnimationFrame(frame);
    window.removeEventListener('scroll', scroll);
    window.removeEventListener('pagehide', stop);
    finish('exit');
  }
  window.addEventListener('scroll', scroll, {passive: true});
  window.addEventListener('pagehide', stop);
  return stop;
}
