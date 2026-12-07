import json, os, sys, statistics as st
# uzycie: analyze-r3.py <katalog-normal> <katalog-hard> <plik-wyjsciowy.md>
# Katalogi zawieraja run-egipt-<ziarno>-normalny.json (wynik run.cjs, zrzut z PATCH-R3).
SEEDS = ['42', '7', '123', '4242']
TURNS = [1, 5, 10, 20, 30, 40]


def load(d, seed):
    p = os.path.join(d, f'run-egipt-{seed}-normalny.json')
    return json.load(open(p)) if os.path.exists(p) else None


def kind(c):
    return c.get('ownerKind') or ('gracz' if c['ownerId'] == 0 else 'ai')


def mean(xs):
    xs = [x for x in xs if x is not None]
    return st.mean(xs) if xs else None


def snap_stats(s):
    cs = s['dump']['cities']
    own_kind = {str(c['ownerId']): kind(c) for c in cs}
    gr = [c for c in cs if kind(c) == 'gracz']
    ai = [c for c in cs if kind(c) == 'ai']
    ow = s['dump'].get('owners') or {}
    ai_ids = [k for k, v in own_kind.items() if v == 'ai']
    ai_praca = [ow[k]['praca'] for k in ai_ids if k in ow]
    ai_zb = [ow[k]['zbadane'] for k in ai_ids if k in ow and ow[k].get('zbadane') is not None]
    pl = s['dump'].get('player') or {}
    return dict(
        g_n=len(gr), g_pop=sum(c['population'] for c in gr),
        g_wzr=mean([c.get('wzrostProcent') for c in gr]), g_ulam=mean([c.get('wzrostUlamkowy') for c in gr]),
        g_praca=(ow.get('0') or {}).get('praca'), g_nauka=pl.get('nauka'),
        a_n=len(ai), a_pop=mean([c['population'] for c in ai]),
        a_wzr=mean([c.get('wzrostProcent') for c in ai]), a_ulam=mean([c.get('wzrostUlamkowy') for c in ai]),
        a_adm=sum(1 for c in ai if c.get('administrator') is True),
        a_praca=mean(ai_praca), a_zbadane=mean(ai_zb),
        irig=(s['dump'].get('irygacja') or {}).get('total'),
        cs_n=sum(1 for c in cs if kind(c) == 'cs'), b_n=sum(1 for c in cs if kind(c) == 'barb'),
    )


def r2(x, nd=2):
    return None if x is None else round(x, nd)


def run_table(label, r, out):
    out.append(f'\n## {label} seed={r["seed"]}: done={r.get("done")} error={str(r.get("error", ""))[:120]} snapshots={len(r["perTurn"])}')
    out.append('| tura | gracz miast | gracz pop | gracz wzr% | gracz ułamek | gracz Praca | gracz nauka | AI miast | AI pop/miasto | AI wzr% | AI ułamek | AI Praca (śr./właściciel) | AI zbadane (śr.) | AI admin (miasta) | irygacja (łącznie) | miasta-państwa | barbarzyńcy |')
    out.append('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|')
    for s in r['perTurn']:
        if s['turn'] not in TURNS:
            continue
        x = snap_stats(s)
        out.append(f"| T{s['turn']} | {x['g_n']} | {x['g_pop']} | {r2(x['g_wzr'])} | {r2(x['g_ulam'], 3)} | {x['g_praca']} | {x['g_nauka']} | {x['a_n']} | {r2(x['a_pop'])} | {r2(x['a_wzr'])} | {r2(x['a_ulam'], 3)} | {r2(x['a_praca'], 1)} | {r2(x['a_zbadane'], 1)} | {x['a_adm']} | {x['irig']} | {x['cs_n']} | {x['b_n']} |")


def loss_turn(r):
    for s in r['perTurn']:
        if snap_stats(s)['g_n'] == 0:
            return s['turn']
    return None


def pooled(runs):
    """Obserwacje miast T>=5; po utracie jedynego miasta gracza snapshoty pomijane."""
    gp, ap = [], []
    for r in runs:
        lt = loss_turn(r)
        for s in r['perTurn']:
            if s['turn'] < 5 or (lt is not None and s['turn'] >= lt):
                continue
            for c in s['dump']['cities']:
                k = kind(c)
                if k == 'gracz':
                    gp.append((c['population'], c.get('wzrostProcent')))
                elif k == 'ai':
                    ap.append((c['population'], c.get('wzrostProcent')))
    return gp, ap


