"""Read the two rendered comparison pages and their public aggregates."""
from html.parser import HTMLParser
import json
from pathlib import Path
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[2] / 'apps/landing'
PUBLIC = ROOT / 'public/research'
EMAIL = PUBLIC / 'model-comparison.json'
PERSONAL = PUBLIC / 'psych101-second.json'
THIRD = PUBLIC / 'psych101-third.json'
GROUP = PUBLIC / 'group-history.json'
VICENS = PUBLIC / 'vicens-transfer.json'
STUDY = ROOT / 'app/research/model-comparison/wvs.json'
COUNTRIES = {row['id']:row for row in json.loads(STUDY.read_bytes())['countries']}


def vicens_sections(lang):
    """Keep each interval and score pair attached to its own denominator."""
    report = json.loads(VICENS.read_bytes())
    ja = lang == 'ja'
    keys = ('all', 'equal', 'unequal', 'complete', 'equal_complete')
    labels = (('全体', '同額', '異なる額', '全員の初期資金記録あり', '同額・全員の初期資金記録あり') if ja else
              ('All teams', 'Equal funds', 'Unequal funds', 'Starting funds recorded for all', 'Equal, starting funds recorded for all'))
    rules = (('開発用の遷移規則', '本人の選択頻度', '3択を均等に予測', '常に2を予測', '直前の金額を反復') if ja else
             ('Prior transition rule', 'Personal frequency', 'Uniform probabilities',
              'Always predict 2', 'Repeat last amount'))
    chart = ['Vicens et al. (2018)', 'CC BY-SA 4.0',
             '開発用の12組' if ja else '12 development teams',
             '95%区間' if ja else '95% interval',
             'マイナスなら誤差が減っています' if ja else 'Negative values mean less error']
    sections = {'vicens-transfer': chart}

    def fixed(v):
        return f'{v:.5f}'.replace('-', '−')

    for key, label in zip(keys, labels):
        row = report[key]
        b = row['brier']
        manager = row['manager']
        lo, hi = map(fixed, manager['ci95'])
        name = label + ' · ' + str(row['groups']) + ('組' if ja else ' teams')
        chart.append(f"{name}{fixed(manager['delta'])}[{lo},{hi}]")
        table = [
            name + ' · ' + str(row['n']) + ('件' if ja else ' predictions'),
            'Brier本人のみ仲間も含む' if ja else 'Brier Own only With peers',
            'Manager v2 cand1' + fixed(b['manager_own']) + fixed(b['manager_peers']),
            'Qwen3 4B Q4' + fixed(b['base_own']) + fixed(b['base_peers']),
        ]
        for method, title in zip(('transition','frequency','uniform','equal','repeat'), rules):
            table.append(title + fixed(b[method]))
        sections['vicens-' + key] = table
    return sections


