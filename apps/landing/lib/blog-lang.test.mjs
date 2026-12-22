import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const helper = readFileSync(join(ROOT, "lib", "blog-posts.ts"), "utf8");
const renderer = readFileSync(join(ROOT, "app", "blog", "[slug]", "page.tsx"), "utf8");

test("detectBlogLang checks the explicit stored language before any script detection", () => {
  // 明示言語優先: the KNOWN_BLOG_LANGS membership check must run before the
  // title-script fallback, so a stored code is never overridden by the title.
  const fnStart = helper.indexOf("export function detectBlogLang");
  assert.ok(fnStart >= 0, "detectBlogLang exists");
  const body = helper.slice(fnStart, fnStart + 600);
  assert.ok(
    body.indexOf("KNOWN_BLOG_LANGS.has(rawLang)") < body.indexOf("[\\u3040-\\u30ff\\u4e00-\\u9fff]"),
    "stored lang wins over title script",
  );
});

test("the article renderer resolves language via detectBlogLang, never a hard en fallback", () => {
  assert.equal(renderer.includes('post.lang === "ja"'), false, "no direct post.lang fallback remains");
  assert.ok(renderer.includes("detectBlogLang(post.lang, post.title)"), "renderer uses detectBlogLang");
  assert.ok(
    renderer.includes('<article lang={ownLang === "ja" ? "ja" : "en"}'),
    "article element uses the detected language",
  );
});

test("article lengths omit unrecorded counts and keep the localized units", async () => {
  const { compiled } = await import("../test/helpers/render-module.mjs");
  const { blogReadingLength } = await import(compiled(join(ROOT, "lib", "blog-posts.ts")));
  assert.equal(blogReadingLength("en", {}), null);
  assert.equal(blogReadingLength("ja", {}), null);
  assert.equal(blogReadingLength("en", { character_count: 42 }), null);
  assert.equal(blogReadingLength("en", { word_count: -1 }), null);
  assert.equal(blogReadingLength("en", { word_count: 42 }), "42 words");
  assert.equal(blogReadingLength("ja", { character_count: 81, word_count: 42 }), "81 文字");
  assert.equal(blogReadingLength("ja", { word_count: 42 }), "42 文字");
});
