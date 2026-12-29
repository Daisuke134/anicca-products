"""Offline checks with fictional examples. No credentials or model access."""
import datetime as dt
import json
import os
import re
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import ebook_article_daily as daily


class ArticleTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        self.output = self.root / "output"
        env = patch.dict(os.environ, {"GITHUB_OUTPUT": str(self.output)})
        env.start()
        self.addCleanup(env.stop)
        model = patch.object(daily, "compose")
        self.compose = model.start()
        self.addCleanup(model.stop)
        self.today = dt.datetime.now(daily.JST).date().isoformat()
        self.en = {"title": "A page by the window", "body":
                   "## A quiet morning\n\nImagine a book by the window. What do you notice?\n\n"
                   "## Try one line\n\nWrite down one detail, such as the shadow on the page."}
        self.compose.return_value = self.en

    def generate(self, hour=1, product="ebook-en", day=None):
        return daily.main(["--hour", str(hour), "--product", product, "--date", day or self.today,
                           "--repo-root", str(self.root)])

    def test_only_free_models_and_no_checkout_in_prompt(self):
        self.assertTrue(daily.MODELS)
        self.assertTrue(all(m.endswith(":free") for m in daily.MODELS))
        for product in daily.PRODUCTS.values():
            self.assertNotIn("checkout", daily.prompt_for(product, []).lower())

    def test_tokens_match_reviewed_examples(self):
        self.assertEqual(daily.article_token("ebook-ja", "ebook-ja-2026-12-17-02"), "ej_5joqufxxcelouyz7i3zi")
        self.assertEqual(daily.article_token("ebook-en", "ebook-en-2026-12-22-01"), "ee_sfyjaptusaxuuatu566x")

    def test_wrong_slot_or_date_never_calls_model(self):
        for hour, product, day in [(1, "ebook-ja", None), (3, "ebook-en", None),
                                   (5, "ebook-en", None), (2, "ebook-ja", "2000-01-01")]:
            with self.subTest(hour=hour), self.assertRaises(SystemExit):
                self.generate(hour, product, day)
        self.compose.assert_not_called()

    def test_bilingual_output_and_repeat(self):
        ja = {"title": "窓辺の一冊", "body": "## 窓辺で\n\n本の上に何が見えますか？\n\n## 一行だけ\n\n例えば、紙に落ちた影を書きます。"}
        for hour, lang, draft, chapter in [(4, "en", self.en, "Chapter five"), (5, "ja", ja, "第5章")]:
            product = "ebook-" + lang
            slug = f"{product}-{self.today}-{hour:02d}"
            self.compose.return_value = draft
            self.assertEqual(self.generate(hour, product), 0)
            path = daily.RESEARCH / (slug + ".json")
            self.assertIn(f"slug={slug}\n", self.output.read_text())
            self.assertIn(f"path={path}\n", self.output.read_text())
            article = json.loads((self.root / path).read_text())
            self.assertEqual((article["lang"], article["project"]), (lang, "Anicca"))
            self.assertIn("AI", article["attribution"]["text"])
            md = article["markdown"]
            self.assertIn(chapter, md)
            self.assertIn("paid PDF" if lang == "en" else "有料PDF", md)
            self.assertEqual(md.count("https://"), 2)
            self.assertIn("suttacentral.net/dhp277-279", md)
            self.assertEqual(article["n_papers_cited"], 1)
            self.assertIn("anicca", md.lower())
            self.assertIn("dukkha", md.lower())
            self.assertIn("https://aniccaai.com/go/" + daily.article_token(product, slug), md)
            visible = re.sub(r"(?m)^#+ |\[|\]\(https://[^)]+\)", "", md)
            if lang == "ja":
                self.assertEqual(article["character_count"], len("".join(visible.split())))
            else:
                self.assertEqual(article["word_count"], len(visible.split()))
            self.output.unlink()
            self.assertEqual(self.generate(hour, product), 0)
            self.assertFalse(self.output.exists())
        self.assertEqual(self.compose.call_count, 2)

    def test_untrusted_text_and_repeated_titles_never_saved(self):
        for text in ("https://example.org", "reader@example.org", "[read](/visit)", "www.example.org",
                     "---", "owned checkout page", "運営者", "123-4567-8901", "03-1234-5678", "運用担当", "owned check-out", "<img src=x>", "## Offer\n# Another title"):
            self.compose.return_value = dict(self.en, body=self.en["body"] + "\n" + text)
            with self.subTest(text=text), self.assertRaises(SystemExit):
                self.generate()
        self.assertFalse(self.output.exists())
        self.assertFalse(list(self.root.rglob("*.json")))
        directory = self.root / daily.RESEARCH
        directory.mkdir(parents=True, exist_ok=True)
        (directory / "ebook-en-earlier.json").write_text(json.dumps({"title": "A PAGE  by the window"}))
        self.compose.return_value = self.en
        with self.assertRaises(SystemExit):
            self.generate()
        self.assertFalse(self.output.exists())


if __name__ == "__main__":
    unittest.main()
