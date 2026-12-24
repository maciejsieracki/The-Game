import json, sys
def strip(o):
    if isinstance(o, dict):
        return {k: strip(v) for k, v in o.items() if k != "pin"}
    if isinstance(o, list):
        return [strip(x) for x in o]
    return o
def diffs(a, b, path=""):
    out = []
    if type(a) != type(b):
        return [f"{path}: type {type(a).__name__} vs {type(b).__name__}"]
    if isinstance(a, dict):
        for k in sorted(set(a) | set(b)):
            if k not in a: out.append(f"{path}/{k}: only in B"); continue
            if k not in b: out.append(f"{path}/{k}: only in A"); continue
            out += diffs(a[k], b[k], f"{path}/{k}")
    elif isinstance(a, list):
        if len(a) != len(b): out.append(f"{path}: len {len(a)} vs {len(b)}")
        for i, (x, y) in enumerate(zip(a, b)):
            out += diffs(x, y, f"{path}[{i}]")
    else:
        if a != b: out.append(f"{path}: {a!r} vs {b!r}")
    return out
a = json.load(open(sys.argv[1])); b = json.load(open(sys.argv[2]))
d = diffs(strip(a), strip(b))
print(f"{sys.argv[1].split('/')[-1]} vs {sys.argv[2].split('/')[-2]}: {len(d)} diffs (pin ignored)")
for x in d[:15]: print("  ", x)
