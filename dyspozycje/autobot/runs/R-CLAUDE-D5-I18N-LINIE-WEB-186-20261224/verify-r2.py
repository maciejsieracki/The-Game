#!/usr/bin/env python3
"""Weryfikacja tabeli 186 linii (R-CLAUDE-D5-I18N-LINIE-WEB-186-20261224, runda 2 Obrony).

Uruchomienie z dowolnego katalogu:
    python3 <repo>/dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-LINIE-WEB-186-20261224/verify-r2.py [--origin SHA]

Sprawdza:
  1. Liczby: 186 wierszy, nr 1..186 ciagle, 8 pol, sumy statusow (wiersze i unikalne).
  2. Tresc: kazdy wiersz `tresc` rowna linii `linia_web` pliku `gra/<plik>` @ `pin` (po strip);
     wiersz z `<pusta>` wymaga pustej linii.
  3. Grupy (L2): numery z tabeli grup w 14-operator-r2.md pokrywaja 1..186 dokladnie raz,
     liczba w nawiasie zgadza sie z liczba numerow.
  4. Osiagalnosc (L2): statyczny graf importow (import/export from, import()) od
     src-tauri/frontend-v2/src/main.ts; sprawdza, ktore pliki z tabeli sa osiagalne.
  5. (opcjonalnie --origin SHA) L4: ktore cytowane pliki zmienil origin wzgledem bazy 9a2e8b73
     i czy bloki struktur NewGameCatalog* sa identyczne.

Tylko biblioteka standardowa. Nie modyfikuje repo.
"""
import os
import re
import subprocess
import sys
from collections import Counter

RUN_DIR = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(RUN_DIR, '..', '..', '..', '..'))
TSV = os.path.join(RUN_DIR, 'tabela-186.tsv')
REPORT14 = os.path.join(RUN_DIR, '14-operator-r2.md')
PORT_SRC = 'src-tauri/frontend-v2/src'
BASE = '9a2e8b73'


def git(*args):
    return subprocess.run(['git', '-C', REPO, *args], capture_output=True, text=True, check=False)


def check_numbers(problems):
    with open(TSV, encoding='utf-8') as fh:
        lines = fh.read().splitlines()
    header, rows = lines[0].split('\t'), [l.split('\t') for l in lines[1:]]
    assert header == ['nr', 'plik', 'linia_web', 'pin', 'tresc', 'status', 'dowod', 'duplikat_z'], header
    if len(rows) != 186:
        problems.append(f'wiersze: {len(rows)} != 186')
    if [int(r[0]) for r in rows] != list(range(1, len(rows) + 1)):
        problems.append('nr nie sa ciagle 1..N')
    if any(len(r) != 8 for r in rows):
        problems.append('wiersz nie ma 8 pol')
    rows_status = Counter(r[5] for r in rows)
    uniq = [r for r in rows if r[7] == '-']
    uniq_status = Counter(r[5] for r in uniq)
    print(f'wiersze: {len(rows)} sum {sum(rows_status.values())} {dict(sorted(rows_status.items()))}')
    print(f'unikalne (duplikat_z = "-"): {len(uniq)} sum {sum(uniq_status.values())} {dict(sorted(uniq_status.items()))}')
    dupes = [r[0] for r in rows if r[7] != '-']
    print(f'duplikaty (nr): {dupes}')
    if sum(rows_status.values()) != 186 or len(uniq) != 176:
        problems.append('sumy statusow lub liczba unikalnych nie zgadza sie')
    files = sorted({r[1] for r in rows})
    print(f'pliki: {len(files)}')
    return rows


def check_content(rows, problems):
    bad = []
    cache = {}
    for r in rows:
        nr, plik, linia, pin, tresc = r[0], r[1], int(r[2]), r[3], r[4]
        key = (pin, plik)
        if key not in cache:
            res = git('show', f'{pin}:gra/{plik}')
            cache[key] = res.stdout.split('\n') if res.returncode == 0 else None
        src = cache[key]
        if src is None or linia > len(src):
            bad.append((nr, 'brak pliku/linii'))
            continue
        line = src[linia - 1].strip()
        expected = '' if tresc == '<pusta>' else tresc.strip()
        if tresc == '<pusta>':
            if line != '':
                bad.append((nr, 'pusta linia nie jest pusta'))
        elif line != expected:
            bad.append((nr, f'niezgodnosc: {line!r} != {expected!r}'))
    print(f'tresc: {len(rows) - len(bad)}/{len(rows)} zgodnych; niedoslowne: {bad}')
    if bad:
        problems.append('tresc niezgodna')


