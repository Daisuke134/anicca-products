import assert from "node:assert/strict";
import test from "node:test";
import { detectBlogLang, KNOWN_BLOG_LANGS } from "./blog-posts.ts";

test("explicit stored language always wins over title script", () => {
  // 明示言語優先: a stored code is never overridden by the title's script.
  assert.equal(detectBlogLang("en", "日本語のタイトル"), "en");
  assert.equal(detectBlogLang("ja", "An English title"), "ja");
  for (const code of KNOWN_BLOG_LANGS) {
    assert.equal(detectBlogLang(code, "mixed タイトル title"), code);
  }
});

test("missing or unknown stored language falls back to title script detection", () => {
  assert.equal(detectBlogLang(undefined, "日本語のタイトル"), "ja");
  assert.equal(detectBlogLang(undefined, "An English title"), "en");
  assert.equal(detectBlogLang("xx-unknown", "日本語のタイトル"), "ja");
  assert.equal(detectBlogLang("", "An English title"), "en");
});
