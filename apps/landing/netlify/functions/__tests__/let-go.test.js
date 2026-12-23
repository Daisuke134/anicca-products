const test = require('node:test');
const assert = require('node:assert/strict');
const { checkoutHandler } = require('../checkout.js');
const env = { STRIPE_SECRET_KEY: 'sk_live_fixture' };
const zip = Buffer.from('PK\x03\x04fixture');
const metadata = { product: 'let_go_offline', sku: 'let-go-offline-v1' };
const id = 'cs_live_fixture';
const paid = { id, metadata, mode: 'payment', status: 'complete', payment_status: 'paid',
  livemode: true, amount_total: 500, currency: 'jpy' };
const get = { httpMethod: 'GET', queryStringParameters: { session_id: id } };
const post = { httpMethod: 'POST', body: JSON.stringify({ product: metadata.product, lang: 'jp', unit_amount: 1 }) };
function blobs(bytes) {
  return { env, connectLambda() {}, getStore(name) {
    assert.equal(name, 'let-go-products');
    return { async get(key, options) {
      assert.equal(key, 'let-go-offline-v1.zip');
      assert.equal(options.type, 'arrayBuffer');
      return bytes;
    }};
  }};
}

test('checkout requires available game ZIP before contacting Stripe and pins offer', async () => {
  let params;
  const fetchImpl = async (_, options) => {
    params = new URLSearchParams(options.body);
    return { ok: true, json: async () => ({ url: 'https://checkout.stripe.com/example' }) };
  };
  for (const bytes of [null, Buffer.from('bad')]) {
    assert.equal((await checkoutHandler(post, { ...blobs(bytes), fetchImpl })).statusCode, 503);
    assert.equal(params, undefined);
  }
  const result = await checkoutHandler(post, { ...blobs(zip), fetchImpl });
  assert.equal(JSON.parse(result.body).url, 'https://checkout.stripe.com/example');
  assert.equal(params.get('payment_method_types[0]'), 'card');
  assert.equal(params.get('mode'), 'payment');
  assert.equal(params.get('line_items[0][price_data][currency]'), 'jpy');
  assert.equal(params.get('line_items[0][price_data][unit_amount]'), '500');
  assert.equal(params.get('metadata[product]'), metadata.product);
  assert.equal(params.get('metadata[sku]'), metadata.sku);
  assert.equal(params.get('success_url'), 'https://aniccaai.com/let-go/?success=1&session_id={CHECKOUT_SESSION_ID}');
  assert.equal(params.get('cancel_url'), 'https://aniccaai.com/let-go/?cancel=1');
});

test('only matching paid live game orders receive the private archive', async () => {
  const { letGoDownloadHandler } = require('../let-go-download.js');
  for (const patch of [{ id: 'other' }, { payment_status: 'unpaid' }, { status: 'open' },
    { livemode: false }, { currency: 'usd' }, { mode: 'subscription' }, { amount_total: 501 },
    { metadata: { ...metadata, sku: 'other' } }, { metadata: { ...metadata, product: 'ebook' } }]) {
    const response = await letGoDownloadHandler(get, { env, retrieveSession: async () => ({ ...paid, ...patch }) });
    assert.equal(response.statusCode, 403);
  }
  const result = await letGoDownloadHandler(get, { ...blobs(zip), retrieveSession: async () => paid });
  assert.equal(result.statusCode, 200);
  assert.equal(result.isBase64Encoded, true);
  assert.equal(result.headers['Cache-Control'], 'private, no-store');
  assert.deepEqual(Buffer.from(result.body, 'base64'), zip);
});
