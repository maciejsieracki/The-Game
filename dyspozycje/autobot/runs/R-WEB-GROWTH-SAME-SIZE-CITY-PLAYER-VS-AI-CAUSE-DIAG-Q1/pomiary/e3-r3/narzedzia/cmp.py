import json, os, sys, statistics as st
# uzycie: cmp.py <plik-wyjsciowy.md> <etykieta1>=<katalog1> <etykieta2>=<katalog2> ...
# Porownanie WARIANTOW (baza/kontrole) dla miasta GRACZA i srednich AI: ten sam rozmiar (pop przed tura), T5-T40.
OUTF = sys.argv[1]
sets = [a.split('=', 1) for a in sys.argv[2:]]
TMIN, TMAX = 5, 40


def load(d):
    obs = []
    for seed in ['42', '7', '123', '4242']:
        p = os.path.join(d, f'run-egipt-{seed}-normalny.json')
        if not os.path.exists(p):
            continue
        r = json.load(open(p))
        prev = {}
        for s in r['perTurn']:
            cur = {}
            for c in s['dump']['cities']:
                cur[c['id']] = c
                k = c.get('ownerKind')
                pp = prev.get(c['id'])
                row = c.get('row')
                if k not in ('gracz', 'ai') or pp is None or not row or not row.get('bd') or s['turn'] < TMIN or s['turn'] > TMAX:
                    continue
                ow = s['dump'].get('owners', {}).get(str(c['ownerId']), {})
                bd = row['bd']
                obs.append(dict(kind=k, pop0=pp['population'], seed=seed, turn=s['turn'], total=bd['total'], pre=bd.get('paceBaseTotal', bd['total']),
                                racje=bd['racje'], szcz=bd['szczescie'], zaop=bd['zaopatrzenie'], spich=bd['spichlerz'], fed=row.get('fed'),
                                ration=c.get('poziomRacji'), zap=ow.get('zapasyPrzed'), wojsko=ow.get('wojsko'),
                                real=(c['population'] + (c.get('wzrostUlamkowy') or 0)) - (pp['population'] + (pp.get('wzrostUlamkowy') or 0))))
            prev = cur
    return obs


def m(xs):
    return st.mean(xs) if xs else None


def f(x, nd=2):
    return '-' if x is None else f'{x:.{nd}f}'


out = [f'# Porownanie wariantow, T{TMIN}-{TMAX}, miasto gracza (i AI jako odniesienie)\n']
data = {lab: load(d) for lab, d in sets}
for bucket, sel in (('pop przed turą 2-4', lambda o: o['pop0'] <= 4), ('pop przed turą 5+', lambda o: o['pop0'] >= 5), ('wszystkie rozmiary', lambda o: True)):
    out.append(f'\n## Gracz, {bucket}\n')
    out.append('| wariant | n | racja efektywna | racje pp | szczescie pp | zaopatrzenie pp | spichlerz pp | WZROST% przed tempem | WZROST% po tempie | % nakarmionych | faktyczny przyrost (obyw/ture) | zapas imperium | koszt armii |')
    out.append('|---|---|---|---|---|---|---|---|---|---|---|---|---|')
    for lab, _ in sets:
        g = [o for o in data[lab] if o['kind'] == 'gracz' and sel(o)]
        if not g:
            out.append(f'| {lab} | 0 | - | - | - | - | - | - | - | - | - | - | - |')
            continue
        out.append(f"| {lab} | {len(g)} | {f(m([o['ration'] for o in g]))} | {f(m([o['racje'] for o in g]))} | {f(m([o['szcz'] for o in g]))} | {f(m([o['zaop'] for o in g]))} | {f(m([o['spich'] for o in g]))} | {f(m([o['pre'] for o in g]))} | {f(m([o['total'] for o in g]))} | {100 * m([1.0 if o['fed'] else 0.0 for o in g]):.0f} | {f(m([o['real'] for o in g]), 3)} | {f(m([o['zap'] for o in g]), 1)} | {f(m([o['wojsko'] for o in g]), 1)} |")
    lab0 = sets[0][0]
    a = [o for o in data[lab0] if o['kind'] == 'ai' and sel(o)]
    if a:
        out.append(f"| AI (odniesienie, z {lab0}) | {len(a)} | {f(m([o['ration'] for o in a]))} | {f(m([o['racje'] for o in a]))} | {f(m([o['szcz'] for o in a]))} | {f(m([o['zaop'] for o in a]))} | {f(m([o['spich'] for o in a]))} | {f(m([o['pre'] for o in a]))} | {f(m([o['total'] for o in a]))} | {100 * m([1.0 if o['fed'] else 0.0 for o in a]):.0f} | {f(m([o['real'] for o in a]), 3)} | {f(m([o['zap'] for o in a]), 1)} | {f(m([o['wojsko'] for o in a]), 1)} |")
# luka przy tym samym rozmiarze wazona rozkladem gracza, dla kazdego wariantu
out.append('\n## Luka AI - gracz przy TYM SAMYM rozmiarze (wagi = rozklad rozmiarow gracza danego wariantu), WZROST% po tempie\n')
out.append('| wariant | n gracz | gracz | AI (ten sam rozmiar) | luka (pp) |')
out.append('|---|---|---|---|---|')
for lab, _ in sets:
    g = [o for o in data[lab] if o['kind'] == 'gracz']
    a = [o for o in data[lab] if o['kind'] == 'ai']
    pops = sorted(set(o['pop0'] for o in g) & set(o['pop0'] for o in a))
    if not pops:
        out.append(f'| {lab} | {len(g)} | - | - | - |')
        continue
    w = {p: sum(1 for o in g if o['pop0'] == p) for p in pops}
    W = sum(w.values())
    gv = sum(w[p] * m([o['total'] for o in g if o['pop0'] == p]) for p in pops) / W
    av = sum(w[p] * m([o['total'] for o in a if o['pop0'] == p]) for p in pops) / W
    out.append(f'| {lab} | {len(g)} | {gv:.2f} | {av:.2f} | {av - gv:+.2f} |')
open(OUTF, 'w', encoding='utf8').write('\n'.join(out) + '\n')
print('\n'.join(out))
