import os, re, sys
ROOT = sys.argv[1]
GRA = os.path.join(ROOT, 'gra')
corpus = []
for dp, dns, fns in os.walk(GRA):
    dns[:] = [d for d in dns if d not in ('node_modules', '_backup', 'dist')]
    for f in fns:
        if f.endswith(('.ts', '.tsx', '.js', '.jsx', '.html', '.json', '.md', '.mjs', '.cjs', '.css')):
            try:
                corpus.append(open(os.path.join(dp, f), encoding='utf-8', errors='ignore').read())
            except Exception:
                pass
blob = '\n'.join(corpus)
norm = lambda s: re.sub(r'\s+', ' ', s).strip()
blob_n = norm(blob)
PH = re.compile(r'\{\s*\$[A-Za-z0-9_]+\s*\}')
rows = []
for fn in sorted(os.listdir(os.path.join(ROOT, 'locales/pl'))):
    if not (fn.startswith('ui-city') and fn.endswith('.ftl')):
        continue
    section = None
    for i, line in enumerate(open(os.path.join(ROOT, 'locales/pl', fn), encoding='utf-8'), 1):
        s = line.rstrip('\n')
        m = re.match(r'^# (src/ui/cityPanel/\S+)', s)
        if m:
            section = m.group(1); continue
        if s.startswith('#') or not s.strip():
            if s.strip() == '' : section = section if section else None
            continue
        m = re.match(r'^([A-Za-z0-9_-]+)\s*=\s*(.*)$', s)
        if not m or section is None:
            continue
        key, val = m.group(1), m.group(2)
        frags = [f.strip() for f in PH.split(val) if len(f.strip()) >= 3]
        if not frags:
            verdict = 'BEZ-FRAGMENTU'
        else:
            missing = [f for f in frags if norm(f) not in blob_n]
            verdict = 'OK' if not missing else 'NIE-W-GRA: ' + ' | '.join(missing)[:160]
        rows.append((fn, i, section, key, val, verdict))
ok = [r for r in rows if r[5] == 'OK']
bad = [r for r in rows if r[5].startswith('NIE')]
bez = [r for r in rows if r[5] == 'BEZ-FRAGMENTU']
print(f'KLUCZE_CITYPANEL_PL={len(rows)} OK={len(ok)} NIE_W_GRA={len(bad)} BEZ_FRAGMENTU={len(bez)}')
for r in bad:
    print(f'{r[0]}:{r[1]} [{r[2]}] {r[3]} = {r[4]}  => {r[5]}')
for r in bez:
    print(f'{r[0]}:{r[1]} [{r[2]}] {r[3]} = {r[4]}  => {r[5]}')
