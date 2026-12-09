import json, sys, statistics as st, glob, os
# podzial luki (komponent racje i total) na okresy T5-T16 (gracz w oknie darmowego utrzymania) i T17-T40 (utrzymanie wojska gracza placone; AI darmowe do T40)
d = sys.argv[1]
runs = []
for f in sorted(glob.glob(os.path.join(d, 'run-egipt-*-normalny.json'))):
    runs.append(json.load(open(f)))


def obs(r):
    out = []
    prev = {}
    for s in r['perTurn']:
        t = s['turn']
        cur = {}
        for c in s['dump']['cities']:
            cur[c['id']] = c
            k = c.get('ownerKind')
            if k not in ('gracz', 'ai'):
                continue
            p = prev.get(c['id'])
            row = c.get('row')
            if p is None or not row or not row.get('bd') or t < 5:
                continue
            bd = row['bd']
            out.append(dict(t=t, kind=k, pop0=p['population'], total=bd['total'], racje=bd.get('racje', 0), ration=c.get('poziomRacji'), fed=row.get('fed')))
        prev = cur
    return out


allo = []
for r in runs:
    allo += obs(r)


def gap(rows, key):
    g = [o for o in rows if o['kind'] == 'gracz']
    a = [o for o in rows if o['kind'] == 'ai']
    pops = sorted(set(o['pop0'] for o in g) & set(o['pop0'] for o in a))
    if not pops:
        return None, len(g)
    gc = {p: sum(1 for o in g if o['pop0'] == p) for p in pops}
    W = sum(gc.values())
    gv = sum(gc[p] * st.mean([o[key] for o in g if o['pop0'] == p]) for p in pops) / W
    av = sum(gc[p] * st.mean([o[key] for o in a if o['pop0'] == p]) for p in pops) / W
    return av - gv, W


for lab, lo, hi in (('T5-T16', 5, 16), ('T17-T40', 17, 40)):
    rows = [o for o in allo if lo <= o['t'] <= hi]
    g1, n1 = gap(rows, 'total')
    g2, n2 = gap(rows, 'racje')
    pr = [o['ration'] for o in rows if o['kind'] == 'gracz' and o['ration'] is not None]
    ar = [o['ration'] for o in rows if o['kind'] == 'ai' and o['ration'] is not None]
    print(f"{lab}: n gracz {n1}; luka total {g1:+.2f}; luka racje(skladnik) {g2:+.2f}; racja gracza srednia {st.mean(pr):.2f}; racja AI srednia {st.mean(ar):.2f}; udzial gracza z racja<6: {100*sum(1 for x in pr if x<6)/len(pr):.0f}%")
