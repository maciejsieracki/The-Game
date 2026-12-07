import json, os, sys, statistics as st
# uzycie: cause-r3.py <katalog-normal> <katalog-hard>
# Kandydaci przyczyn przy tym samym rozmiarze miasta (T5..T40, bez obserwacji po utracie miasta):
# administrator (AI), poziom racji (AI vs gracz), nakarmienie, irygacja (lacznie, per wlasciciel).
SEEDS = ['42', '7', '123', '4242']


def load(d, seed):
    p = os.path.join(d, f'run-egipt-{seed}-normalny.json')
    return json.load(open(p)) if os.path.exists(p) else None


def kind(c):
    return c.get('ownerKind') or ('gracz' if c['ownerId'] == 0 else 'ai')


def loss_turn(r):
    for s in r['perTurn']:
        if not any(kind(c) == 'gracz' for c in s['dump']['cities']):
            return s['turn']
    return None


def collect(d):
    rows = []
    for seed in SEEDS:
        r = load(d, seed)
        if r is None:
            continue
        lt = loss_turn(r)
        for s in r['perTurn']:
            if s['turn'] < 5 or (lt is not None and s['turn'] >= lt):
                continue
            for c in s['dump']['cities']:
                if c.get('wzrostProcent') is None:
                    continue
                rows.append(dict(k=kind(c), pop=c['population'], w=c['wzrostProcent'], adm=c.get('administrator') is True,
                                 racja=c.get('poziomRacji'), nakarm=c.get('nakarmione') is True, owner=c['ownerId'],
                                 ulam=c.get('wzrostUlamkowy')))
    return rows


def mean(xs):
    xs = list(xs)
    return round(st.mean(xs), 2) if xs else None


def split(rows, label, key, test):
    out = []
    for p in (1, 2, 3, 4, 5):
        a = [r['w'] for r in rows if r['k'] == 'ai' and r['pop'] == p and test(r)]
        b = [r['w'] for r in rows if r['k'] == 'ai' and r['pop'] == p and not test(r)]
        out.append(f'| {label} | pop {p} | {len(a)} | {mean(a)} | {len(b)} | {mean(b)} |')
    return out


if __name__ == '__main__':
    out = []
    for label, d in [('NORMALNY', sys.argv[1]), ('TRUDNY', sys.argv[2])]:
        rows = collect(d)
        out.append(f'\n### {label}: AI przy tym samym rozmiarze — z administratorem vs bez\n')
        out.append('| wariant | rozmiar | AI z adm: n | AI z adm wzr% | AI bez adm: n | AI bez adm wzr% |')
        out.append('|---|---|---|---|---|---|')
        out += split(rows, label, 'adm', lambda r: r['adm'])
        out.append(f'\n### {label}: AI przy tym samym rozmiarze — nakarmione vs nienakarmione (poziom racji rozkładowo)\n')
        out.append('| wariant | rozmiar | AI nakarm: n | wzr% | AI nie-nakarm: n | wzr% |')
        out.append('|---|---|---|---|---|---|')
        out += split(rows, label, 'nakarm', lambda r: r['nakarm'])
        out.append(f'\n### {label}: gracz vs AI przy tym samym rozmiarze, poziom racji\n')
        out.append('| rozmiar | gracz: racja (śr.) | gracz wzr% | AI: racja (śr.) | AI wzr% |')
        out.append('|---|---|---|---|---|')
        for p in (1, 2, 3, 4, 5):
            g = [r for r in rows if r['k'] == 'gracz' and r['pop'] == p]
            a = [r for r in rows if r['k'] == 'ai' and r['pop'] == p]
            out.append(f"| {p} | {mean([r['racja'] for r in g]) if g else '-'} | {mean([r['w'] for r in g]) if g else '-'} | {mean([r['racja'] for r in a]) if a else '-'} | {mean([r['w'] for r in a]) if a else '-'} |")
    print('\n'.join(out))
