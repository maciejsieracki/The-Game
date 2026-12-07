import json, glob, sys
f = glob.glob(sys.argv[1] + '/run-*-%s-normalny.json' % sys.argv[2])[0]
turns = [int(x) for x in sys.argv[3].split(',')]
d = json.load(open(f))
for p in d['perTurn']:
    if p['turn'] not in turns:
        continue
    hc = [h for h in (p.get('humanCities') or []) if h.get('name') == 'Memfis']
    if not hc:
        continue
    h = hc[0]
    print('T%s pop=%s porPct=%s szPct=%s prawPct=%s' % (p['turn'], h.get('population'), h.get('porPct'), h.get('szPct'), h.get('prawPct')))
    print('  szLines=%s' % json.dumps(h.get('szLines'), ensure_ascii=False)[:600])
    print('  prawLines=%s' % json.dumps(h.get('prawLines'), ensure_ascii=False)[:600])
