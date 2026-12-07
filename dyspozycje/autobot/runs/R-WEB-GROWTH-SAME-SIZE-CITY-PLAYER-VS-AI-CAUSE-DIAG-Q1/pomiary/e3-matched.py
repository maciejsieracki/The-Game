import json, gzip, sys, statistics as st, collections
D = sys.argv[1]
SEEDS = ['42', '7', '123', '4242']
def kind(c):
    return c.get('ownerKind') or ('gracz' if c['ownerId'] == 0 else 'ai')
rows = []
for seed in SEEDS:
    r = json.load(gzip.open(f'{D}/run-egipt-{seed}-normalny.json.gz'))
    lt = None
    for s in r['perTurn']:
        if not any(kind(c) == 'gracz' for c in s['dump']['cities']) and lt is None:
            lt = s['turn']
    for s in r['perTurn']:
        t = s['turn']
        if t < 5 or (lt is not None and t >= lt):
            continue
        for c in s['dump']['cities']:
            if c.get('wzrostProcent') is None or c.get('population') is None:
                continue
            rows.append(dict(seed=seed, t=t, k=kind(c), pop=c['population'], w=c['wzrostProcent'],
                             racja=c.get('poziomRacji'), nak=c.get('nakarmione') is True,
                             mag=c.get('magazynZywnosci') or 0, adm=c.get('administrator') is True,
                             owner=c['ownerId'], wu=c.get('wzrostUlamkowy')))
ai = collections.defaultdict(list)
for x in rows:
    if x['k'] == 'ai' and x['racja'] is not None:
        ai[(x['pop'], x['racja'])].append(x['w'])
print('player rows, matched vs AI on identical (pop, racja):')
diffs = []
for x in rows:
    if x['k'] != 'gracz' or x['racja'] is None:
        continue
    m = ai.get((x['pop'], x['racja']))
    if m:
        diffs.append((x['seed'], x['t'], x['pop'], x['racja'], x['w'], round(st.mean(m), 2), len(m)))
    else:
        diffs.append((x['seed'], x['t'], x['pop'], x['racja'], x['w'], None, 0))
for d in diffs:
    print(d)
ok = [d for d in diffs if d[5] is not None]
if ok:
    print('matched n', len(ok), 'mean gap (AI - gracz) pp', round(st.mean(d[5] - d[4] for d in ok), 2))
print('player nakarmione per row: all true=', all(x['nak'] for x in rows if x['k'] == 'gracz'))
print('player growth values by turn:')
for x in rows:
    if x['k'] == 'gracz':
        print(x['seed'], 'T%d' % x['t'], 'pop', x['pop'], 'racja', x['racja'], 'wzr', x['w'], 'ulamek', x['wu'], 'mag', x['mag'])
