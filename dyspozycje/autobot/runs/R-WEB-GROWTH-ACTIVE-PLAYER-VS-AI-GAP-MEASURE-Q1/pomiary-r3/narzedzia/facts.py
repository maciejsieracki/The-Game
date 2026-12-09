import json, sys, collections
for f in sys.argv[1:]:
    d = json.load(open(f))
    a = d.get('active', {})
    pt = d['perTurn']
    last = pt[-1]
    print('==', f.split('/')[-1], 'seed', d.get('seed'), 'diff', d['settings']['gameDifficulty'], 'T_last', last['turn'], 'done', d.get('done'), 'err', str(d.get('error'))[:60])
    print(' founded:', [(x['tag'], x['q'], x['r']) for x in a.get('founded', [])])
    ok_att = [(x['tag'], x['praca'], x['maxPop']) for x in a.get('attempts', []) if x.get('ok')]
    print(' ok attempts (tag, praca, maxPop):', ok_att)
    acts = collections.Counter((x['action']) for x in (d.get('actions') or []))
    print(' actions:', dict(acts), [(x['turn'], x.get('typeId')) for x in (d.get('actions') or []) if x['action'] == 'disband'])
    ncity = [(s['turn'], sum(1 for c in s['dump']['cities'] if c['ownerKind'] == 'gracz')) for s in pt]
    chg = [ncity[0]] + [ncity[i] for i in range(1, len(ncity)) if ncity[i][1] != ncity[i - 1][1]]
    print(' player city count changes (turn,n):', chg)
    pc = [c for c in last['dump']['cities'] if c['ownerKind'] == 'gracz']
    print(' final player cities:', [(c['id'], c['population'], len(c.get('built') or []), c.get('built')) for c in pc])
    # pop timeline sampled
    for s in pt:
        if s['turn'] in (10, 20, 30, 38, 40):
            print('  T', s['turn'], [(c['population'], round(c.get('wzrostProcent') or 0, 1)) for c in s['dump']['cities'] if c['ownerKind'] == 'gracz'])
    st = d.get('stalls') or []
    print(' stalls:', len(st))
