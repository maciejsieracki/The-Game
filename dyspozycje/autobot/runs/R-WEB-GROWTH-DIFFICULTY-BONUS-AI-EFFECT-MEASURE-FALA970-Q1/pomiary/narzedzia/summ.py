import json, os, statistics as st, sys
S = sys.argv[1]
TS = [10, 20, 30, 40]
def load(v, d, seed):
    p = f"{S}/out/{v}-{d}/run-egipt-{seed}-normalny.json"
    return json.load(open(p)) if os.path.exists(p) else None
def at(r, t):
    for s in r['perTurn']:
        if s['turn'] == t: return s['dump']
    return None
def metrics(dump):
    cs = [c for c in dump['cities'] if c.get('ownerKind') == 'cs']
    ai = [c for c in dump['cities'] if c.get('ownerKind') == 'ai']
    pl = [c for c in dump['cities'] if c.get('ownerKind') == 'gracz']
    kop = [c for c in dump['cities'] if c.get('ownerKind') == 'kopia']
    g = lambda cs_: [c.get('wzrostProcent') for c in cs_ if c.get('wzrostProcent') is not None]
    ga = g(ai)
    return dict(
        aiPopSum=sum(c['population'] for c in ai), aiN=len(ai),
        aiPopAvg=(st.mean([c['population'] for c in ai]) if ai else None),
        aiGrowthAvg=(st.mean(ga) if ga else None),
        csPopSum=sum(c['population'] for c in cs), csN=len(cs),
        plPop=sum(c['population'] for c in pl), plN=len(pl),
        kopN=len(kop), kopPop=sum(c['population'] for c in kop))
out = []
for d in ['easy', 'normal', 'hard']:
    for seed in ['42', '7']:
        rb, rc = load('B', d, seed), load('C', d, seed)
        for t in TS:
            mb = metrics(at(rb, t)) if rb and at(rb, t) else None
            mc = metrics(at(rc, t)) if rc and at(rc, t) else None
            def fmt(m):
                if not m: return 'brak'
                f = lambda x, n=1: '-' if x is None else f'{x:.{n}f}'
                return f"aiN={m['aiN']} aiPop={m['aiPopSum']} avg={f(m['aiPopAvg'])} aiG%={f(m['aiGrowthAvg'],2)} csPop={m['csPopSum']} plPop={m['plPop']} plN={m['plN']} kop={m['kopN']}"
            out.append(f"{d:6} s{seed:>2} T{t:<2} | B: {fmt(mb)}\n{'':17}| C: {fmt(mc)}")
print('\n'.join(out))
