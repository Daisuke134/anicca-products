// The page uses the original sit illustration and self-hosts the MSE player.
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';

const live = 'out/sit/live/';
const page = live + 'index.html';
const elder = readFileSync('public/sit/index.html', 'utf8').match(/<svg\b[\s\S]*?<\/svg>/)?.[0];
if (!elder) throw new Error('Missing sit illustration');
const html = readFileSync(page, 'utf8').replace('<!-- sit-elder -->', () => elder);
writeFileSync(page, html);
copyFileSync('node_modules/hls.js/dist/hls.light.min.js', live + 'hls.light.min.js');
copyFileSync('node_modules/hls.js/LICENSE', live + 'hls.LICENSE.txt');
