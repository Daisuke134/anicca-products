import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Founder, 2027-01-01: the public page is transparent about the company, and shows nothing about the founder's own affairs or a client.
test("the public page has no founder or client tab", () => {
  const page = readFileSync(new URL("../public/open/index.html", import.meta.url), "utf8");
  assert.doesNotMatch(page, /data-tab="(founder|simulacra)"|シムラクラ|simulacra|成田さん/i);
});
