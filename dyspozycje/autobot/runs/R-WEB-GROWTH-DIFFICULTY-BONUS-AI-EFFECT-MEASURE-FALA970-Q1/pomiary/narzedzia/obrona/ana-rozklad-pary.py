import json, gzip, sys

S = sys.argv[1]


def load(v, d, s):
    return json.load(gzip.open(f'{S}/surowe/{v}-{d}-{s}.json.gz'))


def snaps(r):
    return {x['turn']: {c['id']: c for c in x['dump']['cities']} for x in r['perTurn']}


def bd(c):
    r = c.get('row') or {}
    return r.get('bd') if isinstance(r, dict) else None


for d in ['normal', 'hard']:
    for s in ['42', '7']:
        B = snaps(load('B', d, s))
        C = snaps(load('C', d, s))
        for t in [10, 20, 30, 40]:
            n = 0
            clean = 0
            mism = []
            for i, cb in B[t].items():
                cc = C[t].get(i)
                if not cc or cb.get('ownerKind') != 'ai' or cc.get('ownerKind') != 'ai':
                    continue
                b1, c1 = bd(cb), bd(cc)
                if not b1 or not c1:
                    continue
                n += 1
                dt = c1['trudnoscGracza'] - b1['trudnoscGracza']
                dbase = c1['paceBaseTotal'] - b1['paceBaseTotal']
                dtot = cc['wzrostProcent'] - cb['wzrostProcent']
                if dbase == dt and abs(dtot - 1.5 * dt) < 1e-9:
                    clean += 1
                else:
                    mism.append((i, dt, dbase, round(dtot, 2)))
            print(d, s, 'T', t, 'pary AI', n, 'zgodne z 1.5*trudnosc:', clean,
                  'niezgodne (id,dTrud,dBase,dTot):', mism[:3], 'liczba niezgodnych', len(mism))
