#!/usr/bin/env python3
"""Refresh visible START bundle metadata from its pinned bundle and manifest."""
import hashlib
import json
import re
import sys
from pathlib import Path


def refresh(root: Path) -> None:
    hub = root / 'gra-robocza' / 'START.html'
    manifest_path = root / 'gra-robocza' / 'ROBOCZA-MANIFEST.json'
    manifest = json.loads(manifest_path.read_text(encoding='utf-8'))
    bundle_path = root / 'gra-robocza' / manifest['bundle']
    payload = bundle_path.read_bytes()
    digest = hashlib.md5(payload).hexdigest()
    size = len(payload)
    if (digest, size) != (manifest['bundleMd5'], manifest['bundleBytes']):
        raise ValueError('bundle does not match manifest')
    date = manifest['buildStamp']
    html = hub.read_text(encoding='utf-8')
    html, date_count = re.subn(r'(wygenerowano )[^·]+( · główny bundel <code>)[^<]+(</code>)',
                              lambda m: m.group(1) + date + ' PL' + m.group(2) + digest[:8] + m.group(3), html)
    if date_count != 1:
        raise ValueError('expected one visible build line')
    mb = f'{size / 1_000_000:.2f} MB'
    targets = [item['href'] for item in manifest['bundles']]
    seen = []
    pattern = re.compile(r'(<div class="card-meta">)([^<]+)(</div>)')
    def replace_row(match):
        text = match.group(2)
        for href in targets:
            prefix = href + ' · '
            if text.startswith(prefix):
                seen.append(href)
                return match.group(1) + prefix + mb + ' · md5 ' + digest[:12] + match.group(3)
        return match.group(0)
    html = pattern.sub(replace_row, html)
    if seen != targets:
        raise ValueError(f'visible href inventory mismatch: {seen!r}')
    hub.write_text(html, encoding='utf-8', newline='')
    start_bytes = hub.read_bytes()
    manifest['startMetadata'] = {
        'file': 'START.html', 'md5': hashlib.md5(start_bytes).hexdigest(),
        'sha256': hashlib.sha256(start_bytes).hexdigest(), 'sizeBytes': len(start_bytes),
    }
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


def verify(root: Path) -> None:
    manifest = json.loads((root / 'gra-robocza' / 'ROBOCZA-MANIFEST.json').read_text(encoding='utf-8'))
    hub_path = root / 'gra-robocza' / 'START.html'
    html = hub_path.read_text(encoding='utf-8')
    bundle = (root / 'gra-robocza' / manifest['bundle']).read_bytes()
    digest = hashlib.md5(bundle).hexdigest()
    size = len(bundle)
    assert (digest, size) == (manifest['bundleMd5'], manifest['bundleBytes'])
    assert f"wygenerowano {manifest['buildStamp']} PL · główny bundel <code>{digest[:8]}</code>" in html
    found = re.findall(r'<div class="card-meta">([^<]+)</div>', html)
    rows = [line for line in found if line.startswith(manifest['bundle'] + ('.' if False else '?')) or line.startswith(manifest['bundle'] + ' · ')]
    expected = [item['href'] + f" · {size / 1_000_000:.2f} MB · md5 {digest[:12]}" for item in manifest['bundles']]
    assert rows == expected, (rows, expected)
    hrefs = re.findall(r'<a class="card" href="([^"]+)"', html)
    assert hrefs == [item['href'] for item in manifest['bundles']], (hrefs, manifest['bundles'])
    data = hub_path.read_bytes()
    start = manifest['startMetadata']
    assert start == {'file': 'START.html', 'md5': hashlib.md5(data).hexdigest(),
                     'sha256': hashlib.sha256(data).hexdigest(), 'sizeBytes': len(data)}
    print(f'START metadata OK: {len(expected)} bundle links, {size} bytes, md5 {digest}')
    print(f"START OK: {len(data)} bytes, sha256 {start['sha256']}")

if __name__ == '__main__':
    if len(sys.argv) != 3 or sys.argv[1] not in ('refresh', 'verify'):
        raise SystemExit('usage: refresh-start-metadata.py refresh|verify <archive-root>')
    root = Path(sys.argv[2])
    if sys.argv[1] == 'refresh':
        refresh(root)
    else:
        verify(root)
