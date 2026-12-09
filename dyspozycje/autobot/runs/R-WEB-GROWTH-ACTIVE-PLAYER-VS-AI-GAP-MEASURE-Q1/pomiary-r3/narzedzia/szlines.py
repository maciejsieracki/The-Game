import json, sys, statistics as st
d = json.load(open(sys.argv[1]))
acc = {'gracz': {}, 'ai': {}}
cnt = {'gracz': 0, 'ai': 0}
for s in d['perTurn']:
    if s['turn'] < 5:
        continue
    for c in s['dump']['cities']:
        k = c.get('ownerKind')
        if k not in acc:
            continue
        cnt[k] += 1
        for l in (c.get('szLines') or []):
            acc[k].setdefault(l['label'], []).append(l['value'])
        acc[k].setdefault('_szczescie', []).append(c.get('szczescie') or 0)
        acc[k].setdefault('_kultura', []).append(c.get('kultura') or 0)
print(cnt)
labels = sorted(set(acc['gracz']) | set(acc['ai']))
for lab in labels:
    g = acc['gracz'].get(lab, [])
    a = acc['ai'].get(lab, [])
    gm = st.mean(g) if g else float('nan')
    am = st.mean(a) if a else float('nan')
    print(f"{lab[:60]:60s} gracz n={len(g):4d} mean={gm:8.2f} | AI n={len(a):5d} mean={am:8.2f}")
