import json, sys

def load(p):
    return json.load(open(p))

def umap(s):
    return {u['id']: (u['ownerId'], u['q'], u['r'], u['typeId']) for u in s['units']}

def diff(a, b):
    ua, ub = umap(a), umap(b)
    out = {}
    for i in set(ua) | set(ub):
        o = (ua.get(i) or ub.get(i))[0]
        d = out.setdefault(o, {'moved': 0, 'new': 0, 'gone': 0})
        if i in ua and i in ub:
            if ua[i][1:3] != ub[i][1:3]:
                d['moved'] += 1
        elif i in ub:
            d['new'] += 1
        else:
            d['gone'] += 1
    tr = {o: round(b['treasury'].get(o, 0) - a['treasury'].get(o, 0), 2) for o in b['treasury'] if o in a['treasury']}
    return out, tr, (len(a['cities']), len(b['cities']))

def nz(d):
    return {o: (v['moved'], v['new'], v['gone']) for o, v in sorted(d.items()) if v['moved'] or v['new'] or v['gone']}

for sd in sys.argv[1:]:
    c = load('/tmp/savestate-live-r3/out/war-control-%s.json' % sd)
    s = load('/tmp/savestate-live-r3/out/war-save-%s.json' % sd)
    print('=== seed', sd, 'target', c['setup']['target'], 'placed', len(c['placed']['ids']), c['placed']['type'])
    ctl = c['perTurn']['after1']
    print('control atWindow turn', c['atWindow']['turn'], 'awaiting', c['atWindow']['awaiting'], 'units', len(c['atWindow']['units']), '| after phase turn', ctl['turn'], 'units', len(ctl['units']), 'awaiting', ctl['awaiting'])
    si = s['savedInfo']
    print(' save: clickedSaveBtn', si['clickedSaveBtn'], 'toast', [t[:50] for t in si['toast']], 'roundTrip', si['roundTrip'])
    print(' before', {k: si['before'][k] for k in ('turn', 'awaiting', 'endTurnInProgress', 'units')})
    print(' after ', {k: si['after'][k] for k in ('turn', 'awaiting', 'endTurnInProgress', 'units', 'preBattleOpen')})
    d1, t1, cc1 = diff(c['atWindow'], ctl)
    d2, t2, cc2 = diff(s['atWindow'], s['afterLoadSnap'])
    print(' CONTROL okno->koniec fazy AI (wlasciciel:przesuniete/nowe/znikle):', nz(d1))
    print(' SAVE    okno->po wczytaniu                                      :', nz(d2))
    print(' skarb delta control', {o: v for o, v in t1.items() if v})
    print(' skarb delta save   ', {o: v for o, v in t2.items() if v})
    print(' miasta', cc1, cc2)
    ids = set(s['placed']['ids'])
    print(' jednostki-atakujace po wczytaniu:', len([i for i in ids if i in umap(s['afterLoadSnap'])]), '/', len(ids), '| control po fazie:', len([i for i in set(c['placed']['ids']) if i in umap(ctl)]))
    print(' okna save', [w['turn'] for w in s['windows']], 'control', [w['turn'] for w in c['windows']])
    print(' pageerror save', [e for e in (s.get('errors') or []) if 'pageerror' in e][:3])
