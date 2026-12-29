import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

// The free AI monk sample and the free clip map led readers of the Buddhist pages away from the app.
const root = new URL("..", import.meta.url).pathname;
const gone = /href\s*=\s*["'`][^"'`]*(?:ai-monk-database-free-sample|capafy\.ai\/agent\/7095835081)|Free Clip Map/;
const pages = (dir) => readdirSync(join(root, dir), { recursive: true })
  .filter((f) => /\.(html|tsx|mjs)$/.test(f) && !f.includes("node_modules") && !/\.test\.mjs$/.test(f))
  .map((f) => join(dir, f));

test("no page offers the free sample or the free clip map", () => {
  const files = ["app", "components", "public", "scripts"].flatMap(pages);
  assert.ok(files.length > 100);
  assert.deepEqual(files.filter((f) => gone.test(readFileSync(join(root, f), "utf8"))), []);
});
