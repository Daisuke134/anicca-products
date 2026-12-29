"""Prepare one free, fictional reflection article for editorial review per JST slot."""
from __future__ import annotations

import argparse
import base64
import datetime as dt
import hashlib
import json
import os
import re
import sys
import time
import unicodedata
import urllib.error
import urllib.request
from pathlib import Path
from zoneinfo import ZoneInfo

JST = ZoneInfo("Asia/Tokyo")
RESEARCH = Path("apps/landing/data/research")
SLOT_PRODUCTS = {1: "ebook-en", 2: "ebook-ja", 4: "ebook-en", 5: "ebook-ja"}
PRODUCTS = {
    "ebook-en": {
        "language": "en", "prefix": "ee", "cta": "Explore The Anicca Reset",
        "credit": "Written by the Anicca editorial team with AI assistance. The example is fictional.",
        "book": "This paid PDF contains 49 short chapters. Chapter five offers a practice for noticing "
                "whether a sensation feels pleasant, unpleasant or neutral before you explain it to yourself.",
    },
    "ebook-ja": {
        "language": "ja", "prefix": "ej", "cta": "『アニッチャ・リセット』の内容を見る",
        "credit": "アニッチャ編集チームがAIを使って作成しました。文中の場面は架空の例です。",
        "book": "全49章の有料PDFです。第5章では、今の感覚が心地よいか、不快か、どちらでもないかを、理由を探す前に確かめます。",
    },
}
MODELS = [
    "nvidia/nemotron-3.5-super-vl:free",
    "google/gemma-4-31b-it:free",
    "google/gemma-4-26b-a4b-it:free",
]
RECENT_TITLES = 20

# AG-9 (Buddhist alignment): every article carries a Buddhist frame
# (anicca + dukkha/clinging) and one primary source, appended
# deterministically by the editors -- never invented by the model.
# Dhammapada 277, trans. Bhikkhu Sujato, CC0 via SuttaCentral.
PRIMARY_SOURCE = {
    "en": ("A primary source: Dhammapada 277",
           "In Buddhism this noticing has a name: anicca, impermanence. "
           "The Dhammapada says, \u201cAll conditions are impermanent\u201d "
           "(Sabbe sankhara anicca). Seeing this clearly loosens clinging "
           "(upadana), the grasping at what cannot stay, and with it dukkha, "
           "the suffering that grasping brings. "
           "Source: [Dhammapada 277 (SuttaCentral)](https://suttacentral.net/dhp277-279/en/sujato).",
           "In Buddhism this noticing has a name: anicca, impermanence. "
           "The Dhammapada says, \u201cAll conditions are impermanent\u201d "
           "(Sabbe sankhara anicca). Seeing this clearly loosens clinging "
           "(upadana), the grasping at what cannot stay, and with it dukkha, "
           "the suffering that grasping brings. "
           "Source: Dhammapada 277 (SuttaCentral)."),
    "ja": ("仏教の一次出典：法句経277偈",
           "仏教では、この気づきを無常（anicca）と呼びます。"
           "法句経277偈は「すべての条件づけられたものは無常である"
           "（Sabbe sa\u1e45kh\u0101r\u0101 anicc\u0101）」と説きます。"
           "移ろうものへしがみつく執着（up\u0101d\u0101na）がゆるむとき、"
           "その執着が連れてくる苦しみ（dukkha）もゆるみます。"
           "出典：[法句経277偈（SuttaCentral）](https://suttacentral.net/dhp277-279/en/sujato)。",
           "仏教では、この気づきを無常（anicca）と呼びます。"
           "法句経277偈は「すべての条件づけられたものは無常である"
           "（Sabbe sa\u1e45kh\u0101r\u0101 anicc\u0101）」と説きます。"
           "移ろうものへしがみつく執着（up\u0101d\u0101na）がゆるむとき、"
           "その執着が連れてくる苦しみ（dukkha）もゆるみます。"
           "出典：法句経277偈（SuttaCentral）。"),
}
AG9_FRAME = (re.compile(r"anicca|無常|impermanence", re.IGNORECASE),
             re.compile(r"dukkha|clinging|執着|苦しみ", re.IGNORECASE))



def article_token(product_id: str, slug: str) -> str:
    # Same publication identifier and encoding as marketing-engine/measure/attribution.py.
    digest = hashlib.sha256(f"{product_id}\0article:{slug}".encode()).digest()
    return PRODUCTS[product_id]["prefix"] + "_" + base64.b32encode(digest).decode().lower()[:20]


def prompt_for(product: dict, recent_titles: list[str]) -> str:
    if product["language"] == "ja":
        task = ("日本語で無常や内省について書く。日常の架空の一場面から、読者が今試せる問いを一つ、"
                "手順と具体例を添えて示す。疑問符を使い、本文は600〜1000字にする。変わらないことや中止も認める。"
                "実名、著者の体験談、効能、商品、運営、リンク、連絡先は書かない。出典は本文に書かない（一次出典は編集側で付与する）。")
    else:
        task = ("Write in English about impermanence or reflection. Use one fictional everyday scene, "
                "one question with a question mark the reader can try now, simple steps and an example. Write 300 to 500 words. "
                "Leave room to stop or notice no change. No real names, personal testimony, promises, "
                "products, business details, links or contact information. Do not add citations; "
                "the editors append the primary source.")
    return (task + '\nReturn only JSON {"title":"...", "body":"..."}. Use plain text paragraphs and '
            '2 to 4 headings starting with ## only. Avoid these prior topics:\n' + "\n".join(recent_titles))


