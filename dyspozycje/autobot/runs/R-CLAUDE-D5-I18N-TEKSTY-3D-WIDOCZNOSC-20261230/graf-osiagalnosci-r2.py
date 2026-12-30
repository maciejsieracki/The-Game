#!/usr/bin/env python3
"""Runda 2: graf osiągalności od ujść (komendy Tauri w src-tauri) dla wpisów NIEROZSTRZYGNIĘTYCH z SPIS.md.

Uruchomienie z katalogu tego runu (wymaga worktree tematu):
    python3 -I graf-osiagalnosci-r2.py --repo <worktree> [--zapisz]

Metoda (powtarzalna, bez kompilacji i bez cargo):
1. Kod produkcyjny = rust-port/{engine,client,renderer,view-model,i18n}/src/** oraz src-tauri/src/**
   (bez plików testowych: *_tests.rs, tests.rs, /tests/, /testdata/ i elementów z #[cfg(test)]).
2. Bramki cech: elementy z #[cfg(feature = "gpu")] / #[cfg(feature = "gpu3d")] (także pliki modułów
   deklarowane takim atrybutem) są nieaktywne w buildzie domyślnym (tryb D), aktywne w buildzie gpu3d (tryb G).
3. Węzły: elementy fn/const/static/struct/enum/type/macro_rules oraz pseudo-węzeł pliku (linie poza
   elementami: impl/trait/mod, `use`). Każdy węzeł ma zbiór identyfikatorów z WŁASNYCH linii
   (surowy tekst, także łańcuchy znaków - dla dyspozycji po nazwie).
4. Korzenie: wszystkie aktywne węzły w src-tauri/src (powłoka aplikacji; komendy #[tauri::command]).
5. Domknięcie: węzeł osiągalny -> każdy aktywny element o nazwie równej identyfikatorowi z jego linii
   jest osiągalny (nadzbiór: nazwy niejednoznaczne są traktowane jako osiągalne); pseudo-węzeł pliku
   osiągalnego elementu jest osiągalny.
Wniosek jest bezpieczny w kierunku „osiągalne” (nadzbiór rzeczywistych wywołań); „nieosiągalne” znaczy,
że żadna linia osiągalnego kodu nie zawiera nazwy elementu.
"""
import argparse
import collections
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
DEFAULT_SPIS = os.path.join(HERE, '..', 'R-CLAUDE-D5-I18N-TEKSTY-3D-RUST-SPIS-20261230', 'SPIS.md')

UNIVERSE = ['rust-port/engine/src', 'rust-port/client/src', 'rust-port/renderer/src',
            'rust-port/view-model/src', 'rust-port/i18n/src', 'src-tauri/src']
SHELL = 'src-tauri/src/'

ITEM_RE = re.compile(
    r'^\s*(?:pub(?:\([^)]*\))?\s+)?(?:(?:const|async|unsafe|extern\s+"C")\s+)*'
    r'(fn|const|static|struct|enum|type|mod|impl|trait)\b')
MACRO_RE = re.compile(r'^\s*macro_rules!\s*([A-Za-z_]\w*)')
NAME_RE = re.compile(r'^\s*(?:pub(?:\([^)]*\))?\s+)?(?:(?:const|async|unsafe|extern\s+"C")\s+)*'
                     r'(?:fn|const|static|struct|enum|type|mod|impl|trait)\s+([A-Za-z_]\w*)')
IDENT_RE = re.compile(r'[A-Za-z_][A-Za-z0-9_]*')
RAW_RE = re.compile(r'b?r(#*)"')
NODE_KINDS = {'fn', 'const', 'static', 'struct', 'enum', 'type', 'macro_rules'}
CONTAINER_KINDS = {'mod', 'impl', 'trait'}


