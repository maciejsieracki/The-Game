import json, os, sys, gzip, statistics as st
# uzycie: analyze3.py <wyjscie.md> <seria=katalog> ... [--tmin 5] ; katalog zawiera run-egipt-<ziarno>-normalny.json[.gz]
# Seria "B" = pasywna z r2 (pomiary/surowe-B), "C" = gracz aktywny CZYSTY (r3), "N" = kontrola poziom trudnosci normal.
COMP = ['racje', 'maleMiasto', 'spichlerz', 'zdrowie', 'szczescie', 'cywilizacja', 'trudnoscGracza', 'zaopatrzenie']
args = sys.argv[1:]
OUT = args[0]
series = {}
for a in args[1:]:
    k, v = a.split('=')
    series[k] = v
TMIN = 5


def loadrun(path):
    if path.endswith('.gz'):
        return json.load(gzip.open(path, 'rt', encoding='utf8'))
    return json.load(open(path, encoding='utf8'))


def runs_of(d):
    out = []
    for fn in sorted(os.listdir(d)):
        if not fn.startswith('run-egipt-') or 'NIEUKONCZONY' in fn:
            continue
        if not (fn.endswith('.json') or fn.endswith('.json.gz')):
            continue
        r = loadrun(os.path.join(d, fn))
        r['seed'] = fn.split('-')[2]
        out.append(r)
    return out


def observations(r):
    obs = []
    prev = {}
    for s in r['perTurn']:
        t = s['turn']
        owners = s['dump'].get('owners', {})
        cur = {}
        for c in s['dump']['cities']:
            cur[c['id']] = c
            k = c.get('ownerKind')
            if k not in ('gracz', 'ai'):
                continue
            p = prev.get(c['id'])
            row = c.get('row')
            if p is None or row is None or row.get('bd') is None or t < TMIN:
                continue
            bd = row['bd']
            real = (c['population'] + (c.get('wzrostUlamkowy') or 0)) - (p['population'] + (p.get('wzrostUlamkowy') or 0))
            o = dict(seed=r['seed'], turn=t, kind=k, pop0=p['population'], real=real, total=bd['total'], pace=bd.get('paceDelta', 0),
                     fed=row.get('fed'), cid=c['id'])
            for k2 in COMP:
                o[k2] = bd.get(k2, 0)
            o['inne'] = bd.get('paceBaseTotal', bd['total']) - sum(bd.get(k2, 0) for k2 in COMP)
            ow = owners.get(str(c['ownerId']), {})
            o['wojsko'] = ow.get('wojsko')
            o['kultura'] = c.get('kultura')
            o['szcz'] = c.get('szczescie')
            o['zap'] = ow.get('zapasyPrzed')
            obs.append(o)
        prev = cur
    return obs


def mean(xs):
    xs = [x for x in xs if x is not None]
    return st.mean(xs) if xs else None


def gap(obs, key='total', sel=lambda o: True):
    g = [o for o in obs if o['kind'] == 'gracz' and sel(o)]
    a = [o for o in obs if o['kind'] == 'ai' and sel(o)]
    if not g or not a:
        return None, len(g), len(a), 0
    pops = sorted(set(o['pop0'] for o in g) & set(o['pop0'] for o in a))
    gc = {p: sum(1 for o in g if o['pop0'] == p) for p in pops}
    W = sum(gc.values())
    if W == 0:
        return None, len(g), len(a), 0
    def wm(rows, p):
        return mean([o[key] for o in rows if o['pop0'] == p])
    gv = sum(gc[p] * wm(g, p) for p in pops) / W
    av = sum(gc[p] * wm(a, p) for p in pops) / W
    return av - gv, len(g), len(a), W  # W = n obserwacji gracza w dopasowanych rozmiarach


def per_obs_diffs(obs, key='total', sel=lambda o: True):
    """Roznice na parach dopasowanych wielkoscia: obserwacja gracza minus srednia AI tego samego rozmiaru (ta sama seria)."""
    g = [o for o in obs if o['kind'] == 'gracz' and sel(o)]
    a = [o for o in obs if o['kind'] == 'ai' and sel(o)]
    am = {}
    for p in set(o['pop0'] for o in a):
        am[p] = mean([o[key] for o in a if o['pop0'] == p])
    return [am[o['pop0']] - o[key] for o in g if o['pop0'] in am]


