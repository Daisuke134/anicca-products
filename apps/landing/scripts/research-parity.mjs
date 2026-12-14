// anicca#9929. Static files must survive a dashboard-only publish too.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

export const articles = [
  'how-to-stop-seeking-reassurance',
  'how-to-stop-seeking-reassurance-ja',
  'how-to-plan-a-week-of-outfits-from-10-pieces-ja',
  'how-we-score-freelance-jobs-before-applying',
];
export const dashboards = [
  'ontology-graph','token-survival','world-rankings','transparency',
  'twin-dashboard','simulation-explainability','intervention-loop',
];

export function verify(root) {
  const get = path => readFileSync(resolve(root,path));
  const assets = new Set();
  for (const slug of articles) {
    const data = JSON.parse(get('data/research/'+slug+'.json'));
    assert.equal(data.slug,slug);
    const heading = data.markdown.match(/^## (.+)$/m)?.[1].trim();
    const text = get('out/blog/'+slug+'.html').toString()
      .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,'')
      .replace(/<[^>]+>/g,'').replace(/&(?:quot|#34);/g,'"').replace(/&(?:apos|#x27|#39);/g,"'");
    assert(heading && text.includes(heading) && text.length>1500,'Missing article body: '+slug);
    const refs = data.markdown.match(/\/assets\/research\/[a-z0-9_-]+\.svg/g);
    assert(refs?.length,'Missing illustrations: '+slug);
    for (const ref of refs) assets.add(ref);
  }
  for (const asset of assets) {
    const expected = get('public'+asset);
    assert(expected.length && expected.equals(get('out'+asset)), 'Illustration mismatch: '+asset);
  }
  for (const name of dashboards) {
    const snapshot = JSON.parse(get('out/open/'+name+'.json'));
    assert(snapshot && typeof snapshot==='object' && Object.keys(snapshot).length,'Empty /open/'+name);
  }
  return {articles:articles.length, assets:assets.size, dashboards:dashboards.length};
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(verify(process.cwd()));
}