def _parse(content: str) -> dict:
    content = re.sub(r"^```(?:json)?\s*|\s*```$", "", content.strip())
    start, end = content.find("{"), content.rfind("}")
    return json.loads(content[start:end + 1])


def compose(prompt: str) -> dict:
    key = os.environ["OPENROUTER_API_KEY"]
    errors = []
    for _round in range(3):
        for model in MODELS:
            body = json.dumps({"model": model, "messages": [{"role": "user", "content": prompt}],
                               "response_format": {"type": "json_object"}}).encode()
            req = urllib.request.Request(
                "https://openrouter.ai/api/v1/chat/completions", data=body,
                headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json",
                         "HTTP-Referer": "https://aniccaai.com", "X-Title": "aniccaai ebook-articles"})
            try:
                data = json.load(urllib.request.urlopen(req, timeout=240))
                result = _parse(data["choices"][0]["message"]["content"])
                if result.get("title", "").strip() and len(result.get("body", "")) >= 400:
                    print(f"composed with {model}", file=sys.stderr)
                    return result
                errors.append(f"{model}: contract_invalid")
            except urllib.error.HTTPError as e:
                errors.append(f"{model}: HTTP {e.code}")
            except Exception as e:  # noqa: BLE001
                errors.append(f"{model}: {type(e).__name__}")
        time.sleep(30)
    raise RuntimeError("compose_failed: " + "; ".join(errors[-8:]))


UNSAFE = re.compile(
    r"@|://|//|\bwww\.|[\w-]+\.[a-z]{2,}\b|(?:\d[\s()+.-]*){10,}|"
    r"check[ -]?out|operator\b|digital access|payment page|openrouter|capafy|utm_|"
    r"運営|運用担当|決済|販売ページ|購入ページ|マーケティング|[<>\[\]*`|]|^[+-]\s|^\s*-{3,}\s*$",
    re.IGNORECASE | re.MULTILINE,
)


def normalize(text: str) -> str:
    return " ".join(unicodedata.normalize("NFKC", text).casefold().split())


def record_for(product_id: str, slug: str, day: str, draft: dict, titles: list[str]) -> dict:
    title, body = draft["title"].strip(), draft["body"].strip()
    product = PRODUCTS[product_id]
    lang = product["language"]
    if normalize(title) in {normalize(t) for t in titles}:
        raise SystemExit("duplicate_title")
    # Only plain paragraphs and H2 are allowed before appending the one trusted link.
    plain = re.sub(r"^##[ \t]+", "", body, flags=re.MULTILINE)
    text = title + "\n" + plain
    if (not title or len(title.splitlines()) != 1 or "#" in text
            or not 2 <= len(re.findall(r"^##[ \t]+\S", body, re.MULTILINE)) <= 4
            or not re.search(r"[?？]", body)
            or bool(re.search(r"[ぁ-んァ-ン]", body)) != (lang == "ja")
            or UNSAFE.search(unicodedata.normalize("NFKC", text))):
        raise SystemExit("article_gate_blocked")
    token = article_token(product_id, slug)
    url = f"https://aniccaai.com/go/{token}"
    heading, source_md, source_plain = PRIMARY_SOURCE[lang]
    markdown = (f"# {title}\n\n{body}\n\n## {heading}\n\n{source_md}\n\n"
                f"[{product['cta']}]({url})\n\n{product['book']}\n")
    if not all(p.search(markdown) for p in AG9_FRAME) or "suttacentral.net" not in markdown:
        raise SystemExit("ag9_gate_blocked")
    visible = f"{text}\n{heading}\n{source_plain}\n{product['cta']}\n{product['book']}"
    record = {"slug": slug, "title": title, "date": day, "project": "Anicca", "lang": lang,
              "attribution": {"text": product["credit"]}, "n_papers_cited": 1,
              "word_count": len(visible.split()), "markdown": markdown}
    if lang == "ja":
        record["character_count"] = len("".join(visible.split()))
    return record


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--hour", type=int, required=True, choices=SLOT_PRODUCTS)
    ap.add_argument("--product", required=True, choices=PRODUCTS)
    ap.add_argument("--date", required=True, help="JST run date YYYY-MM-DD")
    ap.add_argument("--repo-root", default=".")
    args = ap.parse_args(argv)
    if args.date != dt.datetime.now(JST).date().isoformat() or SLOT_PRODUCTS[args.hour] != args.product:
        raise SystemExit("invalid_run_date_or_slot")
    product_id = args.product
    product = PRODUCTS[product_id]
    slug = f"{product_id}-{args.date}-{args.hour:02d}"
    root = Path(args.repo_root)
    target = root / RESEARCH / f"{slug}.json"
    out = os.environ.get("GITHUB_OUTPUT")
    if target.exists():
        print(json.dumps({"ebook_article_daily": {"state": "already_published", "slug": slug}}))
        return 0
    titles = [json.loads(f.read_text(encoding="utf-8"))["title"]
              for f in sorted(target.parent.glob(f"{product_id}-*.json"))]
    draft = compose(prompt_for(product, titles[-RECENT_TITLES:]))
    record = record_for(product_id, slug, args.date, draft, titles)
    target.parent.mkdir(parents=True, exist_ok=True)
    with target.open("x", encoding="utf-8") as fh:
        fh.write(json.dumps(record, ensure_ascii=False, indent=2) + "\n")
    url = f"https://aniccaai.com/blog/{slug}"
    if out:
        with open(out, "a", encoding="utf-8") as fh:
            fh.write(f"slug={slug}\nurl={url}\npath={target.relative_to(root)}\n")
    print(json.dumps({"ebook_article_daily": {"status": "staged", "slug": slug, "url": url}},
                     ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