def check_groups(problems):
    with open(REPORT14, encoding='utf-8') as fh:
        full = fh.read()
    # tylko tabela grup z sekcji 4 (przed tabela danych z silnika)
    text = full[full.index('## 4. L2'):full.index('### Dane z silnika')]
    seen = Counter()
    groups = 0
    for line in text.splitlines():
        m = re.match(r'^\|\s*(G-[A-Z])\s*\|\s*([^|]+?)\s*\|', line)
        if not m:
            continue
        groups += 1
        cell = m.group(2)
        count = re.search(r'\((\d+)\)\s*$', cell)
        body = re.sub(r'\(\d+\)\s*$', '', cell).strip()
        nums = []
        for part in body.split(','):
            part = part.strip()
            if not part:
                continue
            if '-' in part:
                a, b = part.split('-')
                nums.extend(range(int(a), int(b) + 1))
            else:
                nums.append(int(part))
        seen.update(nums)
        if count and int(count.group(1)) != len(nums):
            problems.append(f'{m.group(1)}: liczba {count.group(1)} != {len(nums)} numerow')
            print(f'{m.group(1)}: deklarowano {count.group(1)}, policzono {len(nums)}')
    missing = [n for n in range(1, 187) if seen[n] == 0]
    dup = [n for n in range(1, 187) if seen[n] > 1]
    print(f'grupy: {groups}; pokrycie 1..186: brak {missing}, zdublowane {dup}')
    if missing or dup or groups != 13:
        problems.append('pokrycie grup niepelne lub zdublowane')


IMPORT_RE = re.compile(r"""(?:import\s+(?:[^'"]*?\s+from\s+)?|export\s+[^'"]*?\s+from\s+|import\s*\()\s*['"]([^'"]+)['"]""")


def resolve(spec, from_file):
    base = os.path.normpath(os.path.join(os.path.dirname(from_file), spec))
    for cand in (base, base + '.ts', base + '.tsx', base + '.mjs', base + '.js',
                 os.path.join(base, 'index.ts')):
        full = os.path.join(REPO, cand)
        if os.path.isfile(full):
            return os.path.relpath(full, REPO).replace(os.sep, '/')
    return None


def reachability(rows):
    entry = f'{PORT_SRC}/main.ts'
    reach, stack = set(), [entry]
    while stack:
        f = stack.pop()
        if f in reach:
            continue
        reach.add(f)
        full = os.path.join(REPO, f)
        if not os.path.isfile(full):
            continue
        with open(full, encoding='utf-8') as fh:
            text = fh.read()
        for spec in IMPORT_RE.findall(text):
            if not spec.startswith('.'):
                continue
            target = resolve(spec, f)
            if target and target not in reach:
                stack.append(target)
    print(f'graf od {entry}: {len(reach)} modulow (w tym main.ts)')
    table_files = sorted({r[1] for r in rows})
    ok, no = [], []
    for plik in table_files:
        port = f'{PORT_SRC}/{plik[len("src/"):]}' if plik.startswith('src/') else plik
        (ok if port in reach else no).append(plik)
    print(f'pliki z tabeli osiagalne z main.ts: {ok}')
    print(f'pliki z tabeli NIEosiagalne: {len(no)} z {len(table_files)}')
    return reach


def origin_check(origin):
    changed = git('diff', '--name-only', BASE, origin).stdout.split()
    count = git('rev-list', '--count', f'{BASE}..{origin}').stdout.strip()
    print(f'origin {origin}: {count} commitow po bazie {BASE}; zmienionych plikow: {len(changed)}')
    with open(TSV, encoding='utf-8') as fh:
        text = fh.read()
    cited = [c for c in changed if c.split('/')[-1] in text and not c.startswith(('dyspozycje/', 'archiwum', 'docs/'))]
    print(f'zmienione pliki, ktorych nazwa wystepuje w tabeli: {cited}')
    for label in ('pub struct NewGameCatalogDto', 'pub struct NewGameCatalogConstantsDto'):
        def block(rev):
            res = git('show', f'{rev}:rust-port/engine/src/bridge.rs').stdout.split('\n')
            out, on = [], False
            for ln in res:
                if label in ln:
                    on = True
                if on:
                    out.append(ln)
                    if ln.startswith('}'):
                        break
            return out
        same = block(BASE) == block(origin)
        print(f'[{label}] blok identyczny base vs {origin}: {same}')


def main():
    problems = []
    rows = check_numbers(problems)
    check_content(rows, problems)
    check_groups(problems)
    reachability(rows)
    if '--origin' in sys.argv:
        origin_check(sys.argv[sys.argv.index('--origin') + 1])
    print('WYNIK:', 'OK' if not problems else 'BLAD: ' + '; '.join(problems))
    return 0 if not problems else 1


if __name__ == '__main__':
    sys.exit(main())
