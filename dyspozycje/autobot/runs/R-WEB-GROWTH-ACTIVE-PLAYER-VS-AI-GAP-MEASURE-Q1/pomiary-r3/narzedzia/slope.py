import json, sys, statistics as st
xs = []
ys = []
for f in sys.argv[1:]:
    d = json.load(open(f))
    for s in d['perTurn']:
        if s['turn'] < 5:
            continue
        for c in s['dump']['cities']:
            row = c.get('row')
            if not row or not row.get('bd'):
                continue
            if c.get('ownerKind') not in ('gracz', 'ai'):
                continue
            xs.append(c.get('szczescie') or 0)
            ys.append(row['bd'].get('szczescie', 0))
# binned means
bins = {}
for x, y in zip(xs, ys):
    bins.setdefault(int(x // 5) * 5, []).append(y)
for b in sorted(bins):
    print(b, len(bins[b]), round(st.mean(bins[b]), 3), 'min', min(bins[b]), 'max', max(bins[b]))
n = len(xs)
mx = st.mean(xs)
my = st.mean(ys)
sxx = sum((x - mx) ** 2 for x in xs)
sxy = sum((x - mx) * (y - my) for x, y in zip(xs, ys))
print('n', n, 'slope pp per happiness point', round(sxy / sxx, 4))
