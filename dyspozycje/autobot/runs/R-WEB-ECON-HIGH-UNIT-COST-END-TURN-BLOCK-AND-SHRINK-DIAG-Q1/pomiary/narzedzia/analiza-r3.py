import gzip, json, sys, os, collections
# uzycie: python3 -I analiza.py <katalog-z-run-egipt-*.json>
d_dir = sys.argv[1]
for fn in sorted(os.listdir(d_dir)):
    if not fn.startswith('run-egipt-') or not fn.endswith('.json'):
        continue
    r = json.load(open(os.path.join(d_dir, fn), encoding='utf8'))
    print('=====', fn, 'seed', r.get('seed'), 'turns', len(r.get('perTurn', [])), 'errors', r.get('errors'))
    st = r.get('startUnits')
    if st is not None:
        cnt = collections.Counter(u.get('typeId') for u in st)
        print('START units (owner 0):', len(st), dict(cnt))
    for e in r.get('perTurn', []):
        t = e['turn']
        dump = e['dump']
        own = dump['owners'].get('0', {})
        cities = [c for c in dump['cities'] if c.get('ownerId') == 0]
        ul = e.get('unitLog') or []
        rows = ul[-1]['rows'] if ul else []
        cnt = collections.Counter(x['t'] for x in rows)
        zl = sum(x['zloto'] for x in rows)
        zy = sum(x['zyw'] for x in rows)
        c = cities[0] if cities else {}
        row = c.get('row') or {}
        if t % 1 == 0 and (t <= 3 or 14 <= t <= 24 or t % 5 == 0):
            print(f"T{t}: units={sum(cnt.values())} {dict(cnt)} zloto={zl} zywnosc={zy} | wojsko(dump)={own.get('wojsko')} nadwyzka={own.get('nadwyzka')} zapasy={own.get('zapasyPanstwa')} stockOpt={own.get('stockpileOpt')} | pop={c.get('population')} racja={c.get('poziomRacji')} prod={row.get('produkcja')} koszRacji={row.get('kosztRacji')} bilans={row.get('bilans')} wzrost={c.get('wzrostProcent')} podatek={c.get('podatek', None)}")