def strip_code(src, blank_strings=True):
    """Zamienia komentarze (oraz, gdy blank_strings, zawartość łańcuchów/znaków) na spacje; zachowuje \n i pozycje."""
    out = list(src)
    n = len(src)
    i = 0

    def blank(a, b):
        for k in range(a, b):
            if out[k] != '\n':
                out[k] = ' '

    while i < n:
        c = src[i]
        if c == '/' and i + 1 < n and src[i + 1] == '/':
            j = src.find('\n', i)
            j = n if j < 0 else j
            blank(i, j)
            i = j
            continue
        if c == '/' and i + 1 < n and src[i + 1] == '*':
            depth, j = 1, i + 2
            while j < n and depth > 0:
                if src.startswith('/*', j):
                    depth += 1
                    j += 2
                elif src.startswith('*/', j):
                    depth -= 1
                    j += 2
                else:
                    j += 1
            blank(i, j)
            i = j
            continue
        if blank_strings and c in 'br' and (i == 0 or not (src[i - 1].isalnum() or src[i - 1] == '_')):
            m = RAW_RE.match(src, i)
            if m:
                close = '"' + m.group(1)
                j = src.find(close, m.end())
                j = n if j < 0 else j + len(close)
                blank(i, j)
                i = j
                continue
        if c == '"' and blank_strings:
            j = i + 1
            while j < n and src[j] != '"':
                j += 2 if src[j] == '\\' else 1
            blank(i, min(j + 1, n))
            i = j + 1
            continue
        if c == "'" and blank_strings:
            if i + 1 < n and src[i + 1] == '\\':
                j = src.find("'", i + 2)
                j = n if j < 0 else j
                blank(i, j + 1)
                i = j + 1
                continue
            if i + 2 < n and src[i + 2] == "'":
                blank(i, i + 3)
                i += 3
                continue
        i += 1
    return ''.join(out)


class Node:
    __slots__ = ('nid', 'file', 'kind', 'name', 'start', 'end', 'gate', 'ids', 'refline', 'reached_d', 'reached_g')

    def __init__(self, nid, file, kind, name, start, gate):
        self.nid = nid
        self.file = file
        self.kind = kind
        self.name = name
        self.start = start
        self.end = start
        self.gate = gate
        self.ids = collections.defaultdict(list)  # identyfikator -> linie (max 5)
        self.reached_d = False
        self.reached_g = False


def gate_of_attr(s):
    if 'cfg(test)' in s:
        return 'test'
    if re.search(r'feature\s*=\s*"gpu3d"', s):
        return 'gpu3d'
    if re.search(r'feature\s*=\s*"gpu"', s):
        return 'gpu'
    return None


def scan_file(rel, src, nodes, file_gate, pseudo_of):
    code = strip_code(src)
    code_lines = code.split('\n')
    raw_lines = src.split('\n')
    ident_lines = strip_code(src, blank_strings=False).split('\n')
    depth = pdepth = 0
    stack = []
    line_owner = [None] * (len(code_lines) + 1)
    pending = None
    mods = []  # (name, gate) dla `mod NAME;`
    for li, cl in enumerate(code_lines, start=1):
        s = cl.strip()
        for it in list(stack):
            if it['state'] == 'sig' and li - it['start'] > 40:
                stack.remove(it)
                it['node'].end = li
        started = None
        if s.startswith('#['):
            # atrybut czytany z surowego tekstu: nazwa cechy jest łańcuchem (w `code` wyzerowana)
            g = gate_of_attr(raw_lines[li - 1].strip())
            if g:
                pending = pending or g
        elif s:
            m = ITEM_RE.match(cl)
            if m:
                kind = m.group(1)
                if kind in NODE_KINDS or kind in CONTAINER_KINDS:
                    mm = NAME_RE.match(cl)
                    name = mm.group(1) if mm else kind
                    if kind == 'impl' or kind == 'trait':
                        name = '<%s>' % kind
                    inherited = None
                    for it in reversed(stack):
                        if it['node'].gate:
                            inherited = it['node'].gate
                            break
                    gate = pending or inherited or file_gate.get(rel)
                    node = Node(len(nodes), rel, kind, name, li, gate)
                    nodes.append(node)
                    started = {'state': 'sig', 'start': li, 'brace0': depth, 'pdepth0': pdepth,
                               'node': node, 'body': None}
                    stack.append(started)
                    if kind == 'mod' and s.endswith(';'):
                        mods.append((name, gate))
                pending = None
            else:
                mm = MACRO_RE.match(cl)
                if mm:
                    gate = pending or file_gate.get(rel)
                    node = Node(len(nodes), rel, 'macro_rules', mm.group(1), li, gate)
                    nodes.append(node)
                    started = {'state': 'sig', 'start': li, 'brace0': depth, 'pdepth0': pdepth,
                               'node': node, 'body': None}
                    stack.append(started)
                pending = None
        owner = started or (stack[-1] if stack else None)
        line_owner[li] = owner['node'] if owner else pseudo_of[rel]
        for ch in cl:
            if ch in '([':
                pdepth += 1
            elif ch in ')]':
                pdepth -= 1
            elif ch == '{':
                depth += 1
                for it in stack:
                    if it['state'] == 'sig' and pdepth == it['pdepth0']:
                        it['state'] = 'body'
                        it['body'] = depth
            elif ch == '}':
                depth -= 1
                while stack and stack[-1]['state'] == 'body' and stack[-1]['body'] > depth:
                    it = stack.pop()
                    it['node'].end = li
            elif ch == ';':
                if stack and stack[-1]['state'] == 'sig' and depth == stack[-1]['brace0'] \
                        and pdepth == stack[-1]['pdepth0']:
                    it = stack.pop()
                    it['node'].end = li
    for it in stack:
        it['node'].end = len(code_lines)
    # identyfikatory: z surowego tekstu (łańcuchy też), przypisane do węzła właściciela linii
    for li in range(1, len(raw_lines) + 1):
        owner = line_owner[li]
        if owner is None:
            continue
        for tok in IDENT_RE.findall(ident_lines[li - 1]):
            lst = owner.ids[tok]
            if len(lst) < 5:
                lst.append(li)
    return mods, line_owner


