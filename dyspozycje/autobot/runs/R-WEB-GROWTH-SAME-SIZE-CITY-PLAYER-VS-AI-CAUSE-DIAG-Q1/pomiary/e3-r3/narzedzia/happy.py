import json, os, sys, statistics as st
# uzycie: happy.py <katalog> <plik-wyjsciowy.md> [tmin] [tmax]
# Rozbicie Szczescia (szLines z silnika) gracz vs AI przy tym samym rozmiarze miasta (pop przed tura 2..6).
D = sys.argv[1]
OUTF = sys.argv[2]
TMIN = int(sys.argv[3]) if len(sys.argv) > 3 else 5
TMAX = int(sys.argv[4]) if len(sys.argv) > 4 else 40
rows = {'gracz': [], 'ai': []}
for seed in ['42', '7', '123', '4242']:
    p = os.path.join(D, f'run-egipt-{seed}-normalny.json')
    if not os.path.exists(p):
        continue
    r = json.load(open(p))
    prev = {}
    for s in r['perTurn']:
        cur = {}
        for c in s['dump']['cities']:
            cur[c['id']] = c
            k = c.get('ownerKind')
            if k not in rows or not c.get('szLines') or s['turn'] < TMIN or s['turn'] > TMAX:
                continue
            pp = prev.get(c['id'])
            if pp is None:
                continue
            rows[k].append((pp['population'], c))
        prev = cur
ids = []
for k in rows:
    for _, c in rows[k]:
        for l in c['szLines']:
            if l['id'] not in ids:
                ids.append(l['id'])
out = [f'# Rozbicie Szczescia (punkty), T{TMIN}-{TMAX}, {os.path.basename(os.path.normpath(D))}\n']
labels = {}
for k in rows:
    for _, c in rows[k]:
        for l in c['szLines']:
            labels[l['id']] = l['label']
for lab, lo, hi in (('pop 2-4', 2, 4), ('pop 5+', 5, 99)):
    g = [c for p, c in rows['gracz'] if lo <= p <= hi]
    a = [c for p, c in rows['ai'] if lo <= p <= hi]
    out.append(f'\n## {lab} (gracz n={len(g)}, AI n={len(a)})\n')
    if not g or not a:
        out.append('BRAK DANYCH')
        continue
    out.append('| linia Szczescia | gracz | AI | roznica AI-gracz |')
    out.append('|---|---|---|---|')
    tg = st.mean(c['szczescie'] for c in g)
    ta = st.mean(c['szczescie'] for c in a)
    for i in ids:
        gv = st.mean([next((l['value'] for l in c['szLines'] if l['id'] == i), 0) for c in g])
        av = st.mean([next((l['value'] for l in c['szLines'] if l['id'] == i), 0) for c in a])
        if abs(gv) < 1e-9 and abs(av) < 1e-9:
            continue
        out.append(f"| {labels.get(i, i)} ({i}) | {gv:.2f} | {av:.2f} | {av - gv:+.2f} |")
    out.append(f'| RAZEM szczescie netto | {tg:.2f} | {ta:.2f} | {ta - tg:+.2f} |')
open(OUTF, 'w', encoding='utf8').write('\n'.join(out) + '\n')
print('\n'.join(out))
