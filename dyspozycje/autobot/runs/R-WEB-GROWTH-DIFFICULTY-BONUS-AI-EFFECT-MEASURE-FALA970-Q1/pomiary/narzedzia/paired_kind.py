import json, os, statistics as st, sys
S = sys.argv[1]
KIND = sys.argv[2]
def load(v, d, seed):
    p = f"{S}/out/{v}-{d}/run-egipt-{seed}-normalny.json"
    return json.load(open(p)) if os.path.exists(p) else None
def snap(r, t):
    for s in r['perTurn']:
        if s['turn'] == t:
            return {c['id']: c for c in s['dump']['cities']}
for d in ['easy', 'normal', 'hard']:
    for seed in ['42', '7']:
        rb, rc = load('B', d, seed), load('C', d, seed)
        line = []
        for t in [10, 20, 30, 40]:
            sb, sc = snap(rb, t), snap(rc, t)
            ids = [i for i in sb if i in sc and sb[i].get('ownerKind') == KIND and sc[i].get('ownerKind') == KIND
                   and sb[i].get('wzrostProcent') is not None and sc[i].get('wzrostProcent') is not None]
            if not ids:
                line.append(f"T{t}: pary=0"); continue
            dl = [sc[i]['wzrostProcent'] - sb[i]['wzrostProcent'] for i in ids]
            line.append(f"T{t}: pary={len(ids)} d_sr={st.mean(dl):+.2f}pp med={st.median(dl):+.2f}")
        print(f"{d:6} s{seed:>2} | " + " | ".join(line))
