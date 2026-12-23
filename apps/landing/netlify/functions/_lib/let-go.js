const product = 'let_go_offline';
const sku = 'let-go-offline-v1';
const amount = 500;
const currency = 'jpy';
const filename = sku + '.zip';

async function readArchive(event, dependencies) {
  try {
    const { connectLambda, getStore } = dependencies.getStore ? dependencies : require('@netlify/blobs');
    connectLambda(event);
    const bytes = await getStore('let-go-products').get(filename, { type: 'arrayBuffer' });
    if (!bytes || bytes.byteLength > 4_490_000) return null; // base64 must fit the 6 MB response
    const zip = Buffer.from(bytes);
    return zip.length >= 4 && zip.readUInt32LE(0) === 0x04034b50 ? zip : null;
  } catch {
    return null;
  }
}

module.exports = { product, sku, amount, currency, filename, readArchive };
