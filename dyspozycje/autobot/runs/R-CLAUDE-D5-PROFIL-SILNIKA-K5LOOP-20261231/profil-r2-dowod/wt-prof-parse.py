import glob, re, collections, os
FR = re.compile(r'^#(\d+)\s+(?:0x[0-9a-f]+ in )?(.*?)(?: \(.*?\))?(?: at (\S+):(\d+))?\s*$')
files = sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'probki', 's*.txt')))
n_used = 0; n_bfs = 0; n_all = 0
inner = collections.Counter(); bfs_lines = collections.Counter(); bfs_inner = collections.Counter(); hot_fn = collections.Counter()
for f in files:
    txt = open(f, errors='replace').read()
    blocks = re.split(r'\n(?=Thread \d+)', txt)
    frames = None
    for b in blocks:
        if not b.startswith('Thread'):
            continue
        fr = [l for l in b.split('\n') if l.startswith('#')]
        if any('p6_k5loop_wiring_a_pin.rs' in l or 'siege_' in l or 'civ_engine' in l or 'src/domain' in l for l in fr):
            frames = fr; break
    n_all += 1
    if frames is None:
        continue
    n_used += 1
    parsed = []
    for l in frames:
        m = re.search(r'^#\d+\s+(?:0x[0-9a-f]+ in )?(.*)$', l)
        body = m.group(1) if m else l
        at = re.search(r' at (\S+?):(\d+)', body)
        fn = re.sub(r' \(.*$', '', body.split(' at ')[0]).strip()
        parsed.append((fn, at.group(1) if at else None, int(at.group(2)) if at else None))
    # innermost project (src/) frame
    proj = [p for p in parsed if p[1] and p[1].startswith('src/')]
    if proj:
        fn, fl, ln = proj[0]
        inner[f'{fl}:{ln} {fn[:60]}'] += 1
    if any('first_step_along_path_to_attack' in p[0] for p in parsed):
        n_bfs += 1
        bp = [p for p in parsed if 'first_step_along_path_to_attack' in p[0]]
        # innermost frame inside BFS function
        idx = parsed.index(bp[0])
        inside = [p for p in parsed[:idx] if p[1] and p[1].startswith('src/')]
        if inside:
            bfs_inner[f'{inside[0][1]}:{inside[0][2]} {inside[0][0][:50]}'] += 1
    for p in parsed:
        if p[1] and p[1].startswith('src/domain/siege_tactics_pathstep'):
            bfs_lines[f'{p[1]}:{p[2]}'] += 1
print('samples', len(files), 'with worker stack', n_used, 'BFS inclusive', n_bfs)
print('--- innermost project frame (top 25)')
for k, v in inner.most_common(25): print(v, k)
print('--- innermost project frame inside BFS (top 15)')
for k, v in bfs_inner.most_common(15): print(v, k)
print('--- pathstep lines appearing in stacks (inclusive, top 15)')
for k, v in bfs_lines.most_common(15): print(v, k)
