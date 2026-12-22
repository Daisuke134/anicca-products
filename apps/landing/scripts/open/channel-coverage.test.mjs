import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const src = fs.readFileSync(new URL('../../public/open/channel-coverage.js',import.meta.url),'utf8');
const {auditRatio,measure} = vm.runInNewContext(src+'\n;({auditRatio,measure})');
test('audit is dynamic and rejects invalid counts',()=>{
  const value=(a,b)=>auditRatio({fully_connected_surfaces:a,denominator_surfaces:b});
  assert.equal(value(0,24),'0/24 (0%)');
  assert.equal(value(3,8),'3/8 (38%)');
  for(const pair of [[1,0],[null,3],[4,3],[-1,4]]) assert.equal(value(...pair),'—');
});
test('distinguish sample coverage, missing values and observed zero',()=>{
  const read=(n,x)=>measure({sampled_posts:12,metrics:{likes:{posts_with_value:n,sample_sum:x}}},'likes');
  assert.equal(read(6,0).percent,50);
  assert.equal(read(6,0).sum,0);
  assert.equal(read(0,0).sum,null);
  assert.equal(read(13,1).percent,null);
  assert.equal(read(0,null).percent,0);
});

test('include new public platforms and keep unmeasured channels',()=>{
  const labels = vm.runInNewContext(src+'\n;channelLabels')([{platform:'Mastodon'},{platform:'tiktok'}]);
  assert.equal(labels.get('mastodon'),'Mastodon');
  assert.equal(labels.get('tiktok'),'TikTok');
  assert.equal(labels.get('twitch'),'Twitch');
});
