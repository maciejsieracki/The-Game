# Analiza obrony r2 (Operator HAIKU): porownanie base vs cand w pliku seed4242.jsonl.gz.
# Uruchomienie: python3 -I ana-obrona-r2.py <katalog runs/R-WEB-MEASURE-AI-SHARED-WAR-MEMORY-K-Q1>
# Liczy: rozklad roznic w diag.sojusze (probki, powodyOdmow), roznice zaufania, sledzenie dwoch par,
# tury z wars.aiAi > 8 i ich pary (w tym pary z wlascicielami 22/23 spoza readback 8 owners).
import sys, json, gzip

D = sys.argv[1]


def load(p):
    out = {}
    with gzip.open(p, 'rt') as f:
        for line in f:
            r = json.loads(line)
            out[r['turn']] = r
    return out


b = load(D + '/dane/base-s4242-t100/seed4242.jsonl.gz')
c = load(D + '/dane/cand-s4242-t100/seed4242.jsonl.gz')

# 1. Roznice w diag.sojusze
ndiff = 0
dtops = {}
keyc = {}
eq = comp = hi = lo = 0
for t in sorted(b):
    sb = b[t]['diag']['sojusze']
    sc = c[t]['diag']['sojusze']
    tdiff = False
    for k in set(sb) | set(sc):
        if json.dumps(sb.get(k), sort_keys=True) != json.dumps(sc.get(k), sort_keys=True):
            dtops[k] = dtops.get(k, 0) + 1
            tdiff = True
    ndiff += tdiff
    pb = (sb.get('probyOstatniaTura') or {}).get('probki', [])
    pc = (sc.get('probyOstatniaTura') or {}).get('probki', [])
    for x, y in zip(pb, pc):
        if x == y:
            eq += 1
            continue
        comp += 1
        for k in set(x) | set(y):
            if x.get(k) != y.get(k):
                keyc[k] = keyc.get(k, 0) + 1
        if x.get('zaufanie') != y.get('zaufanie'):
            if y['zaufanie'] > x['zaufanie']:
                hi += 1
            else:
                lo += 1
print('tury z roznica diag.sojusze:', ndiff, 'klucze top-level:', dtops)
print('probki rowne:', eq, 'rozne:', comp, 'zaufanie kandydata wyzsze:', hi, 'nizsze:', lo)
print('roznice per pole w probkach:', keyc)

# 2. Sledzenie dwoch par (proponent, cel) w turach 68-75
for name, d in [('base', b), ('cand', c)]:
    out = []
    for t in range(68, 76):
        for p in (d[t]['diag']['sojusze'].get('probyOstatniaTura') or {}).get('probki', []):
            if (p['proponent'], p['cel']) in [(13, 1), (16, 10)]:
                out.append((t, p['proponent'], p['cel'], round(p['zaufanie'], 2)))
    print(name, out)

# 3. Tury z wars.aiAi > 8
for name, d in [('base', b), ('cand', c)]:
    turns = [t for t in sorted(d) if (d[t].get('wars') or {}).get('aiAi', 0) > 8]
    print(name, 'tury aiAi>8:', turns, 'max aiAi:', max((d[t]['wars'].get('aiAi', 0) for t in d if d[t].get('wars')), default=0))
    for t in turns[:1]:
        pairs = d[t]['wars']['pairs']
        print(name, 't', t, 'liczba pozycji pairs:', len(pairs), 'pary z wlascicielem 22/23:', [x for x in pairs if 22 in x[:2] or 23 in x[:2]])
