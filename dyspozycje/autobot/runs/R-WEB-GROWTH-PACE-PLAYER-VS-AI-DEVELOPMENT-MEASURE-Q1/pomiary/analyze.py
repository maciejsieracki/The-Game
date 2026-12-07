import json, os, statistics as st
OUT = '/tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad/growth-b1/out'
SEEDS = ['42', '7', '123', '4242']
PACES = ['wolny', 'normalny', 'wysoki']
TURNS = [1, 5, 10, 15, 20, 25, 30, 35, 40]

def load(seed, pace):
    p = os.path.join(OUT, f'run-egipt-{seed}-{pace}.json')
    if not os.path.exists(p):
        return None
    return json.load(open(p))

def row(snap):
    cs = snap['dump']['cities']
    pl = [c for c in cs if c['ownerId'] == 0]
    ai = [c for c in cs if c['ownerId'] != 0 and c['ownerId'] != -1]
    def agg(xs):
        if not xs:
            return dict(n=0, pop=0, popAvg=0.0, wzr=0.0, ulam=0.0, nakarm=0.0)
        return dict(
            n=len(xs),
            pop=sum(c['population'] for c in xs),
            popAvg=st.mean(c['population'] for c in xs),
            wzr=st.mean((c.get('wzrostProcent') or 0) for c in xs),
            ulam=st.mean((c.get('wzrostUlamkowy') or 0) for c in xs),
            nakarm=sum(1 for c in xs if c.get('nakarmione')) / len(xs),
        )
    return agg(pl), agg(ai)

lines = []
summary = {}
for pace in PACES:
    for seed in SEEDS:
        d = load(seed, pace)
        if d is None:
            lines.append(f'## pace={pace} seed={seed}: BRAK PLIKU (NIE ZMIERZONO)')
            continue
        status = 'DONE' if d.get('done') else f"NIEKOMPLETNE error={d.get('error','-')[:120]}"
        lines.append(f'## pace={pace} seed={seed} status={status} snapshots={len(d["perTurn"])} owners={len(d.get("owners", []))}')
        lines.append('| tura | gracz miasta | gracz pop | gracz wzr% | gracz ułamek | gracz nakarm.% | AI miasta | AI pop/miasto | AI wzr% | AI ułamek | AI nakarm.% |')
        lines.append('|---|---|---|---|---|---|---|---|---|---|---|')
        snaps = {s['turn']: s for s in d['perTurn']}
        for t in TURNS:
            if t not in snaps:
                continue
            p, a = row(snaps[t])
            lines.append(f"| T{t} | {p['n']} | {p['pop']} | {p['wzr']:.2f} | {p['ulam']:.3f} | {p['nakarm']*100:.0f} | {a['n']} | {a['popAvg']:.2f} | {a['wzr']:.2f} | {a['ulam']:.3f} | {a['nakarm']*100:.0f} |")
        last = d['perTurn'][-1]
        p, a = row(last)
        summary[f'{pace}-{seed}'] = dict(turn=last['turn'], player=p, ai=a)
lines.append('')
lines.append('## Podsumowanie ostatniej tury (pop/miasto i wzrost %)')
lines.append('| pace | seed | tura | gracz miast | gracz pop/miasto | AI miast | AI pop/miasto | gracz wzr% | AI wzr% |')
lines.append('|---|---|---|---|---|---|---|---|---|')
for k, v in summary.items():
    pace, seed = k.split('-', 1)
    p, a = v['player'], v['ai']
    lines.append(f"| {pace} | {seed} | T{v['turn']} | {p['n']} | {p['popAvg']:.2f} | {a['n']} | {a['popAvg']:.2f} | {p['wzr']:.2f} | {a['wzr']:.2f} |")
open(os.path.join(os.path.dirname(OUT), 'tabela.md'), 'w', encoding='utf8').write('\n'.join(lines) + '\n')
print('\n'.join(lines))
