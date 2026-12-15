"""Negative cases for the production comparison readback."""
import unittest
import comparison as c


class Comparison(unittest.TestCase):
    def setUp(self):
        self.pages = {}
        for lang in ('ja','en'):
            body = [f'<main lang="{lang}">']
            for section, rows in c.expected(lang).items():
                tag = 'table' if section in c.COUNTRIES else 'section'
                body.append(f'<{tag} id="{section}">')
                for text in rows:
                    body.append(f'<p>{text}</p>')
                body.append(f'</{tag}>')
            body.append('</main>')
            self.pages[lang] = ''.join(body)

    def test_both_locales(self):
        for lang, html in self.pages.items():
            c.check_page(html,lang)

    def test_reject_old_or_misleading_html(self):
        ja = self.pages['ja']
        for name, bad in [
            ('language', self.pages['en']),
            ('placeholder', ja.replace('id="personal"','id="pending"')),
            ('stale', ja.replace('42.4%', '<script>42.4%</script>')),
            ('country', ja.replace('id="jp"', 'id="kr"')),
            ('swapped', ja.replace('Manager v2 cand1','Qwen3 4B Q4')),
            ('reversed', ja.replace('354/500','126/500')),
            ('stale survey', ja.replace('0.8608','0.8609')),
            ('stale intervention', ja.replace('15.6%', '15.7%')),
        ]:
            with self.subTest(name=name), self.assertRaises(ValueError):
                c.check_page(bad,'ja')

    def test_refuse_missing_replication(self):
        for lang, html in self.pages.items():
            with self.subTest(lang=lang), self.assertRaises(ValueError):
                c.check_page(html.replace('id="personal-third"', 'id="old"'), lang)

    def test_stale_aggregate(self):
        with self.assertRaises(ValueError):
            c.check_data(c.EMAIL, b'{"status":"pending"}')

    def test_group_history_is_required_and_paired(self):
        for lang, html in self.pages.items():
            for bad in (
                html.replace('id="group-history"', 'id="obsolete"'),
                html.replace('0.6711', '__swap__').replace('0.6786', '0.6711').replace('__swap__', '0.6786'),
                html.replace('0.5410', '<script>0.5410</script>'),
                html.replace('0.8874', '0.8873'),
                html.replace('Manager v2記号', 'Qwen3 4B記号').replace('Manager v26 letter', 'Qwen3 4B6 letter'),
                html.replace('本人のみ','本人不明').replace('Own only','Unknown only'),
                html.replace('−0.00757','+0.00757'),
                html.replace('対照群の開発用データ','試験').replace('control groups for development','sample'),
            ):
                with self.subTest(lang=lang), self.assertRaises(ValueError):
                    c.check_page(bad,lang)

    def test_transfer_is_a_separate_comparison(self):
        for lang, html in self.pages.items():
            with self.subTest(lang=lang), self.assertRaises(ValueError):
                c.check_page(html.replace('id="vicens-transfer"', 'id="old"'), lang)

    def test_transfer_requires_all_paired_scores_controls_and_intervals(self):
        for lang, html in self.pages.items():
            tokens = c.expected(lang)
            for key in ('transfer', 'all', 'equal', 'unequal', 'complete', 'equal_complete'):
                name = 'vicens-' + key
                for item in tokens[name]:
                    with self.subTest(lang=lang, row=item), self.assertRaises(ValueError):
                        c.check_page(html.replace(f'<p>{item}</p>', f'<script>{item}</script>'), lang)
                with self.subTest(lang=lang, interval=key), self.assertRaises(ValueError):
                    c.check_page(html.replace('id="'+name+'"', 'id="unrelated"'), lang)