def resolve_mod_gates(files, mod_decls, file_gate):
    """Plik deklarowany przez `#[cfg(...)] mod X;` dostaje bramkę (także jego podkatalog)."""
    fileset = set(files)
    for parent, name, gate in mod_decls:
        if not gate:
            continue
        d = os.path.dirname(parent)
        base = d if os.path.basename(parent) in ('lib.rs', 'main.rs', 'mod.rs') else os.path.join(d, os.path.splitext(os.path.basename(parent))[0])
        cands = [os.path.join(base, name + '.rs'), os.path.join(base, name, 'mod.rs')]
        for c in cands:
            if c in fileset:
                file_gate[c] = gate
            prefix = os.path.join(base, name) + '/'
            for f in files:
                if f.startswith(prefix):
                    file_gate[f] = gate


def is_test_path(rel):
    return bool(re.search(r'(_tests|/tests|^tests)\.rs$|/tests/|/testdata/|(^|/)tests?\.rs$', rel))


def collect(repo):
    files = []
    for d in UNIVERSE:
        base = os.path.join(repo, d)
        for dp, _, fns in os.walk(base):
            for fn in fns:
                if fn.endswith('.rs'):
                    rel = os.path.relpath(os.path.join(dp, fn), repo).replace(os.sep, '/')
                    if not is_test_path(rel):
                        files.append(rel)
    files.sort()
    nodes = []
    file_gate = {}
    pseudo_of = {}
    for rel in files:
        n = Node(len(nodes), rel, 'pseudo', '<plik>', 1, None)
        nodes.append(n)
        pseudo_of[rel] = n
    mod_decls = []
    srcs = {}
    for rel in files:
        with open(os.path.join(repo, rel), encoding='utf-8') as fh:
            srcs[rel] = fh.read()
    # pierwsze przejście: bramki modułów (plik-poziom), potem właściwe skanowanie
    for rel in files:
        mods_found, _ = scan_file(rel, srcs[rel], nodes, file_gate, pseudo_of)
        for name, gate in mods_found:
            mod_decls.append((rel, name, gate))
    resolve_mod_gates(files, mod_decls, file_gate)
    return files, nodes, pseudo_of, srcs, file_gate


def build(repo):
    files, _nodes, _pseudo, srcs, file_gate = collect(repo)
    # skan właściwy z pełnymi bramkami plików (przebieg pierwszy służył tylko do bramek modułów)
    nodes = []
    pseudo_of = {}
    for rel in files:
        n = Node(len(nodes), rel, 'pseudo', '<plik>', 1, None)
        nodes.append(n)
        pseudo_of[rel] = n
    for rel in files:
        scan_file(rel, srcs[rel], nodes, file_gate, pseudo_of)
    # bramka plikowa dla węzłów wpisanych bez bramki
    for n in nodes:
        if n.gate is None and n.kind != 'pseudo':
            n.gate = file_gate.get(n.file)
        if n.kind == 'pseudo':
            n.gate = file_gate.get(n.file)
    return files, nodes, pseudo_of


