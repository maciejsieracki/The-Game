# Extraction of masked scene and ROI values from the job logs of the web compare (wip runs).
# Usage: python3 -I wc_noise_extract.py <log files...>
# Prints per run: scene keys (quality/scene), ROI keys (quality/scene/label), duplicates, unmatched value lines.
import json, re, sys

ANSI = re.compile(r'\x1b\[[0-9;]*m')
TS = re.compile(r'^\d{4}-\d{2}-\d{2}T[\d:.]+Z ')
MASKED = re.compile(r'MASKED MAE=(\S+) RMSE=\S+ BAD%\(>48\)=(\S+) SSIM=(\S+)')
ROI = re.compile(r'^ROI (\S+) \[[^\]]*\] MAE=(\S+) RMSE=\S+ BAD%\(>48\)=(\S+) SSIM=(\S+) .*→ (PASS|FAIL)')
SCENE = re.compile(r'^=== scene (\S*)')
QUAL = re.compile(r'WEB COMPARE quality=(\w+)')

def parse(path):
    scenes = {}      # (quality, scene) -> (mae, bad, ssim)
    rois = {}        # (quality, scene, label) -> (mae, bad, ssim)
    dup_rois = 0
    dup_scenes = 0
    unmatched = []
    quality = None
    scene = None
    with open(path, encoding='utf-8', errors='replace') as f:
        for raw in f:
            line = TS.sub('', ANSI.sub('', raw.rstrip('\n')))
            m = QUAL.search(line)
            if m:
                q = m.group(1).lower()
                if q in ('medium', 'high'):
                    quality = q
                continue
            m = SCENE.match(line)
            if m:
                scene = m.group(1)
                continue
            if quality is None or scene is None:
                continue
            m = MASKED.search(line)
            if m:
                key = (quality, scene, 1)
                while key in scenes:
                    dup_scenes += 1
                    key = (quality, scene, key[2] + 1)
                scenes[key] = tuple(m.group(i) for i in (1, 2, 3))
                continue
            m = ROI.match(line)
            if m:
                key = (quality, scene, m.group(1), 1)
                while key in rois:
                    dup_rois += 1
                    key = (quality, scene, m.group(1), key[3] + 1)
                rois[key] = tuple(m.group(i) for i in (2, 3, 4))
                continue
            if 'MASKED' in line or line.startswith('ROI ') or 'SSIM=' in line:
                unmatched.append(line[:160])
    return {'scenes': scenes, 'rois': rois, 'dup_scenes': dup_scenes, 'dup_rois': dup_rois, 'unmatched': unmatched}

if __name__ == '__main__':
    out = {}
    for p in sys.argv[1:]:
        run = p.rsplit('/', 1)[-1].replace('wc-', '').replace('.log', '')
        r = parse(p)
        out[run] = {
            # occurrence index: 1 = first printed, 2 = the same key printed again later in the same log
            'scenes': {f'{q}/{s}#{k}': v for (q, s, k), v in r['scenes'].items()},
            'rois': {f'{q}/{s}/{l}#{k}': v for (q, s, l, k), v in r['rois'].items()},
            'dup_scenes': r['dup_scenes'], 'dup_rois': r['dup_rois'], 'unmatched': r['unmatched'],
        }
    json.dump(out, sys.stdout)
