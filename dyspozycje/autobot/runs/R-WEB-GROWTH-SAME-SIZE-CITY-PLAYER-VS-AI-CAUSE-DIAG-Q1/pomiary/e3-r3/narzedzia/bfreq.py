import json, os, sys, collections
D = sys.argv[1]
cnt = {'2-4': collections.Counter(), '5+': collections.Counter()}
n = {'2-4': 0, '5+': 0}
for seed in ['42', '7', '123', '4242']:
    r = json.load(open(os.path.join(D, f'run-egipt-{seed}-normalny.json')))
    for s in r['perTurn']:
        if s['turn'] not in (20, 30, 40):
            continue
        for c in s['dump']['cities']:
            if c.get('ownerKind') != 'ai':
                continue
            b = '2-4' if c['population'] <= 4 else '5+'
            n[b] += 1
            for x in set(c.get('built') or []):
                cnt[b][x] += 1
for b in cnt:
    print(b, n[b], [(k, round(100 * v / n[b])) for k, v in cnt[b].most_common(14)])