def active(node, mode):
    if node.gate == 'test':
        return False
    if node.gate in ('gpu', 'gpu3d'):
        return mode == 'G'
    return True


def reach(nodes, pseudo_of, mode):
    attr = 'reached_d' if mode == 'D' else 'reached_g'
    by_name = collections.defaultdict(list)
    for n in nodes:
        if n.kind in NODE_KINDS and active(n, mode):
            by_name[n.name].append(n)
    queue = []

    def mark(n):
        if getattr(n, attr):
            return
        setattr(n, attr, True)
        queue.append(n)

    for n in nodes:
        if n.file.startswith(SHELL) and active(n, mode):
            mark(n)
    while queue:
        n = queue.pop()
        if n.kind != 'pseudo' and n.kind in NODE_KINDS:
            mark(pseudo_of[n.file])
        for ident in n.ids:
            for m in by_name.get(ident, ()):
                mark(m)
    return by_name


def parse_spis(path):
    rows = []
    sec = None
    with open(path, encoding='utf-8') as fh:
        for line in fh:
            if line.startswith('## Tabela A'):
                sec = 'A'
            elif line.startswith('## Tabela B'):
                sec = 'B'
            elif line.startswith('## '):
                sec = None
            if sec and re.match(r'\| \d+ \|', line):
                cols = [c.strip() for c in line.strip().strip('|').split(' | ')]
                if len(cols) == 11:
                    rows.append((sec, cols))
    return rows


