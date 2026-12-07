import json, os, sys, statistics as st
# uzycie: buckets.py <katalog> <tura,...>  -- porownanie wg wielkosci miasta (populacja), gracz vs AI-cywilizacje
D = sys.argv[1]
TURNS = [int(x) for x in sys.argv[2].split(',')]
SEEDS = ['42', '7', '123', '4242']

def kind(c):
    return c.get('ownerKind') or ('gracz' if c['ownerId'] == 0 else 'ai')

def bucket(p):
    return str(p) if p < 5 else '5+'

for seed in SEEDS:
    p = os.path.join(D, f'run-egipt-{seed}-normalny.json')
    r = json.load(open(p))
    snaps = {s['turn']: s for s in r['perTurn']}
    for t in TURNS:
        if t not in snaps:
            continue
        cs = snaps[t]['dump']['cities']
        pl = [c for c in cs if kind(c) == 'gracz']
        ai = [c for c in cs if kind(c) == 'ai']
        print(f'seed={seed} T{t} gracz_miasta={len(pl)} AI_cyw_miasta={len(ai)}')
        for c in pl:
            print(f'  GRACZ pop={c["population"]} wzr%={c.get("wzrostProcent")} ulamek={c.get("wzrostUlamkowy")} nakarm={c.get("nakarmione")} admin={c.get("administrator")}')
        buckets = {}
        for c in ai:
            buckets.setdefault(bucket(c['population']), []).append(c)
        for b in ['1', '2', '3', '4', '5+']:
            xs = buckets.get(b, [])
            if not xs:
                print(f'  AI pop={b}: brak miast')
                continue
            print(f'  AI pop={b}: n={len(xs)} wzr%={st.mean((c.get("wzrostProcent") or 0) for c in xs):.2f} ulamek={st.mean((c.get("wzrostUlamkowy") or 0) for c in xs):.3f} nakarm={100*sum(1 for c in xs if c.get("nakarmione"))/len(xs):.0f}% admin={sum(1 for c in xs if c.get("administrator") is True)}')
