import json, gzip, sys

S = sys.argv[1]


def load(v, d, s):
    return json.load(gzip.open(f'{S}/surowe/{v}-{d}-{s}.json.gz'))


for d in ['easy', 'normal', 'hard']:
    for s in ['42', '7']:
        for v in ['B', 'C']:
            R = load(v, d, s)
            byturn = {x['turn']: {c['id']: c for c in x['dump']['cities']} for x in R['perTurn']}
            turns = sorted(byturn)
            ev = []
            pl = [sum(1 for c in byturn[t].values() if c.get('ownerKind') == 'gracz') for t in turns]
            for a, b in zip(turns, turns[1:]):
                for i, c in byturn[b].items():
                    p = byturn[a].get(i)
                    if p and p.get('ownerKind') == 'gracz' and c.get('ownerKind') != 'gracz':
                        ev.append((b, i, c.get('ownerKind'), p.get('population'), c.get('population')))
            gain = []
            for a, b in zip(turns, turns[1:]):
                for i, c in byturn[b].items():
                    p = byturn[a].get(i)
                    if p is None and c.get('ownerKind') == 'gracz':
                        gain.append((b, i))
            print(d, s, v, 'utrata miast gracza (tura,id,nowy wlasciciel,pop przed,pop po):', ev, 'nowe miasta gracza:', gain, 'plN T10,20,30,40:', [pl[turns.index(t)] for t in (10, 20, 30, 40) if t in byturn])