def esc(s):
    return s.replace('|', '\\|')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--repo', required=True)
    ap.add_argument('--spis', default=DEFAULT_SPIS)
    ap.add_argument('--zapisz', action='store_true')
    args = ap.parse_args()

    files, nodes, pseudo_of = build(args.repo)
    reach(nodes, pseudo_of, 'D')
    by_name_g = reach(nodes, pseudo_of, 'G')
    print('pliki produkcyjne: %d, węzły: %d' % (len(files), len(nodes)))
    print('osiągalne w D: %d elementów, w G: %d' % (
        sum(1 for n in nodes if n.reached_d and n.kind in NODE_KINDS),
        sum(1 for n in nodes if n.reached_g and n.kind in NODE_KINDS)))

    # mapa linii -> węzeł (ponownie, aby mieć właściciela każdej linii)
    line_node = {}
    for n in nodes:
        pass
    file_lines_owner = {}

    rows = parse_spis(args.spis)
    out_rows = []
    stats = collections.Counter()
    for sec, cols in rows:
        if not cols[4].startswith('NIEROZSTRZYGNIĘTE'):
            continue
        loc = cols[1]
        rel_spis, _, ln = loc.rpartition(':')
        rel = 'rust-port/' + rel_spis
        ln = int(ln)
        if rel not in pseudo_of:
            raise SystemExit('brak pliku w universum: %s' % rel)
        # właściciel linii: najmniejszy element (kind in NODE_KINDS) obejmujący linię, inaczej pseudo
        cand = [n for n in nodes if n.file == rel and n.kind in NODE_KINDS and n.start <= ln <= n.end]
        owner = min(cand, key=lambda n: n.end - n.start) if cand else pseudo_of[rel]
        if owner.gate == 'test':
            verdict, chain = 'NIEWIDOCZNY', 'tylko w #[cfg(test)] (%s)' % owner.kind
        elif owner.reached_d or (owner.kind == 'pseudo' and owner.reached_d):
            verdict = 'NIE DA SIĘ USTALIĆ'
            chain = 'osiągalne z komend Tauri (graf nazw, build domyślny) przez %s `%s` (%s:%d); pole DTO i wyświetlenie nieprześledzone' % (
                owner.kind, owner.name, rel, owner.start)
        else:
            verdict = 'NIEWIDOCZNY'
            ref_lines = []
            if owner.kind in NODE_KINDS:
                for m in nodes:
                    if m is owner or m.reached_d or not active(m, 'G'):
                        continue
                    if owner.name in m.ids:
                        ref_lines.append('%s:%d (%s)' % (m.file, m.ids[owner.name][0], m.name))
                        if len(ref_lines) >= 3:
                            break
            where = ('; odwołania po nazwie tylko w kodzie nieosiągalnym w buildzie domyślnym: ' + ', '.join(ref_lines)) if ref_lines else \
                '; brak odwołania po nazwie w całym kodzie produkcyjnym (poza testami)'
            gpu_note = ''
            if owner.reached_g:
                gpu_note = '; osiągalne dopiero w buildzie gpu/gpu3d (domyślnie OFF)'
            chain = 'nieosiągalne z komend Tauri w buildzie domyślnym: element `%s` (%s:%d)%s%s' % (
                owner.name, rel, owner.start, where, gpu_note)
        stats[(sec, verdict)] += 1
        out_rows.append((sec, cols, verdict, chain))

    total = sum(stats.values())
    print('nierozstrzygnięte wiersze: %d' % total)
    for k in sorted(stats):
        print('  tabela %s %-20s %d' % (k[0], k[1], stats[k]))
    print('  razem NIE DA SIĘ USTALIĆ: %d' % sum(v for k, v in stats.items() if k[1] == 'NIE DA SIĘ USTALIĆ'))
    print('  razem NIEWIDOCZNY: %d' % sum(v for k, v in stats.items() if k[1] == 'NIEWIDOCZNY'))
    if not args.zapisz:
        return

    # WERDYKTY-R2.md (pełna lista, wszystkie 979)
    hdr = ['# WERDYKTY-R2 — wszystkie wpisy NIEROZSTRZYGNIĘTE z SPIS.md (runda 2)', '',
           'Generator: `graf-osiagalnosci-r2.py` (graf nazw od komend Tauri; bramki cech; testy wykluczone).',
           'Źródło listy: `R-CLAUDE-D5-I18N-TEKSTY-3D-RUST-SPIS-20261230/SPIS.md`, tylko wiersze NIEROZSTRZYGNIĘTE.', '',
           '| # | tabela | plik:linia | treść PL | werdykt | łańcuch / koniec łańcucha | dział |',
           '|---|---|---|---|---|---|---|']
    for sec, cols, verdict, chain in out_rows:
        hdr.append('| %s | %s | %s | %s | %s | %s | %s |' % (
            cols[0], sec, esc(cols[1]), esc(cols[2][:80]), verdict, esc(chain), cols[10]))
    with open(os.path.join(HERE, 'WERDYKTY-R2.md'), 'w', encoding='utf-8') as fh:
        fh.write('\n'.join(hdr) + '\n')

    # CZESC-<dział>.md: wyłącznie NIE DA SIĘ USTALIĆ (K3); widoczne = 0
    by_d = collections.defaultdict(list)
    for sec, cols, verdict, chain in out_rows:
        if verdict == 'NIE DA SIĘ USTALIĆ':
            by_d[cols[10].split(' ')[0]].append((sec, cols, chain))
    for d in ['D1', 'D2', 'D3', 'D4', 'D6']:
        items = by_d.get(d, [])
        out = ['# CZESC-%s — wpisy NIE DA SIĘ USTALIĆ (runda 2, R-CLAUDE-D5-I18N-TEKSTY-3D-WIDOCZNOSC-20261230)' % d, '',
               '- Źródło: `R-CLAUDE-D5-I18N-TEKSTY-3D-RUST-SPIS-20261230/SPIS.md`; generator `graf-osiagalnosci-r2.py`; pełna lista werdyktów: `WERDYKTY-R2.md`.',
               '- WIDOCZNE potwierdzone w tej rundzie: **0** (brak łańcucha pola DTO do wyświetlenia; patrz łańcuch każdego wpisu).',
               '- NIE DA SIĘ USTALIĆ (osiągalne w grafie nazw, pole DTO/wyświetlenie nieprześledzone): **%d**.' % len(items),
               '- Wpisy NIEWIDOCZNE (nieosiągalne z komend) nie trafiają tutaj (K3); są w `WERDYKTY-R2.md`.', '',
               '| # | tabela | plik:linia | treść PL | łańcuch (dowód) |', '|---|---|---|---|---|']
        for sec, cols, chain in items:
            out.append('| %s | %s | %s | %s | %s |' % (cols[0], sec, esc(cols[1]), esc(cols[2][:80]), esc(chain)))
        out.append('')
        with open(os.path.join(HERE, 'CZESC-%s.md' % d), 'w', encoding='utf-8') as fh:
            fh.write('\n'.join(out))
        print('CZESC-%s: %d' % (d, len(items)))


if __name__ == '__main__':
    main()
