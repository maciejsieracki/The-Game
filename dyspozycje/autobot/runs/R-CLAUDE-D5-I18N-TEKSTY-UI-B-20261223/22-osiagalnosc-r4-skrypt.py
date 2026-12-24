import re, os, sys, json
FRONT = sys.argv[1]  # src-tauri/frontend-v2 (kopia worktree)
SRC = os.path.join(FRONT, 'src')
IMP = re.compile(r"""(?:import\s+(?:type\s+)?[^'"`;]*?\s+from\s+|import\s+|export\s+[^'"`;]*?\s+from\s+|import\(\s*)['"]([^'"]+)['"]""", re.S)
def resolve(base_dir, spec):
    if not spec.startswith('.'):
        return None
    p = os.path.normpath(os.path.join(base_dir, spec))
    for cand in [p, p + '.ts', p + '.tsx', p + '.mjs', p + '.js', os.path.join(p, 'index.ts'), os.path.join(p, 'index.js')]:
        if os.path.isfile(cand):
            return os.path.normpath(cand)
    return None
def strip_comments(s):
    s = re.sub(r'/\*.*?\*/', '', s, flags=re.S)
    s = re.sub(r'(?m)^\s*//.*$', '', s)
    return s
entry = os.path.join(SRC, 'main.ts')
seen = set(); order = []; importers = {}
stack = [entry]
while stack:
    f = stack.pop()
    if f in seen: continue
    seen.add(f); order.append(f)
    txt = strip_comments(open(f, encoding='utf8').read())
    for m in IMP.finditer(txt):
        r = resolve(os.path.dirname(f), m.group(1))
        if r and r.startswith(SRC + os.sep):
            importers.setdefault(r, set()).add(os.path.relpath(f, FRONT))
            if r not in seen: stack.append(r)
rel = sorted(os.path.relpath(f, FRONT) for f in seen)
print('ENTRY index.html -> src/main.ts (import statyczny i dynamiczny)')
print('MODULES_REACHABLE', len(rel))
json.dump({'reachable': rel, 'importers': {os.path.relpath(k, FRONT): sorted(v) for k, v in importers.items()}}, open(sys.argv[2], 'w'), ensure_ascii=False, indent=1)
