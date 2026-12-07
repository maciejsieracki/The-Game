import json, os, sys, statistics as st
# uzycie: analyze.py <katalog-wynikow> <plik-wyjsciowy.md> [tmin=5] [tmax=99]
# Wejscie: run-egipt-<ziarno>-normalny.json (zrzut z run.cjs z rozszerzonym __growthAudit.dump).
# Rozbicie rozmiaru: rozmiar miasta = ludnosc W POPRZEDNIEJ turze (tick liczy wzrost od tej ludnosci).
SEEDS = ['42', '7', '123', '4242']
COMP = ['racje', 'maleMiasto', 'spichlerz', 'zdrowie', 'szczescie', 'cywilizacja', 'trudnoscGracza', 'zaopatrzenie']
D = sys.argv[1]
OUTF = sys.argv[2]
TMIN = int(sys.argv[3]) if len(sys.argv) > 3 else 5
TMAX = int(sys.argv[4]) if len(sys.argv) > 4 else 99


def mean(xs):
    xs = [x for x in xs if x is not None]
    return st.mean(xs) if xs else None


def f(x, nd=2):
    return '-' if x is None else f'{x:.{nd}f}'


def load():
    runs = []
    for s in SEEDS:
        p = os.path.join(D, f'run-egipt-{s}-normalny.json')
        if os.path.exists(p):
            r = json.load(open(p))
            r['seed'] = s
            runs.append(r)
    return runs


def observations(runs):
    """Lista obserwacji miasto-tura (kind in gracz/ai), T in [TMIN,TMAX]."""
    obs = []
    for r in runs:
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
                if p is None or row is None or row.get('bd') is None:
                    continue
                if t < TMIN or t > TMAX:
                    continue
                bd = row['bd']
                pop0 = p['population']
                real = (c['population'] + (c.get('wzrostUlamkowy') or 0)) - (pop0 + (p.get('wzrostUlamkowy') or 0))
                ow = owners.get(str(c['ownerId']), {})
                o = dict(seed=r['seed'], turn=t, kind=k, pop0=pop0, pop1=c['population'], real=real,
                         total=bd['total'], base=bd.get('paceBaseTotal', bd['total']), paceDelta=bd.get('paceDelta', 0),
                         fed=row.get('fed'), ration=c.get('poziomRacji'), prod=row.get('produkcja'), koszt=row.get('kosztRacji'),
                         bilans=row.get('bilans'), up_miss=len((c.get('upkeep') or {}).get('missing') or []),
                         spich=any(b in ('spichlerz', 'spichlerz_ii') for b in (c.get('built') or [])),
                         irig=sum(v for kk, v in (c.get('imp') or {}).items() if kk.startswith('d2_') and ('irygac' in kk or 'pole_irygowane' in kk)),
                         farm=sum(v for kk, v in (c.get('imp') or {}).items() if kk.startswith('d2_') and ('farma' in kk or 'tarasy' in kk)),
                         zap=ow.get('zapasyPrzed'), wojsko=ow.get('wojsko'), przyrost=ow.get('przyrost'),
                         szcz=c.get('szczescie'), autoW=c.get('autoWyzywienie'))
                for k2 in COMP:
                    o[k2] = bd.get(k2, 0)
                o['inne'] = bd['total'] - bd.get('paceBaseTotal', bd['total']) - 0  # miejsce na pace
                o['inne_order'] = bd.get('paceBaseTotal', bd['total']) - sum(bd.get(k2, 0) for k2 in COMP)
                obs.append(o)
            prev = cur
    return obs


def loss_info(runs):
    out = []
    for r in runs:
        n_by_turn = {}
        for s in r['perTurn']:
            n_by_turn[s['turn']] = sum(1 for c in s['dump']['cities'] if c.get('ownerKind') == 'gracz')
        last = max(n_by_turn) if n_by_turn else None
        out.append(f"ziarno {r['seed']}: snapshotow {len(r['perTurn'])}, done={r.get('done')}, miast gracza (ostatnia tura T{last}): {n_by_turn.get(last)}, error={str(r.get('error', ''))[:100]}")
    return out


def bucket(o):
    p = o['pop0']
    return '2-4' if p <= 4 else '5+'


def decomp(obs, sel, label, out):
    g = [o for o in obs if o['kind'] == 'gracz' and sel(o)]
    a = [o for o in obs if o['kind'] == 'ai' and sel(o)]
    out.append(f'\n### {label} (n gracz={len(g)}, n AI={len(a)})\n')
    if not g or not a:
        out.append('BRAK DANYCH (NIE ZMIERZONO)')
        return
    pops = sorted(set(o['pop0'] for o in g) & set(o['pop0'] for o in a))
    gcnt = {p: sum(1 for o in g if o['pop0'] == p) for p in pops}
    W = sum(gcnt.values())

    def wmean(rows, key, p):
        xs = [o[key] for o in rows if o['pop0'] == p]
        return mean(xs)

    keys = COMP + ['inne_order', 'paceDelta', 'total', 'real']
    out.append('Wartosci pre-pace w pp na ture; wagi = rozklad rozmiarow miast GRACZA (ten sam rozmiar). Roznica = AI - gracz.\n')
    out.append('| skladnik | gracz | AI | roznica AI-gracz (pp) |')
    out.append('|---|---|---|---|')
    tot_gap = None
    for k in keys:
        gv = sum(gcnt[p] * wmean(g, k, p) for p in pops) / W
        av = sum(gcnt[p] * wmean(a, k, p) for p in pops) / W
        if k == 'total':
            tot_gap = av - gv
        out.append(f'| {k} | {gv:.2f} | {av:.2f} | {av - gv:+.2f} |')
    out.append(f'\nRozmiary porownywalne: {pops}, wagi gracza: ' + ', '.join(f'{p}:{gcnt[p]}' for p in pops))


