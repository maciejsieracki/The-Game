"""Distribution table: mean count per 1000 land hexes. Usage: tabela.py web-sweep.json port-sweep.json"""
import collections, json, sys
web = json.load(open(sys.argv[1]))['cases']
port = json.load(open(sys.argv[2]))
KINDS = ['miedz', 'zelazo', 'cyna', 'zloto', 'sol', 'glina', 'zloze_gliny', 'konie', 'zloze_konia']
HEAD = ['miedź', 'żelazo', 'cyna', 'złoto', 'sól', 'glina pole', 'glina nakładka', 'konie pole', 'konie nakładka']
# Malenki and Mały only, two seeds per size that exist at every density (paired comparison).
PAIRED = {20011, 333667, 20029, 444421}
def table(cases):
    acc = collections.defaultdict(list)
    for c in cases:
        s = c['stats']
        n = collections.Counter()
        for src in ('field', 'overlay'):
            for k, v in s[src].items():
                n[k.split('@')[0]] += v
        assert set(n) <= set(KINDS), n
        row = [1000 * n[k] / s['land'] for k in KINDS]
        if c['seed'] in PAIRED:
            acc[c['typ'], c['resources']].append(row)
        if c['resources'] == 'medium':
            acc[c['typ'], 'medium, wszystkie'].append(row)
    return {k: (len(v), [sum(x) / len(v) for x in zip(*v)]) for k, v in acc.items()}
w, p = table(web), table(port)
print('| Świat | Zasoby (map) | strona | ' + ' | '.join(HEAD) + ' |')
print('|---' * (3 + len(HEAD)) + '|')
PL = {'low': 'Mało', 'medium': 'Normalnie', 'high': 'Dużo', 'medium, wszystkie': 'Normalnie, wszystkie'}
for typ in ['kontynenty', 'pangea', 'wyspy', 'ziemia']:
    for r in PL:
        n, a = w[typ, r]
        m, b = p[typ, r]
        assert n == m
        if a == b:
            print(f'| {typ} | {PL[r]} ({n}) | web = port | ' + ' | '.join(f'{x:.1f}' for x in a) + ' |')
        else:
            for side, vals in (('web', a), ('port', b)):
                print(f'| {typ} | {PL[r]} ({n}) | {side} | ' + ' | '.join(f'{x:.1f}' for x in vals) + ' |')
for label, cases in (('web', web), ('port', port)):
    print(label, 'maps', len(cases), 'onWater', sum(c['stats']['onWater'] for c in cases),
          'offRule', dict(sum((collections.Counter(c['stats']['offRule']) for c in cases), collections.Counter())),
          'coverage', dict(sum((collections.Counter(c['stats']['coverage']) for c in cases), collections.Counter())),
          'eras', dict(sum((collections.Counter(c['stats']['eras']) for c in cases), collections.Counter())))
    t = collections.defaultdict(collections.Counter)
    for c in cases:
        for src in ('field', 'overlay'):
            for k, v in c['stats'][src].items():
                a, b = k.split('@'); t[src + ' ' + a][b] += v
    for k in sorted(t): print('  ', k, dict(t[k].most_common()))
