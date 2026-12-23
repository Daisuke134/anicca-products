const game = require('./_lib/let-go.js');

async function letGoDownloadHandler(event, dependencies = {}) {
  const headers = { 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' };
  const error = (statusCode) => ({ statusCode, headers, body: 'download unavailable' });
  if (event.httpMethod !== 'GET') return error(405);
  const id = event.queryStringParameters?.session_id;
  if (typeof id !== 'string' || !/^cs_(live|test)_[a-zA-Z0-9_]{1,240}$/.test(id)) return error(400);
  const key = (dependencies.env || process.env).STRIPE_SECRET_KEY;
  if (!key) return error(500);
  const live = /^(sk|rk)_live_/.test(key);
  if (live !== id.startsWith('cs_live_')) return error(403);
  const retrieveSession = dependencies.retrieveSession || (async (sessionId) => {
    const response = await fetch('https://api.stripe.com/v1/checkout/sessions/' + sessionId, {
      headers: { Authorization: 'Bearer ' + key },
    });
    if (response.status === 404) return null;
    if (!response.ok) throw new Error('session unavailable');
    return response.json();
  });
  let session;
  try {
    session = await retrieveSession(id);
  } catch {
    return error(502);
  }
  if (session?.id !== id || session.livemode !== live || session.mode !== 'payment'
    || session.status !== 'complete' || session.payment_status !== 'paid'
    || session.currency !== game.currency || session.amount_total !== game.amount
    || session.metadata?.product !== game.product || session.metadata?.sku !== game.sku) return error(403);

  const zip = await game.readArchive(event, dependencies);
  if (!zip) return error(503);
  return {
    statusCode: 200, isBase64Encoded: true, body: zip.toString('base64'),
    headers: { ...headers, 'Content-Type': 'application/zip',
      'Content-Disposition': 'attachment; filename="' + game.filename + '"' },
  };
}

exports.letGoDownloadHandler = letGoDownloadHandler;
exports.handler = (event) => letGoDownloadHandler(event);
