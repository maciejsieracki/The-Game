import json, gzip, sys
from collections import Counter

S = sys.argv[1]


def load(v, d, s):
    return json.load(gzip.open(f'{S}/surowe/{v}-{d}-{s}.json.gz'))


def snaps(r):
    return {x['turn']: {c['id']: c for c in x['dump']['cities']} for x in r['perTurn']}


def bd(c):
    r = c.get('row') or {}
    return r.get('bd') if isinstance(r, dict) else None


print('== A: identity total = 1.5*paceBaseTotal; decomposition dBase = dTrud + dOther ==')
for d in ['normal', 'hard']:
    for s in ['42', '7']:
        B = snaps(load('B', d, s)); C = snaps(load('C', d, s))
        for t in [10, 20, 30, 40]:
            n = ident = zeroOther = 0
            for i, cb in B[t].items():
                cc = C[t].get(i)
                if not cc or cb.get('ownerKind') != 'ai' or cc.get('ownerKind') != 'ai':
                    continue
                b1, c1 = bd(cb), bd(cc)
                if not b1 or not c1:
                    continue
                n += 1
                if abs(c1['total'] - 1.5 * c1['paceBaseTotal']) < 0.01 and abs(b1['total'] - 1.5 * b1['paceBaseTotal']) < 0.01:
                    ident += 1
                dt = c1['trudnoscGracza'] - b1['trudnoscGracza']
                dbase = c1['paceBaseTotal'] - b1['paceBaseTotal']
                if dbase == dt:
                    zeroOther += 1
            print(d, s, 'T', t, 'pary', n, 'tozsamosc total=1.5*base:', ident, 'dBase==dTrud (inne skladniki bez zmian):', zeroOther)

print('== B: AI city counts and ownership transitions, bd per run ==')
for d in ['normal', 'hard']:
    for s in ['42']:
        for v in ['B', 'C']:
            R = snaps(load(v, d, s))
            prev = None
            rows = []
            for t in sorted(R):
                cur = R[t]
                ai = [i for i in cur if cur[i].get('ownerKind') == 'ai']
                if prev is not None:
                    tr = Counter()
                    for i, c in cur.items():
                        p = prev.get(i)
                        if p is None:
                            tr['nowe_id'] += 1
                        elif p.get('ownerKind') != c.get('ownerKind'):
                            tr[f"{p.get('ownerKind')}->{c.get('ownerKind')}"] += 1
                    for i in prev:
                        if i not in cur:
                            tr['zniknelo_id'] += 1
                    rows.append((t, len(ai), dict(tr)))
                prev = cur
            for r in rows:
                if r[0] in (10, 11, 12, 15, 20, 25, 28, 29, 30, 31, 32, 35, 40):
                    print(d, s, v, 'T', r[0], 'aiN', r[1], 'przejscia', r[2])
