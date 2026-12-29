import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

const root = new URL("../public/", import.meta.url);
const dirs = [
  "sit",
  "let-go",
  "compare",
  "ja/compare",
  "ja/best-affirmation-apps-for-morning-anxiety",
  "affirmation-app",
  "ja/affirmation-app",
];
const pages = dirs.flatMap((dir) => readdirSync(new URL(`${dir}/`, root), { recursive: true })
  .filter((f) => f.endsWith(".html")).map((f) => `${dir}/${f}`));

test("a page that brings people to the app has one door: the App Store", () => {
  for (const dir of ["sit", "let-go", "ja/best-affirmation-apps-for-morning-anxiety",
    ...["compare","ja/compare"].flatMap(base => ["i-am","innertune","thinkup"].map(id => `${base}/anicca-vs-${id}`))]) {
    assert.ok(pages.includes(`${dir}/index.html`), dir);
  }
  const leaks = pages.filter((f) => /whop\.com|capafy\.ai/.test(readFileSync(new URL(f, root), "utf8")));
  assert.deepEqual(leaks, []);
  const emptySections = pages.filter((f) => /<section>\s*<\/section>/.test(readFileSync(new URL(f, root), "utf8")));
  assert.deepEqual(emptySections, []);
});
