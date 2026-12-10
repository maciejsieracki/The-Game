import glob, json, os, sys
S = sys.argv[1]
for d in sorted(glob.glob(os.path.join(S, 'res', '*'))):
    js = glob.glob(os.path.join(d, 'seed*.jsonl'))
    if not js:
        print(os.path.basename(d), 'brak'); continue
    recs = [json.loads(l) for l in open(js[0]) if l.strip()]
    ad = [(r['turn'], r['allyDiag']) for r in recs if isinstance(r.get('allyDiag'), dict) and 'err' not in r['allyDiag']]
    last_turn = recs[-1]['turn'] if recs else None
    if not ad:
        print(os.path.basename(d), 'tura', last_turn, 'brak allyDiag'); continue
    lastd = ad[-1][1]
    L = lastd.get('liczniki', {})
    sw_decl = sum(v for k, v in L.items() if k.startswith('sw_declare=ok'))
    sw_nie = sum(v for k, v in L.items() if k.startswith('sw_declare=nie'))
    ally_join = sum(v for k, v in L.items() if k.startswith('joinAllyToWar'))
    wojny_max = max(a['wojnyAiAiPary'] for _, a in ad)
    sojusze_max = max(a['sojuszeAiAi'] for _, a in ad)
    print(os.path.basename(d), 'tura', last_turn, 'rekordy', len(recs),
          '| wspolne wojny zawarte', sw_decl, '(odmowy declare', sw_nie, ') | joinAlly', ally_join,
          '| sojusze AI-AI maks', sojusze_max, '| wojny AI-AI pary maks', wojny_max,
          '| sw liczniki', {k: v for k, v in L.items() if k.startswith('sw_')})
