import json, os, sys, statistics as st
# uzycie: analyze2.py <katalog-wynikow-normal> <katalog-wynikow-hard> <plik-wyjsciowy.md>
SEEDS = ['42', '7', '123', '4242']
TURNS = [1, 5, 10, 15, 20, 25, 30, 35, 40]

def load(d, seed):
    p = os.path.join(d, f'run-egipt-{seed}-normalny.json')
    return json.load(open(p)) if os.path.exists(p) else None

def kind(c):
    return c.get('ownerKind') or ('gracz' if c['ownerId'] == 0 else 'ai')

def agg(xs):
    if not xs:
        return dict(n=0, pop=0, popAvg=0.0, wzr=0.0, ulam=0.0, nakarm=0.0, adm=0, rozw=0.0)
    return dict(n=len(xs), pop=sum(c['population'] for c in xs),
                popAvg=st.mean(c['population'] for c in xs),
                wzr=st.mean((c.get('wzrostProcent') or 0) for c in xs),
                ulam=st.mean((c.get('wzrostUlamkowy') or 0) for c in xs),
                nakarm=sum(1 for c in xs if c.get('nakarmione')) / len(xs),
                adm=sum(1 for c in xs if c.get('administrator') is True),
                rozw=st.mean((c.get('procentRozwoj') or 0) for c in xs))

def groups(snap):
    cs = snap['dump']['cities']
    g = {'gracz': [], 'ai': [], 'cs': [], 'barb': []}
    for c in cs:
        g.setdefault(kind(c), []).append(c)
    return {k: agg(v) for k, v in g.items()}

out = []
summary = []
for label, d in [('NORMALNY', sys.argv[1]), ('TRUDNY (kontrola)', sys.argv[2])]:
    out.append(f'\n# Trudność: {label}\n')
    for seed in SEEDS:
        r = load(d, seed)
        if r is None:
            out.append(f'## seed={seed}: BRAK PLIKU (NIE ZMIERZONO)\n'); continue
        status = 'DONE' if r.get('done') else f"NIEKOMPLETNE: {str(r.get('error', ''))[:160]}"
        out.append(f'## seed={seed} status={status} snapshots={len(r["perTurn"])}')
        out.append('| tura | gracz miasta | gracz pop | gracz wzr% | gracz ułamek | gracz rozwój% | gracz nauka | gracz era | AI-cyw. miasta | AI pop/miasto | AI wzr% | AI ułamek | AI rozwój% | AI admin | miasta-państwa | barbarzyńcy |')
        out.append('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|')
        snaps = {s['turn']: s for s in r['perTurn']}
        for t in TURNS:
            if t not in snaps:
                continue
            s = snaps[t]; g = groups(s); p = g['gracz']; a = g['ai']; cs = g['cs']; b = g['barb']
            pl = s['dump'].get('player') or {}
            out.append(f"| T{t} | {p['n']} | {p['pop']} | {p['wzr']:.2f} | {p['ulam']:.3f} | {p['rozw']:.0f} | {pl.get('nauka', 'NIE ZMIERZONO')} | {pl.get('era', '-')} | {a['n']} | {a['popAvg']:.2f} | {a['wzr']:.2f} | {a['ulam']:.3f} | {a['rozw']:.0f} | {a['adm']} | {cs['n']} | {b['n']} |")
        last = r['perTurn'][-1]
        summary.append((label, seed, last['turn'], groups(last)))
out.append('\n# Podsumowanie ostatniej tury (gracz vs AI-cywilizacje)\n')
out.append('| trudność | seed | tura | gracz miast | gracz pop/miasto | AI-cyw. miast | AI pop/miasto | gracz wzr% | AI wzr% | miasta-państwa | barbarzyńcy |')
out.append('|---|---|---|---|---|---|---|---|---|---|---|')
for label, seed, t, g in summary:
    p, a = g['gracz'], g['ai']
    out.append(f"| {label} | {seed} | T{t} | {p['n']} | {p['popAvg']:.2f} | {a['n']} | {a['popAvg']:.2f} | {p['wzr']:.2f} | {a['wzr']:.2f} | {g['cs']['n']} | {g['barb']['n']} |")
open(sys.argv[3], 'w', encoding='utf8').write('\n'.join(out) + '\n')
print('\n'.join(out))
