const assert = require('node:assert/strict');

module.exports = function memoryStore(seed) {
  const rows = new Map();
  if (seed) rows.set('counters', { data: seed, etag: '0' });
  let version = 0;
  return {
    async get(key, opts) {
      if (key !== 'counters') assert.equal(opts.consistency, 'strong');
      return this.snapshot(key);
    },
    async getWithMetadata(key, opts) {
      assert.equal(opts.type, 'json');
      assert.equal(opts.consistency, 'strong');
      return structuredClone(rows.get(key) ?? null);
    },
    async setJSON(key, value, opts = {}) {
      const row = rows.get(key);
      if ((opts.onlyIfNew && row) || (opts.onlyIfMatch && opts.onlyIfMatch !== row?.etag)) {
        return { modified: false };
      }
      rows.set(key, { data: structuredClone(value), etag: String(++version) });
      return { modified: true };
    },
    snapshot(key = 'counters') { return structuredClone(rows.get(key)?.data ?? null); },
  };
};
