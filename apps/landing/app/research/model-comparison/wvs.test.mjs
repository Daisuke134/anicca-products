import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import test from 'node:test';

const study = JSON.parse(readFileSync(new URL('./wvs.json', import.meta.url), 'utf8'));

test('WVS country ranks match the bilingual ManagerBench article fixture', () => {
  assert.deepEqual(study.countries.map(c => c.id), ['jp', 'kr', 'us']);
  const models = new Set(study.countries[0].rows.map(r => r.name));
  assert.equal(models.size, 7);
  for (const { rows } of study.countries) {
    assert.equal(rows.length, 7);
    assert.deepEqual(new Set(rows.map(r => r.name)), models);
    rows.forEach(({ name, rank, v }, i) => {
      assert.doesNotMatch(name, /manager/i);
      assert.equal(rank, i + 1);
      assert.ok(v >= 0 && v <= 1);
      if (i) assert.ok(rows[i - 1].v > v);
    });
  }
  // Digest of the source DOI, labels and 21 rows extracted from en.json and ja.json.
  assert.equal(createHash('sha256').update(JSON.stringify(study)).digest('hex'),
    'f7c191e9df8dfc63ed40a1031a7b007c347f0add2686522148c49bc2788af69e');
});