def expected(lang):
    study = json.loads(PERSONAL.read_bytes())
    n = study['n']
    rules = (['遷移規則','直前の選択を反復','最も多い選択'] if lang == 'ja'
             else ['Transition rule','Repeat last choice','Most frequent choice'])
    labels = dict(zip(['transition','repeat','mode'],rules))
    labels.update({k:study[k] for k in ('candidate','reference')})
    personal = [f'{labels[k]}{v}/{n}{v/n:.1%}' for k,v in study['hits'].items()]
    personal += [f'{labels[k]}{v/n:.1%}{v}/{n}' for k,v in study['changed'].items()]
    personal.append('第2標本ではManagerが16件多く正解し、第3標本ではQwenが7件多く正解しました。'
                    if lang == 'ja' else 'Manager got 16 more predictions right in Sample 2. Qwen got 7 more right in Sample 3.')
    third = json.loads(THIRD.read_bytes())
    names = dict(zip(['transition','repeat','mode'],rules))
    names.update(manager=study['candidate'], base=study['reference'],
                 manager_routed='Manager＋遷移規則' if lang=='ja' else 'Manager + fallback',
                 base_routed='Qwen＋遷移規則' if lang=='ja' else 'Qwen + fallback')
    def cell(row, key):
        return f"{row[key]/row['n']:.1%}{row[key]}/{row['n']}"
    replication = [name + cell(third['all'],key) + cell(third['balanced'],key)
                   for key,name in names.items()]
    email = []
    for row in json.loads(EMAIL.read_bytes())['results']:
        name = row['model']
        if name == 'Random':
            name = '無作為の一例' if lang == 'ja' else 'One random draw'
        email.append(f"{name}{row['score']:.1%}")
    sections = {'personal':personal, 'email':email, 'opinion':['世界価値観調査' if lang=='ja' else 'World Values Survey']}
    sections['personal-third'] = replication
    group = json.loads(GROUP.read_bytes())
    scores = group['brier']
    def pair(key):
        return f"{scores[key+'_own']:.4f}{scores[key+'_peers']:.4f}"

    letters, digit = ('記号6通りの平均', '数字で1回') if lang == 'ja' else ('6 letter mappings', 'One digit')
    sections['group-history'] = [
        '対照群の開発用データ' if lang == 'ja' else 'control groups for development',
        '本人のみ仲間も含む' if lang == 'ja' else 'Own only With peers',
        (f"{group['groups']}組中{group['improved']}組" if lang == 'ja'
         else f"{group['improved']} of {group['groups']} teams"),
        f"{group['delta']:.5f}".replace('-', '−'),
        'Manager v2' + letters + pair('letter_manager'),
        'Manager v2' + digit + pair('digit_manager'),
        'Qwen3 4B' + letters + pair('letter_base'),
        'Qwen3 4B' + digit + pair('digit_base'),
        *[f"{scores[key]:.4f}" for key in ('transition','frequency','uniform')],
    ]
    sections.update(vicens_sections(lang))
    for key,country in COUNTRIES.items():
        sections[key] = [country[lang]] + [
            f"{r['rank']}{r['name']}{r['v']:.4f}" for r in country['rows']]
    return sections


class Page(HTMLParser):
    """Read content inside main. Embedded Next.js payloads cannot satisfy checks."""
    def __init__(self):
        super().__init__()
        self.skip_text = False
        self.languages = []
        self.inside = False
        self.active = []
        self.blocks = {}

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag in ("script","style"):
            self.skip_text = True
        if tag == 'main':
            self.inside = True
            self.languages.append(a.get('lang'))
        if self.inside and tag in ('section','table'):
            key = a.get('id')
            if key and key in self.blocks:
                raise ValueError(f'Duplicate block {key}')
            self.active.append(key or (self.active[-1] if self.active else None))
            if key:
                self.blocks[key] = []

    def handle_endtag(self, tag):
        if tag in ("script","style"):
            self.skip_text = False
        if self.inside and tag in ('section','table') and self.active:
            self.active.pop()
        if tag == 'main':
            self.inside = False

    def handle_data(self, data):
        if self.inside and self.active and self.active[-1] and not self.skip_text:
            self.blocks[self.active[-1]].extend(data.split())


def check_page(html, lang):
    page = Page()
    page.feed(html)
    page.close()
    if page.languages != [lang]:
        raise ValueError(f'Wrong or missing comparison locale {lang}')
    for key, tokens in expected(lang).items():
        text = ''.join(page.blocks.get(key, []))
        for token in tokens:
            if ''.join(token.split()) not in text:
                raise ValueError(f'Missing {lang}/{key} comparison value {token}')


def check_data(path, content):
    if json.loads(content) != json.loads(path.read_bytes()):
        raise ValueError(f'Different production aggregate {path.name}')


def fetch(name):
    req = Request('https://aniccaai.com/research/'+name,headers={'Cache-Control':'no-cache'})
    with urlopen(req,timeout=20) as response:
        return response.read()


if __name__ == '__main__':
    for path in (PERSONAL, THIRD, GROUP, VICENS, EMAIL):
        check_data(path,fetch(path.name))
    for lang, suffix in [('en',''),('ja','/ja')]:
        check_page(fetch('model-comparison'+suffix).decode(),lang)
        print(f'Verified {lang} predictions, interventions, and survey comparisons')