def decomposition(gp, ap, out, label):
    gp = [(p, w) for p, w in gp if w is not None]
    ap = [(p, w) for p, w in ap if w is not None]
    out.append(f'\n### Rozkład różnicy wzrostu %: {label}\n')
    if not gp or not ap:
        out.append('BRAK DANYCH (NIE ZMIERZONO)')
        return None
    G = st.mean(w for _, w in gp)
    A = st.mean(w for _, w in ap)
    pops = sorted(set(p for p, _ in gp) | set(p for p, _ in ap))
    out.append('| rozmiar miasta (pop) | gracz: n | gracz wzr% | AI: n | AI wzr% | różnica AI−gracz (pp) |')
    out.append('|---|---|---|---|---|---|')
    gm, am = {}, {}
    for p in pops:
        g = [w for q, w in gp if q == p]
        a = [w for q, w in ap if q == p]
        gm[p] = (len(g), st.mean(g) if g else None)
        am[p] = (len(a), st.mean(a) if a else None)
        if g and a:
            out.append(f'| {p} | {len(g)} | {gm[p][1]:.2f} | {len(a)} | {am[p][1]:.2f} | {am[p][1] - gm[p][1]:+.2f} |')
        else:
            out.append(f'| {p} | {len(g)} | {"-" if not g else round(gm[p][1], 2)} | {len(a)} | {"-" if not a else round(am[p][1], 2)} | nie porównywalne |')
    comp = [p for p in pops if gm[p][0] and am[p][0]]
    wsum = sum(gm[p][0] for p in comp)
    G_m = sum(gm[p][0] * gm[p][1] for p in comp) / wsum
    A_std = sum(gm[p][0] * am[p][1] for p in comp) / wsum
    gap = A - G
    within = A_std - G_m
    mix = A - A_std
    out.append(f'\nŚrednia wzr% (T≥5, bez obserwacji po utracie miasta): gracz {G:.2f}, AI {A:.2f}, różnica {gap:+.2f} pp.')
    out.append(f'- składnik „rozmiar miast” (AI częściej większe miasta; ten sam wzr% przy tej samej pop): {mix:+.2f} pp ({mix / gap * 100:.0f}% różnicy)')
    out.append(f'- składnik „ten sam rozmiar” (różnica wzr% przy tej samej pop, ważona rozkładem pop gracza): {within:+.2f} pp ({within / gap * 100:.0f}% różnicy)')
    out.append('- składnik „tempo wzrostu”: 0 pp (mnożnik ×1 po obu stronach; potwierdzone w r1, nie powtarzano)')
    out.append('- składnik „liczba miast”: 0 pp z konstrukcji (wzr% liczony per miasto; liczba miast zmienia tylko sumę pop)')
    return dict(gap=gap, mix=mix, within=within)


if __name__ == '__main__':
    out, summary = [], []
    for label, d in [('NORMALNY (kryterium GOAL)', sys.argv[1]), ('TRUDNY (kontrola)', sys.argv[2])]:
        runs = []
        for seed in SEEDS:
            r = load(d, seed)
            if r is None:
                out.append(f'\n## {label} seed={seed}: BRAK PLIKU (NIE ZMIERZONO)')
                continue
            r['seed'] = seed
            runs.append(r)
            lt = loss_turn(r)
            out.append(f'\nJedyne miasto gracza utracone: {"T%d" % lt if lt else "nie"} (seed={seed}, {label})')
            run_table(label, r, out)
        gp, ap = pooled(runs)
        res = decomposition(gp, ap, out, label)
        if res:
            summary.append((label, res))
    out.append('\n## Podsumowanie rozkładu (T≥5, bez obserwacji po utracie miasta)\n')
    out.append('| wariant | różnica pp | składnik rozmiaru | składnik „ten sam rozmiar” |')
    out.append('|---|---|---|---|')
    for label, res in summary:
        g = res['gap'] or 1
        out.append(f"| {label} | {res['gap']:+.2f} | {res['mix'] / g * 100:.0f}% | {res['within'] / g * 100:.0f}% |")
    open(sys.argv[3], 'w', encoding='utf8').write('\n'.join(out) + '\n')
    print('\n'.join(out))
