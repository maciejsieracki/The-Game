import json
for sd in (4242, 1, 2):
    c = json.load(open('/tmp/savestate-live-r3/out/war-control-%d.json' % sd))
    s = json.load(open('/tmp/savestate-live-r3/out/war-save-%d.json' % sd))
    t = str(c['setup']['target'])
    print('seed', sd, 'target', t)
    for k in ['after1'] + ['k%d' % i for i in range(2, 9)]:
        a = c['perTurn'].get(k)
        b = s['perTurn'].get(k)
        if not a or not b:
            print(k, 'brak')
            continue
        ua = {u['id']: (u['q'], u['r']) for u in a['units']}
        ub = {u['id']: (u['q'], u['r']) for u in b['units']}
        print(' ', k, 'turn', a['turn'], b['turn'], 'units', len(a['units']), len(b['units']), 'cities', len(a['cities']), len(b['cities']), 'skarb', a['treasury'].get(t), b['treasury'].get(t), 'identyczne', ua == ub)
