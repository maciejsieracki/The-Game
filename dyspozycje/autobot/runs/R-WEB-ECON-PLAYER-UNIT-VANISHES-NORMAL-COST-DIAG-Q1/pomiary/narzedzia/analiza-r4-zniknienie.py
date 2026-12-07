# analiza-r4-zniknienie.py - zestawienie tur, w których znika jednostka gracza (owner 0),
# z przyczynami z unitFlow oraz z dziennikiem usunięć po bitwie (pbLoss).
# Uzycie: python3 -I analiza-r4-zniknienie.py <katalog z run-egipt-*.json>
import json, glob, os, sys

d = sys.argv[1]
for f in sorted(glob.glob(os.path.join(d, 'run-egipt-*.json'))):
    r = json.load(open(f, encoding='utf8'))
    print('==', os.path.basename(f), 'seed', r.get('seed'), 'errors', r.get('errors'))
    for e in r.get('perTurn', []):
        pb = e.get('pbLoss') or []
        uf = e.get('unitFlow')
        przyczyny = None
        if uf and not uf.get('baseline'):
            for o in uf.get('owners', []):
                if o.get('owner') == 0 and (o.get('zniknietePrzyczyny') or o.get('zniknieteBezPrzyczyny')):
                    przyczyny = (o.get('zniknietePrzyczyny'), o.get('zniknieteBezPrzyczyny'))
        gracz = [p for p in pb if p.get('owner') == 0 or str(p.get('id', '')).startswith('diffbonus_1_0_')]
        if przyczyny or gracz:
            print('  T', e['turn'], 'unitFlow owner0 (przyczyny, bez przyczyny):', przyczyny)
            for p in gracz:
                print('     usunieta jednostka gracza:', p.get('typeId'), p.get('id'))
