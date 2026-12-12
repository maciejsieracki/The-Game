"""Offline RC only. Run with a clean checkout, external Vite output and a new stage."""
import argparse
import hashlib
import json
import re
import subprocess
from datetime import datetime, timezone
from pathlib import Path
from tempfile import TemporaryDirectory
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[2]
BASE = '346cb657fc253d68381e0217ed901f9b35f4f75e'
HTML = 'Gra-ROBOCZA.html'
HUB = 'START.html'
MF = 'ROBOCZA-MANIFEST.json'
AUDIO = [f'audio-pack-{n}.js' for n in (1, 2, 3)]
BATTLE = 'Gra-ROBOCZA-POLE-BITWY.html'
CORE = [HTML, HUB, MF, *AUDIO]
PENDING = b'CIV-BUILD-STAMP-PENDING'
ROUTES = {
    'BITWA-DUZA': 'bitwa-duza', 'OBLEZENIE-DUZE': 'oblezenie-duze',
    'MAPA': 'mapa', 'MIASTO': 'miasto', 'WALKA': 'walka', 'ODSKOK': 'odskok',
    'ODSKOK-OBLEZENIE': 'odskok-obl', 'OBLEZENIE-3v3': 'odskok-miasto',
}


def require(ok, name):
    if not ok:
        raise ValueError(name)


def git(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT)


def baseline(name):
    return git('show', BASE + ':gra-robocza/' + name)


def meta(data):
    return dict(md5=hashlib.md5(data).hexdigest(),
                sha256=hashlib.sha256(data).hexdigest(), sizeBytes=len(data))


def stamp(raw, date):
    require(raw.count(PENDING) == 1 and raw.count(b'</body>') == 1, 'input stamp')
    require(b'__dealsLiveDebug' not in raw and b'id="civ-build-stamp"' not in raw,
            'diagnostic or stamped input')
    digest = meta(raw)['md5']
    label = f'{date} PL · MD5 przed stemplem {digest[:12]}'
    tag = (f'<!-- CIV-BUILD-STAMP -->\n<div id="civ-build-stamp" '
           f'title="MD5 przed stemplem: {digest}" hidden '
           'style="position:fixed;bottom:32px;left:6px;z-index:2147483647;display:none;'
           'font:11px/1.3 monospace;background:#111;color:#d4af37;padding:3px 8px;'
           f'pointer-events:none">ROBOCZA · {label}</div>\n<!-- /CIV-BUILD-STAMP -->\n')
    return raw.replace(PENDING, label.encode()).replace(b'</body>', tag.encode()+b'</body>')


def generate_hub(stage, instant):
    # Derive only the route table from the pinned template, never edit the checkout.
    src = baseline('tools/generate-start-hub.cjs').decode()
    for name, param in ROUTES.items():
        old = f"file: 'Gra-ROBOCZA-PLAYTEST-{name}.html', query: ''"
        require(src.count(old) == 1, name)
        src = src.replace(old, f"file: '{HTML}', query: '?playtest={param}'")
    src = src.replace('new Date()', f'new Date({json.dumps(instant)})')
    with TemporaryDirectory(dir=stage) as tmp:
        script = Path(tmp)/'generate-start-hub.cjs'
        script.write_text(src, encoding='utf8')
        subprocess.run(['node', script], cwd=stage, check=True)
    hub = json.loads((stage/MF).read_bytes())
    targets = [HTML+'?skipMenuRedirect=1', HTML, *[HTML+'?playtest='+v for v in ROUTES.values()]]
    require([b['href'] for b in hub['bundles']] == targets, 'manifest routes')
    require(re.findall(r'href="([^"]+)"', (stage/HUB).read_text(encoding='utf8')) == targets,
            'START routes')
    return hub