def main():
    runs = load()
    obs = observations(runs)
    out = [f'# Rozbicie wzrostu miasta gracza vs AI, T{TMIN}-T{TMAX}, katalog {os.path.basename(os.path.normpath(D))}\n']
    out += ['Zrodlo: surowe zrzuty per miasto z rozszerzonego __growthAudit.dump (rozbicie WZROST% z silnika tury).', '']
    out += loss_info(runs)
    out.append(f'\nLiczba obserwacji: gracz={sum(1 for o in obs if o["kind"]=="gracz")}, AI={sum(1 for o in obs if o["kind"]=="ai")}')
    decomp(obs, lambda o: True, 'Wszystkie rozmiary (ten sam rozmiar, wazone rozkladem gracza)', out)
    decomp(obs, lambda o: o['pop0'] <= 4, 'Rozmiar pop 2-4 (przed tura)', out)
    decomp(obs, lambda o: o['pop0'] >= 5, 'Rozmiar pop 5+ (przed tura)', out)
    # wzrost faktyczny
    out.append('\n### Wzrost nominalny vs faktyczny (z uwzglednieniem bramki nakarmione) wg rozmiaru\n')
    out.append('| pop przed | gracz n | gracz nom% | gracz fed% | gracz faktyczny (obyw/ture x100/pop) | AI n | AI nom% | AI fed% | AI faktyczny |')
    out.append('|---|---|---|---|---|---|---|---|---|')
    for p in range(1, 13):
        g = [o for o in obs if o['kind'] == 'gracz' and o['pop0'] == p]
        a = [o for o in obs if o['kind'] == 'ai' and o['pop0'] == p]
        if not g and not a:
            continue
        def cell(rows):
            if not rows:
                return '0 | - | - | -'
            return f"{len(rows)} | {mean([o['total'] for o in rows]):.2f} | {100*mean([1.0 if o['fed'] else 0.0 for o in rows]):.0f} | {100*mean([o['real']/o['pop0'] for o in rows]):.2f}"
        out.append(f'| {p} | {cell(g)} | {cell(a)} |')
    # bramka nakarmione
    out.append('\n### Odsetek miast-tur NIEDOKARMIONYCH (fed=false)\n')
    for k in ('gracz', 'ai'):
        rows = [o for o in obs if o['kind'] == k]
        out.append(f'- {k}: {sum(1 for o in rows if not o["fed"])} / {len(rows)} = {100*sum(1 for o in rows if not o["fed"])/max(1,len(rows)):.1f}%')
    # racja, zapas, wojsko
    out.append('\n### Racja efektywna, zapas, koszt armii, zaopatrzenie, Spichlerz, irygacja (srednie, wg rozmiaru 2-4 / 5+)\n')
    out.append('| grupa | n | racja | produkcja miasta | koszt racji | zapas imperium (przed) | koszt armii (imperium) | brakujace surowce | % miast ze Spichlerzem | irygacja d<=2 | farmy d<=2 |')
    out.append('|---|---|---|---|---|---|---|---|---|---|---|')
    for k in ('gracz', 'ai'):
        for lab, sel in (('2-4', lambda o: o['pop0'] <= 4), ('5+', lambda o: o['pop0'] >= 5)):
            rows = [o for o in obs if o['kind'] == k and sel(o)]
            if not rows:
                continue
            out.append(f"| {k} {lab} | {len(rows)} | {f(mean([o['ration'] for o in rows]))} | {f(mean([o['prod'] for o in rows]),1)} | {f(mean([o['koszt'] for o in rows]),1)} | {f(mean([o['zap'] for o in rows]),1)} | {f(mean([o['wojsko'] for o in rows]),1)} | {f(mean([o['up_miss'] for o in rows]))} | {100*mean([1.0 if o['spich'] else 0.0 for o in rows]):.0f} | {f(mean([o['irig'] for o in rows]))} | {f(mean([o['farm'] for o in rows]))} |")
    # wg tur
    out.append('\n### Przebieg w czasie: nominalny wzrost% (pre-pace baza), racja, koszt armii\n')
    out.append('| tury | gracz n | gracz wzr% | gracz racja | gracz koszt armii | AI n | AI wzr% | AI racja | AI koszt armii |')
    out.append('|---|---|---|---|---|---|---|---|---|')
    for lo, hi in ((5, 10), (11, 15), (16, 20), (21, 30), (31, 40)):
        g = [o for o in obs if o['kind'] == 'gracz' and lo <= o['turn'] <= hi]
        a = [o for o in obs if o['kind'] == 'ai' and lo <= o['turn'] <= hi]
        if not g and not a:
            continue
        out.append(f"| T{lo}-{hi} | {len(g)} | {f(mean([o['total'] for o in g]))} | {f(mean([o['ration'] for o in g]))} | {f(mean([o['wojsko'] for o in g]),1)} | {len(a)} | {f(mean([o['total'] for o in a]))} | {f(mean([o['ration'] for o in a]))} | {f(mean([o['wojsko'] for o in a]),1)} |")
    open(OUTF, 'w', encoding='utf8').write('\n'.join(out) + '\n')
    print('\n'.join(out))


main()
