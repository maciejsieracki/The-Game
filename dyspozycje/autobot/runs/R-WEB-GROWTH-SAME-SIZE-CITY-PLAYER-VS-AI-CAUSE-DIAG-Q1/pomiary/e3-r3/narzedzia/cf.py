import json, os, sys, statistics as st
# uzycie: cf.py <katalog> <plik-wyjsciowy.md> [tmin] [tmax]
# Rachunek kontrfaktyczny na SUROWYCH zrzutach: dla kazdej obserwacji miasta GRACZA (T w [tmin,tmax])
# podmieniamy po jednym skladniku na srednia AI tego samego rozmiaru (pop przed tura) i liczymy WZROST% po tempie.
# Nie jest to eksperyment w grze (te sa w katalogu kontroli), tylko arytmetyka wzoru silnika na zmierzonych skladnikach.
D = sys.argv[1]
OUTF = sys.argv[2]
TMIN = int(sys.argv[3]) if len(sys.argv) > 3 else 5
TMAX = int(sys.argv[4]) if len(sys.argv) > 4 else 40
PACE = 1.5
COMP = ['racje', 'maleMiasto', 'spichlerz', 'zdrowie', 'szczescie', 'cywilizacja', 'trudnoscGracza', 'zaopatrzenie']
G, A = [], []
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
            pp = prev.get(c['id'])
            row = c.get('row')
            if k not in ('gracz', 'ai') or pp is None or not row or not row.get('bd') or not c.get('szLines') or s['turn'] < TMIN or s['turn'] > TMAX:
                continue
            (G if k == 'gracz' else A).append((pp['population'], c))
        prev = cur


def mean(xs):
    return st.mean(xs) if xs else 0.0


def pace(x):
    return x * PACE if x > 0 else x


def line(c, i):
    return next((l['value'] for l in c['szLines'] if l['id'] == i), 0.0)


def pre(c):
    bd = c['row']['bd']
    return bd.get('paceBaseTotal', bd['total'])


ids = ['kultura', 'religia', 'wysokie_podatki', 'zaopatrzenie_obywateli', 'budynki', 'wealth', 'osiedle', 'wojna']
# srednie AI per pop
aipop = {}
for p, c in A:
    aipop.setdefault(p, []).append(c)
out = [f'# Rachunek kontrfaktyczny (arytmetyka wzoru na zmierzonych skladnikach), T{TMIN}-{TMAX}, {os.path.basename(os.path.normpath(D))}\n']
gs = [(p, c) for p, c in G if p in aipop]
out.append(f'Obserwacje miasta gracza z porownywalnym rozmiarem AI: {len(gs)} (z {len(G)}). Tempo x{PACE} (tylko wartosci dodatnie).\n')
if not gs:
    out.append('BRAK DANYCH')
else:
    base_post = mean([c['row']['bd']['total'] for _, c in gs])
    base_pre = mean([pre(c) for _, c in gs])
    ai_post = mean([mean([c['row']['bd']['total'] for c in aipop[p]]) for p, _ in gs])
    ai_pre = mean([mean([pre(c) for c in aipop[p]]) for p, _ in gs])
    out.append(f'Gracz: przed tempem {base_pre:.2f} pp, po tempie {base_post:.2f} pp. AI (ten sam rozmiar): przed {ai_pre:.2f}, po {ai_post:.2f}. Luka po tempie: {ai_post - base_post:+.2f} pp.\n')
    out.append('| podmieniony skladnik gracza na srednia AI tego samego rozmiaru | WZROST% gracza po podmianie (po tempie) | przyrost wzglednie do bazy gracza (pp) | czesc luki zamknieta |')
    out.append('|---|---|---|---|')
    gap = ai_post - base_post

    def run(label, fn):
        vals = []
        for p, c in gs:
            vals.append(pace(fn(p, c)))
        v = mean(vals)
        out.append(f'| {label} | {v:.2f} | {v - base_post:+.2f} | {100 * (v - base_post) / gap:.0f}% |')
        return v

    def comp_ai(p, k):
        return mean([c['row']['bd'].get(k, 0) for c in aipop[p]])

    for k in COMP:
        if k in ('maleMiasto', 'zdrowie'):
            continue
        run(f'{k} -> srednia AI', lambda p, c, k=k: pre(c) - c['row']['bd'].get(k, 0) + comp_ai(p, k))

    # szczescie: podmiana pojedynczej linii (punkty) i przeliczenie floor(netto/10)
    def szcz_pts(c):
        return max(0.0, c['szczescie'] or 0.0)

    def szcz_sub(p, c, lines):
        d = sum(mean([line(a, i) for a in aipop[p]]) - line(c, i) for i in lines)
        new = max(0.0, (c['szczescie'] or 0.0) + d)
        return pre(c) - (int(szcz_pts(c) // 10)) + int(new // 10)

    for lab, lines in (('Szczescie: linia Kultura (AI +10 wg ustawienia kultury AI)', ['kultura']),
                       ('Szczescie: linia Religia', ['religia']),
                       ('Szczescie: linia Wysokie podatki', ['wysokie_podatki']),
                       ('Szczescie: linia Zaopatrzenie obywateli', ['zaopatrzenie_obywateli']),
                       ('Szczescie: linie Budynki + Wealth + Osiedle', ['budynki', 'wealth', 'osiedle']),
                       ('Szczescie: WSZYSTKIE linie', ids)):
        run(lab, lambda p, c, lines=lines: szcz_sub(p, c, lines))
    run('trudnoscGracza (+1 gracza) -> 0 jak AI', lambda p, c: pre(c) - c['row']['bd'].get('trudnoscGracza', 0))
    run('racje + szczescie + zaopatrzenie + spichlerz -> srednia AI (wszystko poza premiami cywilizacji/trudnosci)',
        lambda p, c: pre(c) - sum(c['row']['bd'].get(k, 0) for k in ('racje', 'szczescie', 'zaopatrzenie', 'spichlerz')) + sum(comp_ai(p, k) for k in ('racje', 'szczescie', 'zaopatrzenie', 'spichlerz')))
open(OUTF, 'w', encoding='utf8').write('\n'.join(out) + '\n')
print('\n'.join(out))
