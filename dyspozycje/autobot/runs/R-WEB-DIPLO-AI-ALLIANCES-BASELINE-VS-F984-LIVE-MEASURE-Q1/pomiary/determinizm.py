# ALLIANCEMEAS: porownanie dwoch przebiegow tej samej wersji i ziarna (tura po turze), bez pola czasu 'sec'.
# Uzycie: python3 determinizm.py <seed-a.jsonl> <seed-b.jsonl>
import json, sys


def load(p):
    rows = {}
    for line in open(p, encoding='utf-8'):
        if line.strip():
            r = json.loads(line)
            rows[r['turn']] = r
    return rows


def strip(o):
    if isinstance(o, dict):
        return {k: strip(v) for k, v in o.items() if k != 'sec'}
    if isinstance(o, list):
        return [strip(x) for x in o]
    return o


a = load(sys.argv[1])
b = load(sys.argv[2])
common = sorted(set(a) & set(b))
diff = [t for t in common if json.dumps(strip(a[t]), sort_keys=True) != json.dumps(strip(b[t]), sort_keys=True)]
hdiff = [t for t in common if a[t].get('stateHash') != b[t].get('stateHash')]
print(json.dumps({
    'wspolne_tury': [common[0], common[-1], len(common)] if common else None,
    'liczba_roznic_pelnego_rekordu': len(diff), 'roznice_pelnego_rekordu_tury': diff[:10],
    'liczba_roznic_stateHash': len(hdiff), 'roznice_stateHash_tury': hdiff[:10],
    'stateHash_probka': [a[t].get('stateHash') for t in common[:2]],
}, ensure_ascii=False))
