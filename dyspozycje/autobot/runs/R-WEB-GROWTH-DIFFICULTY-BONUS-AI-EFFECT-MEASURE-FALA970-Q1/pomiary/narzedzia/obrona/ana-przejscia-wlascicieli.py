import json, gzip, sys
from collections import Counter

S = sys.argv[1]


def load(v, d, s):
    return json.load(gzip.open(f'{S}/surowe/{v}-{d}-{s}.json.gz'))


def snaps(r):
    return {x['turn']: {c['id']: c for c in x['dump']['cities']} for x in r['perTurn']}


for d in ['normal', 'hard']:
    for s in ['42', '7']:
        for v in ['B', 'C']:
            R = snaps(load(v, d, s))
            turns = sorted(R)
            tot = Counter()
            for a, b in zip(turns, turns[1:]):
                pa, cb = R[a], R[b]
                for i, c in cb.items():
                    p = pa.get(i)
                    if p is None:
                        tot['nowe_id'] += 1
                        if c.get('ownerKind') == 'ai':
                            tot['nowe_id_ai'] += 1
                    elif p.get('ownerKind') != c.get('ownerKind'):
                        tot[f"{p.get('ownerKind')}->{c.get('ownerKind')}"] += 1
                for i in pa:
                    if i not in cb:
                        tot['zniknelo_id'] += 1
            cnt = {t: len(R[t]) for t in (1, 10, 20, 30, 40) if t in R}
            print(d, s, v, 'liczba miast w zrzucie', cnt, 'przejscia T1-40', dict(tot))
