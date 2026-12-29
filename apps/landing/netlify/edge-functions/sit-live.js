// A shared, on-demand HLS window over the recorded sit. Publish only full fragments.
const step = 5120;
const perRound = 15;

export default function live(request) {
  const match = /^\/sit\/live\/(ja|en)\.m3u8$/.exec(new URL(request.url).pathname);
  if (!match) return new Response(null, { status: 404 });
  if (!['GET', 'HEAD'].includes(request.method)) {
    return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
  }
  const root = '/sit/live/' + match[1] + '/';
  const end = Math.floor(Date.now() / step);
  const first = end - 6;
  const lines = [
    '#EXTM3U', '#EXT-X-VERSION:7', '#EXT-X-TARGETDURATION:6',
    '#EXT-X-MEDIA-SEQUENCE:' + first,
    '#EXT-X-DISCONTINUITY-SEQUENCE:' + Math.floor(first / perRound),
    '#EXT-X-MAP:URI="' + root + 'init.mp4"',
  ];
  for (let i = first; i < end; i++) {
    const part = i % perRound;
    if (part === 0 && i !== first) lines.push('#EXT-X-DISCONTINUITY');
    lines.push('#EXT-X-PROGRAM-DATE-TIME:' + new Date(i * step).toISOString(),
      '#EXTINF:5.120,', root + part + '.m4s');
  }
  return new Response(request.method === 'HEAD' ? null : lines.join('\n') + '\n', {
    headers: { 'Content-Type': 'application/vnd.apple.mpegurl', 'Cache-Control': 'no-store' }
  });
}
