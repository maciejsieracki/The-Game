# Noise of the masked and ROI values between wip runs (job logs of "Web vs Rust screenshot comparison").
# Usage: python3 -I wc_noise_stats.py <extract.json>   (output of wc_noise_extract.py, one object per run id)
import json, sys
from itertools import combinations

data = json.load(open(sys.argv[1]))

def spread(runs, part, kind):
    """Max-min of the parsed value per key over the given runs; returns (keys_in_all, keys_differing, max_diff)."""
    keys = set.intersection(*(set(data[r][part]) for r in runs))
    worst = 0.0
    differing = 0
    for key in keys:
        vals = [float(data[r][part][key][kind]) for r in runs]
        d = max(vals) - min(vals)
        if d > 1e-9:
            differing += 1
        worst = max(worst, d)
    return len(keys), differing, worst

def line(name, runs):
    s = spread(runs, 'scenes', 0), spread(runs, 'scenes', 2)
    r = spread(runs, 'rois', 0), spread(runs, 'rois', 2)
    print(f"{name}")
    print(f"  scenes MAE : keys_in_all={s[0][0]} differing={s[0][1]} max_diff={s[0][2]:.2f}")
    print(f"  scenes SSIM: keys_in_all={s[1][0]} differing={s[1][1]} max_diff={s[1][2]:.4f}")
    print(f"  ROI MAE    : keys_in_all={r[0][0]} differing={r[0][1]} max_diff={r[0][2]:.2f}")
    print(f"  ROI SSIM   : keys_in_all={r[1][0]} differing={r[1][1]} max_diff={r[1][2]:.4f}")

SAME = ['51686292978', '51696516916']
SIX = ['51657566815', '51670077299', '51682977901', '51686292978', '51696516916', '51719566092']
print('unique keys per run (scenes / ROI) and duplicate markers (dup_scenes / dup_rois):')
for r in sorted(data):
    print(f"  {r}: {len(data[r]['scenes'])} / {len(data[r]['rois'])}  dup {data[r]['dup_scenes']} / {data[r]['dup_rois']}")
line('pair, same renderer and engine trees: ' + ' '.join(SAME), SAME)
line('six runs of wip: ' + ' '.join(SIX), SIX)
TEN = sorted(data)
line('all 10 runs present in the extract', [r for r in TEN if r in data])
# Per-pair maxima for the six runs (ROI values), to see which pairs carry the differences.
print('pairwise ROI MAE / SSIM differences within the six runs (keys in both):')
for a, b in combinations(SIX, 2):
    keys = set(data[a]['rois']) & set(data[b]['rois'])
    dm = max((abs(float(data[a]['rois'][k][0]) - float(data[b]['rois'][k][0])) for k in keys), default=0)
    ds = max((abs(float(data[a]['rois'][k][2]) - float(data[b]['rois'][k][2])) for k in keys), default=0)
    if dm > 1e-9 or ds > 1e-9:
        print(f"  {a} vs {b}: keys={len(keys)} MAE={dm:.2f} SSIM={ds:.4f}")
