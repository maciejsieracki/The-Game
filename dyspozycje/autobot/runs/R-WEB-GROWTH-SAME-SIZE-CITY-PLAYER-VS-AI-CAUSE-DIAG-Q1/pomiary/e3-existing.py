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
                             cs=bool(c.get('startCityState'))))
def bucket(p):
    return '2-4' if 2 <= p <= 4 else ('5+' if p >= 5 else '1')
print('seeds', SEEDS, 'rows', len(rows))
print('kind | bucket | n | mean wzr% | mean racja | nakarm share | mag>0 share | adm share')
groups = collections.defaultdict(list)
for x in rows:
    if x['k'] in ('gracz', 'ai'):
        groups[(x['k'], bucket(x['pop']))].append(x)
for key in sorted(groups):
    g = groups[key]
    racja = [x['racja'] for x in g if x['racja'] is not None]
    print(key[0], key[1], len(g), round(st.mean(x['w'] for x in g), 2),
          round(st.mean(racja), 2) if racja else None,
          round(sum(x['nak'] for x in g) / len(g), 2),
          round(sum(x['mag'] > 0 for x in g) / len(g), 2),
          round(sum(x['adm'] for x in g) / len(g), 2))
print('--- same pop, split by nakarmione (gracz vs ai)')
for pop_b in ['2-4', '5+']:
    for k in ['gracz', 'ai']:
        for nak in [True, False]:
            g = [x for x in groups.get((k, pop_b), []) if x['nak'] == nak]
            if g:
                print(pop_b, k, 'nak' if nak else 'NIE-nak', len(g), round(st.mean(x['w'] for x in g), 2))
print('--- racja bins (pop 5+): k, racja -> n, mean wzr%')
bins = collections.defaultdict(list)
for x in rows:
    if x['pop'] >= 5 and x['racja'] is not None and x['k'] in ('gracz', 'ai'):
        bins[(x['k'], x['racja'])].append(x['w'])
for key in sorted(bins):
    print(key[0], key[1], len(bins[key]), round(st.mean(bins[key]), 2))