def build(dist, stage, rollback, instant):
    dt = datetime.strptime(instant, '%Y-%m-%dT%H:%M:%SZ').replace(tzinfo=timezone.utc)
    date = dt.astimezone(ZoneInfo('Europe/Warsaw')).strftime('%Y-%m-%d %H:%M')
    stage.mkdir(mode=0o700)
    raw = (dist/'index.html').read_bytes()
    data = stamp(raw, date)
    (stage/HTML).write_bytes(data)
    for name in AUDIO:
        content = (dist/name).read_bytes()
        require(content == baseline(name), name)
        (stage/name).write_bytes(content)
    art = git('ls-tree', '-r', '--name-only', BASE+':gra-robocza', 'event-art-f974').decode().splitlines()
    require(len(art) == 4, 'art')
    (stage/'event-art-f974').mkdir()
    for name in [BATTLE, *art]:
        (stage/name).write_bytes(baseline(name))
    hub = generate_hub(stage, instant)
    def record(name):
        return dict(file=name, **meta((stage/name).read_bytes()))
    restore = []
    for name in CORE:
        file = rollback/name
        require(not file.is_symlink() and file.read_bytes() == baseline(name), 'rollback '+name)
        restore.append(dict(file=name, **meta(file.read_bytes())))
    prev = dict(meta(baseline(HTML)), wave=994, publicationCommit=BASE)
    current = meta(data)
    require(current != meta(baseline(HTML)), 'unchanged')
    source = git('rev-parse', 'HEAD').decode().strip()
    hub.update(current)
    hub.update(schema='hutnictwo-git-rc1', wave=995, releaseState='ROBOCZA FALA 995 — RC',
               releaseScope='FALA 995 — Hutnictwo żelaza, Civpedia, START i stempel',
               buildStamp=date, generatedUTC=instant, source=source, preStamp=meta(raw),
               bundle=HTML, bundleMd5=current['md5'], bundleSha256=current['sha256'],
               bundleBytes=len(data), startMetadata=record(HUB),
               sidecars=[record(n) for n in AUDIO], battleBundle=record(BATTLE),
               eventArtSidecars=[record(n) for n in art],
               previousRelease=prev, immediatePreviousRelease=prev,
               rollbackPlan=dict(method='Restore F994 files via a new commit',
                                 previousPublicationCommit=BASE, previousBundleBytes=prev['sizeBytes'],
                                 previousBundleMd5=prev['md5'], previousBundleSha256=prev['sha256'],
                                 restore=restore),
               publishPlan=dict(status='RC ONLY', sourceCommit=source))
    (stage/MF).write_text(json.dumps(hub, ensure_ascii=False, indent=2)+'\n', encoding='utf8')


def verify(dist, stage, rollback):
    current = json.loads((stage/MF).read_bytes())
    with TemporaryDirectory() as tmp:
        expected = Path(tmp)/'expected'
        build(dist, expected, rollback, current['generatedUTC'])
        require(sorted(p.relative_to(stage) for p in stage.rglob('*')) ==
                sorted(p.relative_to(expected) for p in expected.rglob('*')), 'inventory')
        for f in expected.rglob('*'):
            target = stage/f.relative_to(expected)
            require(not target.is_symlink(), target.name)
            if f.is_file():
                require(f.read_bytes() == target.read_bytes(), 'content '+target.name)
    subprocess.run(['node', ROOT/'gra/tools/verify-robocza-bundle.cjs',
                    'CIV-BUNDLE-MARKER-map-perf-20260705-c3', stage], check=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('action', choices=['create', 'verify'])
    for arg in ['dist', 'stage', 'rollback']:
        parser.add_argument(arg, type=Path)
    args = parser.parse_args()
    require(not git('status', '--porcelain'), 'dirty checkout')
    git('merge-base', '--is-ancestor', BASE, 'HEAD')
    folder = args.stage.resolve()
    require(not folder.is_relative_to(ROOT) and not args.stage.is_symlink(), 'external stage only')
    if args.action == 'create':
        build(args.dist, folder, args.rollback, datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'))
    verify(args.dist, folder, args.rollback)
