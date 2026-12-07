import json, sys
r = json.load(open(sys.argv[1]))
print(r.get('error', '')[:200])
print('actions', r.get('actions'))
for s in (r.get('stalls') or [])[:3]:
    print(s['turn'], s['retry'])
    print(s['ctx'])
    print(s['visibleButtons'])
