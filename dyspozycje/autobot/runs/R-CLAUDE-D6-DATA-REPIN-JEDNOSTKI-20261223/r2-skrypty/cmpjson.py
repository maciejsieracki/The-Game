import json, sys
a = json.load(open(sys.argv[1])); b = json.load(open(sys.argv[2]))
diffs = []
def walk(x, y, path):
    if type(x) != type(y):
        diffs.append((path, repr(x)[:120], repr(y)[:120])); return
    if isinstance(x, dict):
        for k in sorted(set(x) | set(y)):
            if k not in x or k not in y:
                diffs.append((path + '/' + k, 'missing-in-A' if k not in x else 'present', 'missing-in-B' if k not in y else 'present'))
            else:
                walk(x[k], y[k], path + '/' + k)
    elif isinstance(x, list):
        if len(x) != len(y):
            diffs.append((path, f'len {len(x)}', f'len {len(y)}'))
        for i, (p, q) in enumerate(zip(x, y)):
            walk(p, q, f'{path}[{i}]')
    else:
        if x != y:
            diffs.append((path, repr(x)[:120], repr(y)[:120]))
walk(a, b, '')
print('TOTAL_DIFFS', len(diffs))
for d in diffs[:int(sys.argv[3]) if len(sys.argv) > 3 else 30]:
    print(d)
