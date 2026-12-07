import json, glob, sys
d_dir = sys.argv[1]
seeds = sys.argv[2].split(',')
for s in seeds:
    f = glob.glob(d_dir + '/run-*-%s-normalny.json' % s)
    if not f:
        print('brak', s)
        continue
    d = json.load(open(f[0]))
    print('== seed', s, 'done', d.get('done'), 'turns', len(d['perTurn']), 'err', (d.get('error') or '')[:100])
    lastlog = None
    for p in d['perTurn']:
        m = [c for c in p['dump']['cities'] if c.get('name') == 'Memfis']
        c = m[0] if m else {}
        ow = [o for o in (p.get('owner') or []) if o.get('name') == 'Memfis']
        hc = [h for h in (p.get('humanCities') or []) if h.get('name') == 'Memfis']
        h = hc[0] if hc else {}
        ol = ''
        if ow:
            ol = ' LOG_MEMFIS=' + json.dumps([(o['turn'], o['oldOwner'], o['newOwner'], o['path']) for o in ow])[:160]
        print('T%s own=%s pop=%s grace=%s units=%s | porPct=%s szPct=%s prawPct=%s szcz=%s porzadek=%s band=%s%s' % (
            p['turn'], c.get('ownerId'), c.get('population'), c.get('revoltGraceRemaining'), len(p.get('units') or []),
            h.get('porPct'), h.get('szPct'), h.get('prawPct'), h.get('szczescie'), h.get('porzadek'), h.get('bandLabel'), ol))