def f(x, nd=2):
    return '-' if x is None else f'{x:+.{nd}f}'


out = ['# Luka wzrostu AI - gracz (pp/ture przed tempem), T5-T40, ten sam rozmiar miasta (wagi = rozklad rozmiarow miast gracza)\n']
allobs = {}
perseed = {}
for name, d in series.items():
    runs = runs_of(d)
    obs = []
    ps = {}
    for r in runs:
        o = observations(r)
        obs += o
        ps[r['seed']] = o
    allobs[name] = obs
    perseed[name] = ps
    out.append(f'- seria {name}: ziarna {sorted(ps)}; obserwacji gracz {sum(1 for o in obs if o["kind"]=="gracz")}, AI {sum(1 for o in obs if o["kind"]=="ai")}')

SEL = {'wszystkie': lambda o: True, 'pop 2-4': lambda o: o['pop0'] <= 4, 'pop 5+': lambda o: o['pop0'] >= 5}
out.append('\n## Tabela luk: laczna luka total (pp/ture), mediana i srednia z par, rozstep ziaren\n')
out.append('| seria | zbior | n par (gracz) | n AI | luka total (srednia wazona) | srednia z par | mediana z par | per ziarno (n gracz) | min-max ziaren | luka realna pop/ture |')
out.append('|---|---|---|---|---|---|---|---|---|---|')
for name in series:
    for lab, sel in SEL.items():
        obs = allobs[name]
        gp, ng, na, W = gap(obs, 'total', sel)
        diffs = per_obs_diffs(obs, 'total', sel)
        gr, _, _, _ = gap(obs, 'real', sel)
        seeds = []
        for sd, o in sorted(perseed[name].items()):
            sg, sng, sna, _ = gap(o, 'total', sel)
            seeds.append((sd, sg, sng))
        vals = [x[1] for x in seeds if x[1] is not None]
        ptxt = '; '.join(f'{sd}: {f(sg)} (n {sng})' for sd, sg, sng in seeds)
        rng = f'{f(min(vals))} .. {f(max(vals))}' if vals else '-'
        out.append(f'| {name} | {lab} | {ng} | {na} | {f(gp)} | {f(mean(diffs))} | {f(st.median(diffs) if diffs else None)} | {ptxt} | {rng} | {f(gr, 3)} |')

out.append('\n## Skladniki luki (srednia wazona, AI - gracz, pp/ture), wszystkie rozmiary\n')
keys = COMP + ['inne', 'pace', 'total', 'real']
out.append('| skladnik | ' + ' | '.join(series) + ' |')
out.append('|---|' + '---|' * len(series))
for k in keys:
    row = []
    for name in series:
        gp, ng, na, W = gap(allobs[name], k)
        row.append(f(gp, 3 if k == 'real' else 2))
    out.append(f'| {k} | ' + ' | '.join(row) + ' |')

out.append('\n## Srednie surowe gracz vs AI (wszystkie obserwacje T5-T40): kultura miasta, szczescie, koszt armii imperium, zapas imperium\n')
out.append('| seria | rodzaj | n | kultura | szczescie | koszt armii (imperium) | zapas imperium | odsetek niedokarmionych |')
out.append('|---|---|---|---|---|---|---|---|')
for name in series:
    for kind in ('gracz', 'ai'):
        rows = [o for o in allobs[name] if o['kind'] == kind]
        if not rows:
            continue
        nf = 100.0 * sum(1 for o in rows if not o['fed']) / len(rows)
        out.append(f"| {name} | {kind} | {len(rows)} | {f(mean([o['kultura'] for o in rows]),1)} | {f(mean([o['szcz'] for o in rows]),1)} | {f(mean([o['wojsko'] for o in rows]),1)} | {f(mean([o['zap'] for o in rows]),1)} | {nf:.1f}% |")

out.append('\n## Rozklad rozmiarow miast gracza (pop przed tura)\n')
for name in series:
    cnt = {}
    for o in allobs[name]:
        if o['kind'] == 'gracz':
            cnt[o['pop0']] = cnt.get(o['pop0'], 0) + 1
    out.append(f'- {name}: ' + ', '.join(f'{p}:{cnt[p]}' for p in sorted(cnt)))

open(OUT, 'w', encoding='utf8').write('\n'.join(out) + '\n')
print('\n'.join(out))
