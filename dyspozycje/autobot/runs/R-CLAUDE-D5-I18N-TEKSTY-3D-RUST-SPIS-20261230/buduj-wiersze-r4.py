#!/usr/bin/env python3
"""Obrona r3 (R-CLAUDE-D5-I18N-TEKSTY-3D-RUST-SPIS-20261230): przeliczenie SPIS.md.

Użycie (z katalogu rust-port/ worktree tematu; zapisuje SPIS.md w katalogu runu):
  python3 -I <run>/buduj-wiersze-r3.py

Co robi (idempotentnie):
1. Uruchamia skan-teksty.py (v4) na renderer/src, client/src, engine/src.
2. Reklasyfikuje wiersze z klasą KLUCZ (argument .get/.get_mut/.contains_key/.remove/.entry)
   na NIE TEKST GRY (zarzut 2 Evaluatora r3).
3. Reklasyfikuje wiersze UNIT_MODEL_TABLE (routing.rs:707-800) z NIE TEKST GRY na
   NIEROZSTRZYGNIĘTE (zarzut 3 Evaluatora r3: wyjście do ekranu nie potwierdzone).
4. Dopisuje wiersze kandydatów ze skanu, których brak w tabeli (zarzut 1 Evaluatora r3),
   z kolumnami: jak powstaje, widoczność (funkcja otaczająca + odwołania poza definicją,
   bez testów i komentarzy), web (gra/), testy/fixtures, locales/pl, klucz, dział.
5. Przelicza sekcję §Liczby z tabel.

Wszystkie wartości kolumn są mechaniczne; widoczność dla nowych wierszy NIE jest
prześledzona do ekranu (1 skok, NIEROZSTRZYGNIĘTE), zgodnie z dopiskiem dispatchu.
"""
import os
import re
import subprocess
import sys
import unicodedata
from collections import Counter

RUN = os.path.dirname(os.path.abspath(__file__))
RUST = os.getcwd()  # rust-port/ worktree tematu
ROOT = os.path.dirname(RUST)
SPIS = os.path.join(RUN, 'SPIS.md')

PL_TR = str.maketrans('ąćęłńóśźżĄĆĘŁŃÓŚŹŻ', 'acelnoszzACELNOSZZ')
DZIAL_NOTE = 'proponowany'


def decode(t):
    t = re.sub(r'\\u\{([0-9a-fA-F]+)\}', lambda m: chr(int(m.group(1), 16)), t)
    return re.sub(r'\\(.)', lambda m: {'n': '\n', 't': '\t'}.get(m.group(1), m.group(1)), t)


# ---------- 1. skan ----------
scan = []  # (file, line, raw, klasa)
for d in ['renderer/src', 'client/src', 'engine/src']:
    out = subprocess.run([sys.executable, '-I', os.path.join(RUN, 'skan-teksty.py'), d],
                         cwd=RUST, capture_output=True, text=True, check=True).stdout
    for l in out.splitlines():
        if l.strip():
            f, ln, raw, k = l.split('\t')
            scan.append((f, int(ln), raw, k))
scan_set = {(f, ln, raw): k for f, ln, raw, k in scan}

# ---------- 1b. RECZNE_R4 (obrona r4, ustalenia FC r3 pkt 1–3) ----------
# Skan v5 tych literałów nie łapie (brak tokenów w FW/VOC/lexicon.txt). Dopisane
# z listy Final Control r3, jako kandydaty z klasą TEKST; reszta kolumn liczona jak dla skanu.
RECZNE_R4 = [
    ('engine/src/domain/diplomacy.rs', 3786, 'Traktat handlowy zawarty'),
    ('engine/src/domain/siege_battle_adapter_body.rs', 495, 'strona {s}: cialo {} jednostek, adapter {}'),
] + [
    ('renderer/src/models/unit_core/routing.rs', n, raw) for n, raw in [
        (717, 'Galera'), (718, 'Falanga'), (723, 'Hastati'), (724, 'Triari'), (727, 'Impi'),
        (748, 'Halabardnik Shang'), (751, 'Gaesatae'), (752, 'Soldurii'), (756, 'Taran'),
        (757, 'Taran okuty'), (758, 'Katapulta'), (777, 'Piechota induska'), (780, 'Piechota hetycka'),
        (785, 'Tyrski miecznik'), (788, 'Thorakites'), (789, 'Evocati'), (790, 'iButho z iklwa'),
        (791, 'Gwardzista z champi'), (794, 'Miecznik galijski')]
]
for _f, _n, _raw in RECZNE_R4:
    _src = open(os.path.join(RUST, _f), encoding='utf-8').read().split('\n')[_n - 1]
    assert f'"{_raw}"' in _src, (_f, _n, _src)
    if (_f, _n, _raw) not in scan_set:
        scan_set[(_f, _n, _raw)] = 'TEKST'

# ---------- 2. tabele ----------
lines = open(SPIS, encoding='utf-8').read().split('\n')
ROW = re.compile(r'^\| (\d+) \| ')
sec = None
rows = []  # dict: idx (line index), table, cells
for i, l in enumerate(lines):
    if l.startswith('## Tabela A'):
        sec = 'A'
    elif l.startswith('## Tabela B'):
        sec = 'B'
    elif l.startswith('## ') and sec is not None:
        sec = None
    if sec and ROW.match(l):
        cells = [c.strip() for c in l.strip()[1:-1].split(' | ')]
        if len(cells) != 11:
            raise SystemExit(f'zła liczba kolumn w linii {i + 1}: {len(cells)}')
        m = re.match(r'^(.*):(\d+)$', cells[1])
        raw = cells[2][1:-1] if cells[2].startswith('`') else cells[2]
        rows.append({'i': i, 'tab': sec, 'cells': cells, 'file': m.group(1),
                     'line': int(m.group(2)), 'raw': raw.replace('\\|', '|')})

table_keys = Counter((r['file'], r['line'], r['raw']) for r in rows)
missing_in_scan = [k for k in table_keys if k not in scan_set]

# KLUCZ -> NIE TEKST GRY
n_klucz = 0
for r in rows:
    key = (r['file'], r['line'], r['raw'])
    if scan_set.get(key) == 'KLUCZ':
        c = r['cells']
        c[3] = '- (nie tekst gry)'
        c[4] = ('NIE TEKST GRY (klucz danych: argument wywołania `.get`/`.get_mut`/`.contains_key`/'
                '`.remove`/`.entry`; reguła 2, obrona r3)')
        c[5] = '-'
        c[9] = '-'
        n_klucz += 1

# UNIT_MODEL_TABLE -> NIEROZSTRZYGNIĘTE
n_unit = 0
for r in rows:
    if r['file'].endswith('unit_core/routing.rs') and 707 <= r['line'] <= 800 \
            and r['cells'][4].startswith('NIE TEKST GRY'):
        r['cells'][4] = ('NIEROZSTRZYGNIĘTE (wpis UNIT_MODEL_TABLE, routing.rs:707–800; klucz dopasowania '
                         '`model_for`; wyjście do ekranu nie potwierdzone, zarzut 3 obrony r3)')
        n_unit += 1

# ---------- 3. widoczność i odwołania ----------
src_files = {}
for base in [os.path.join(RUST, ''), os.path.join(ROOT, 'src-tauri', 'src', '')]:
    pass
for dp, dn, fn in os.walk(RUST):
    if '/tests' in dp or '/test' in dp:
        continue
    for f in fn:
        if f.endswith('.rs'):
            p = os.path.join(dp, f)
            src_files[os.path.relpath(p, RUST)] = open(p, encoding='utf-8', errors='replace').read().split('\n')
tauri = os.path.join(ROOT, 'src-tauri', 'src')
if os.path.isdir(tauri):
    for dp, dn, fn in os.walk(tauri):
        for f in fn:
            if f.endswith('.rs'):
                p = os.path.join(dp, f)
                src_files[os.path.relpath(p, RUST)] = open(p, encoding='utf-8', errors='replace').read().split('\n')

FN_RE = re.compile(r'^(\s*)(?:pub(?:\([^)]*\))?\s+)?(?:const\s+|async\s+|unsafe\s+)*fn\s+([A-Za-z_]\w*)')
CONST_RE = re.compile(r'^(\s*)(?:pub(?:\([^)]*\))?\s+)?(?:const|static)\s+([A-Za-z_]\w*)\s*:')
COMMON = {'fmt', 'new', 'default', 'from', 'get', 'set', 'run', 'call', 'build', 'render', 'draw',
          'init', 'update', 'apply', 'as_str', 'to_string', 'eq', 'hash', 'drop'}


def enclosing(lines_, idx):
    ind = len(lines_[idx]) - len(lines_[idx].lstrip())
    for j in range(idx, -1, -1):
        m = FN_RE.match(lines_[j]) or CONST_RE.match(lines_[j])
        if m and (j == idx or len(m.group(1)) < ind):
            return m.group(2), j
    return None, None


def refs_of(name):
    pat = re.compile(r'\b' + re.escape(name) + r'\b')
    res = []
    for path, ls in src_files.items():
        for k, l in enumerate(ls):
            s = l.strip()
            if s.startswith('//'):
                continue
            if pat.search(l) and not re.search(r'\b(fn|const|static)\s+' + re.escape(name) + r'\b', l):
                res.append(f'{path}:{k + 1}')
    return res


# ---------- web / testy / locales ----------
def read_tree(roots, exts):
    texts = []
    for root in roots:
        if not os.path.isdir(root):
            continue
        for dp, dn, fn in os.walk(root):
            for f in fn:
                if os.path.splitext(f)[1] in exts:
                    p = os.path.join(dp, f)
                    try:
                        if os.path.getsize(p) < 8_000_000:
                            texts.append((os.path.relpath(p, ROOT), open(p, encoding='utf-8', errors='replace').read()))
                    except OSError:
                        pass
    return texts


WEB = read_tree([os.path.join(ROOT, 'gra')], {'.ts', '.js', '.html', '.tsx', '.jsx', '.mjs'})
TESTS = read_tree([os.path.join(RUST, 'tests'), os.path.join(RUST, 'engine', 'tests'),
                   os.path.join(RUST, 'renderer', 'tests'), os.path.join(RUST, 'client', 'tests'),
                   os.path.join(ROOT, 'src-tauri', 'frontend-v2', 'src'),
                   os.path.join(ROOT, 'src-tauri', 'frontend-v2', 'tools'),
                   os.path.join(ROOT, 'tests')],
                  {'.rs', '.ts', '.js', '.json', '.html', '.tsx', '.mjs'})

LOC = []  # (key, value) from locales/pl/*.ftl
for dp, dn, fn in os.walk(os.path.join(ROOT, 'locales', 'pl')):
    for f in fn:
        if f.endswith('.ftl'):
            for l in open(os.path.join(dp, f), encoding='utf-8').read().split('\n'):
                m = re.match(r'^([A-Za-z0-9_-]+)\s*=\s*(.*)$', l)
                if m:
                    LOC.append((m.group(1), m.group(2).strip()))


def segment(t):
    segs = [s.strip() for s in re.split(r'\{[^}]*\}', t) if s.strip()]
    return max(segs, key=len) if segs else ''


def web_col(t):
    if '{' in t or '\\' in t:
        seg = segment(t)
        if len(seg) < 6:
            return '-'
        n = sum(1 for _, txt in WEB if seg in txt)
        return f'tak ({n} pl.)' if n else 'nie'
    if len(t) < 6:
        return '-'
    n = sum(1 for _, txt in WEB if t in txt)
    return f'tak ({n} pl.)' if n else 'nie'


def tests_col(t):
    seg = segment(t) if ('{' in t or '\\' in t) else t
    if len(seg) < 6:
        return '-'
    for path, txt in TESTS:
        if seg in txt:
            return f'tak: {path}'
    return 'nie'


def loc_match(t):
    if '{' in t:
        return '-', []
    exact = [k for k, v in LOC if v == t]
    if exact:
        return 'tak', exact
    if len(t) >= 6:
        sub = [k for k, v in LOC if t in v]
        if sub:
            return 'podciąg (do potwierdzenia)', sub
    return 'nie', []


def slug(t):
    s = unicodedata.normalize('NFKD', t.translate(PL_TR)).encode('ascii', 'ignore').decode().lower()
    s = re.sub(r'[^a-z0-9]+', '-', s).strip('-')
    return s[:50].rstrip('-') or 'tekst'


used_keys = set()
for r in rows:
    m = re.search(r'proponowany: `([^`]+)`', r['cells'][9])
    if m:
        used_keys.add(m.group(1))


def propose(path, t):
    stem = re.sub(r'\.rs$', '', path.replace('/src/', '/', 1))
    prefix = re.sub(r'[/_.]', '-', stem).strip('-')
    base = f'{prefix}-{slug(t)}'[:90]
    key, n = base, 2
    while key in used_keys:
        key = f'{base}-{n}'
        n += 1
    used_keys.add(key)
    return key


# Obrona r4 (zarzut 1 Evaluatora r4): producenci DTO/render w engine/src/domain należą do D3
# (DZIALY.md:7 „DTO/most dla 3D”; D6 = „poza DTO/render (D3)”, DZIALY.md:11). Lista wg nagłówka
# pliku (`//!`: producent *Dto dla renderera/webview), nie wg nazwy.
DTO_D3 = {
    'engine/src/domain/render_frame.rs',
    'engine/src/domain/dto_bridge.rs',
    'engine/src/domain/city_view.rs',
    'engine/src/domain/map_view.rs',
    'engine/src/domain/overlays_view.rs',
    'engine/src/domain/tile_yield_view.rs',
}


def dzial(path):
    if path in DTO_D3:
        return 'D3'
    if path.startswith('renderer/'):
        return 'D1'
    if path.startswith('client/'):
        return 'D2'
    if path == 'engine/src/bridge.rs':
        return 'D3'
    if '/mapgen/' in path or path.startswith('engine/src/mapgen'):
        return 'D4'
    return 'D6'


# ---------- 4. nowe wiersze ----------
new = []
for (f, ln, raw), k in sorted(scan_set.items()):
    if k == 'KLUCZ' or (f, ln, raw) in table_keys:
        continue
    new.append((f, ln, raw))

new_rows = []
for f, ln, raw in new:
    t = decode(raw)
    ls = src_files.get(f) or open(os.path.join(RUST, f), encoding='utf-8', errors='replace').read().split('\n')
    name, dj = enclosing(ls, ln - 1)
    rr = refs_of(name) if name else []
    jak = 'format: placeholder `{…}` (argument runtime; w Fluent `{ $arg }`)' if '{' in t else 'stały (literał)'
    cname = f'`{name}`' if name else '(brak funkcji otaczającej)'
    if not name:
        vis = 'NIEROZSTRZYGNIĘTE (poza funkcją i stałą; łańcuch nie sprawdzony)'
        odw = '-'
    elif not rr:
        vis = f'NIEWIDOCZNE OBECNIE (0 odwołań do {cname} poza definicją; komentarze i testy wyłączone)'
        odw = '-'
    else:
        cav = '; nazwa wspólna, odwołania nierozstrzygające' if name in COMMON else ''
        vis = f'NIEROZSTRZYGNIĘTE (odwołania do {cname}: {rr[0]}; łańcuch do ekranu nie prześledzony{cav})'
        odw = '; '.join(rr[:3])
    loc, keys = loc_match(t)
    if loc == 'tak':
        klucz = 'istniejący: ' + ', '.join(f'`{k}`' for k in keys[:4])
    elif loc.startswith('podciąg'):
        p = propose(f, t)
        klucz = f'podciąg {", ".join(f"`{k}`" for k in keys[:3])} (do potwierdzenia); proponowany: `{p}`'
    else:
        klucz = f'proponowany: `{propose(f, t)}`'
    cells = [None, f'{f}:{ln}', '`' + raw.replace('|', '\\|') + '`', jak, vis, odw,
             web_col(t), tests_col(t), loc, klucz, dzial(f)]
    new_rows.append(cells)

# ---------- 4b. korekty r4 ----------
for c in new_rows:
    if c[1].startswith('renderer/src/models/unit_core/routing.rs'):
        ln_ = int(c[1].rsplit(':', 1)[1])
        if 707 <= ln_ <= 800:
            c[4] = ('NIEROZSTRZYGNIĘTE (wpis UNIT_MODEL_TABLE, routing.rs:707–800; klucz dopasowania '
                    '`model_for`; wyjście do ekranu nie potwierdzone, zarzut 3 obrony r3)')
    if c[1] == 'engine/src/domain/siege_battle_adapter_body.rs:495':
        c[4] = ('NIEROZSTRZYGNIĘTE (funkcja `install_body_inputs`; tekst wchodzi do '
                '`AdapterError::InvariantViolated` (`engine/src/domain/siege_battle_adapter.rs:57`), '
                'którego `Display` (`:60`) to `{self:?}`; czy trafia do gracza, nie rozstrzygnięto)')
for r in rows:
    if r['cells'][1].split(':')[0] in DTO_D3:
        r['cells'][10] = 'D3'  # obrona r4, zarzut 1: przydział działu wg DZIALY.md
for r in rows + [{'cells': c} for c in new_rows]:
    c = r['cells'] if 'cells' in r else r
    if c[4].startswith('NIE TEKST GRY'):
        c[3] = '- (nie tekst gry)'
        if c[9] != '-':
            c[9] = '-'
        if c[8] != '-' and c[8] != '-':
            pass
    if c[8].startswith('podciąg') and 'podciąg' not in c[9]:
        m = re.search(r'proponowany: `([^`]+)`', c[9])
        if m:
            t_ = decode(c[2][1:-1].replace('\\|', '|')) if c[2].startswith('`') else decode(c[2])
            _, keys_ = loc_match(t_)
            c[9] = (f'podciąg {", ".join(f"`{k}`" for k in keys_[:3])} (do potwierdzenia); '
                    f'proponowany: `{m.group(1)}`')
    if c[8].startswith('podciąg') or 'podciąg' in c[9]:
        pass

# ---------- 5. zapis tabeli B i liczby ----------
b_rows = [r for r in rows if r['tab'] == 'B']
a_rows = [r for r in rows if r['tab'] == 'A']
a_new = [c for c in new_rows if c[1].split(':')[0].startswith(('renderer/', 'client/'))]
b_new = [c for c in new_rows if c not in a_new]
last_b_index = b_rows[-1]['i']
out_lines = lines[:]
# zapis zmienionych istniejących wierszy (reklasyfikacja KLUCZ / UNIT_MODEL_TABLE), indeksy bez zmian
for r in rows:
    out_lines[r['i']] = '| ' + ' | '.join(r['cells']) + ' |'
insert_at = last_b_index + 1
next_no = len(b_rows) + 1
block = []
for c in b_new:
    c[0] = str(next_no)
    next_no += 1
    block.append('| ' + ' | '.join(c) + ' |')
out_lines[insert_at:insert_at] = block

last_a_index = a_rows[-1]['i']
next_a = len(a_rows) + 1
ablock = []
for c in a_new:
    c[0] = str(next_a)
    next_a += 1
    ablock.append('| ' + ' | '.join(c) + ' |')
out_lines[last_a_index + 1:last_a_index + 1] = ablock

# renumeracja nie jest potrzebna dla istniejących wierszy; kolumna # kontynuuje numerację.

# ---------- Liczby ----------
rows_all = []
for r in rows:
    rows_all.append(r['cells'])
rows_all += b_new
rows_all += [c for c in a_new]


def cnt(cs, pred):
    return sum(1 for c in cs if pred(c))


tekst = [c for c in rows_all if not c[4].startswith('NIE TEKST GRY')]
ntg = [c for c in rows_all if c[4].startswith('NIE TEKST GRY')]
A_ = [c for c in rows_all if not c[1].startswith('engine/')]
B_ = [c for c in rows_all if c[1].startswith('engine/')]
TA = [c for c in tekst if not c[1].startswith('engine/')]
TB = [c for c in tekst if c[1].startswith('engine/')]
NA = [c for c in ntg if not c[1].startswith('engine/')]
NB = [c for c in ntg if c[1].startswith('engine/')]
niew = [c for c in tekst if c[4].startswith('NIEWIDOCZNE')]
nier = [c for c in tekst if c[4].startswith('NIEROZSTRZYGNIĘTE')]
vis_pot = [c for c in tekst if c[4].startswith('widoczne')]
fmt = [c for c in tekst if c[3].startswith('format')]
loc_tak = [c for c in tekst if c[8].startswith('tak')]
loc_pod = [c for c in tekst if c[8].startswith('podciąg')]
loc_nie = [c for c in tekst if c[8].startswith('nie')]
loc_ph = [c for c in tekst if c[8].startswith('-')]
web_tak = [c for c in tekst if c[6].startswith('tak')]
web_nie = [c for c in tekst if c[6].startswith('nie')]
web_nu = [c for c in tekst if c[6].startswith('-')]
tst_tak = [c for c in tekst if c[7].startswith('tak')]
tst_nie = [c for c in tekst if c[7].startswith('nie')]
tst_nu = [c for c in tekst if c[7].startswith('-')]
dz = Counter(c[10] for c in tekst)
counts = {
    'A_rows': len(A_), 'B_rows': len(B_), 'all': len(rows_all),
    'NTG': len(ntg), 'NTG_A': len(NA), 'NTG_B': len(NB),
    'TEKST': len(tekst), 'TEKST_A': len(TA), 'TEKST_B': len(TB),
    'NIEW': len(niew), 'NIEW_A': sum(1 for c in niew if not c[1].startswith('engine/')),
    'NIEW_B': sum(1 for c in niew if c[1].startswith('engine/')),
    'NIER': len(nier), 'NIER_A': sum(1 for c in nier if not c[1].startswith('engine/')),
    'NIER_B': sum(1 for c in nier if c[1].startswith('engine/')),
    'VIS': len(vis_pot), 'FMT': len(fmt), 'FMT_A': sum(1 for c in fmt if not c[1].startswith('engine/')),
    'FMT_B': sum(1 for c in fmt if c[1].startswith('engine/')),
    'STALY': len(tekst) - len(fmt),
    'LOC_TAK': len(loc_tak), 'LOC_TAK_A': sum(1 for c in loc_tak if not c[1].startswith('engine/')),
    'LOC_TAK_B': sum(1 for c in loc_tak if c[1].startswith('engine/')),
    'LOC_POD': len(loc_pod), 'LOC_POD_A': sum(1 for c in loc_pod if not c[1].startswith('engine/')),
    'LOC_POD_B': sum(1 for c in loc_pod if c[1].startswith('engine/')),
    'LOC_NIE': len(loc_nie), 'LOC_NIE_A': sum(1 for c in loc_nie if not c[1].startswith('engine/')),
    'LOC_NIE_B': sum(1 for c in loc_nie if c[1].startswith('engine/')),
    'LOC_PH': len(loc_ph), 'LOC_PH_A': sum(1 for c in loc_ph if not c[1].startswith('engine/')),
    'LOC_PH_B': sum(1 for c in loc_ph if c[1].startswith('engine/')),
    'WEB_TAK': len(web_tak), 'WEB_TAK_A': sum(1 for c in web_tak if not c[1].startswith('engine/')),
    'WEB_TAK_B': sum(1 for c in web_tak if c[1].startswith('engine/')),
    'WEB_NIE': len(web_nie), 'WEB_NIE_A': sum(1 for c in web_nie if not c[1].startswith('engine/')),
    'WEB_NIE_B': sum(1 for c in web_nie if c[1].startswith('engine/')),
    'WEB_NU': len(web_nu), 'WEB_NU_A': sum(1 for c in web_nu if not c[1].startswith('engine/')),
    'WEB_NU_B': sum(1 for c in web_nu if c[1].startswith('engine/')),
    'TST_TAK': len(tst_tak), 'TST_TAK_A': sum(1 for c in tst_tak if not c[1].startswith('engine/')),
    'TST_TAK_B': sum(1 for c in tst_tak if c[1].startswith('engine/')),
    'TST_NIE': len(tst_nie), 'TST_NIE_A': sum(1 for c in tst_nie if not c[1].startswith('engine/')),
    'TST_NIE_B': sum(1 for c in tst_nie if c[1].startswith('engine/')),
    'TST_NU': len(tst_nu), 'TST_NU_A': sum(1 for c in tst_nu if not c[1].startswith('engine/')),
    'TST_NU_B': sum(1 for c in tst_nu if c[1].startswith('engine/')),
}
dz_a = Counter(c[10] for c in TA)
dz_b = Counter(c[10] for c in TB)
counts['DZ_A'] = dict(dz_a)
counts['DZ_B'] = dict(dz_b)
counts['KLUCZ_RECL'] = n_klucz
counts['UNIT_RECL'] = n_unit
counts['NEW'] = len(new_rows)
counts['SCAN_LINES'] = len(scan)
counts['SCAN_UNIQUE'] = len(scan_set)
counts['MISSING_IN_SCAN'] = len(missing_in_scan)
counts['SCAN_KLUCZ'] = sum(1 for s in scan if s[3] == 'KLUCZ')
for k, v in counts.items():
    print(f'{k}: {v}')

if '--zapisz' in sys.argv:
    open(SPIS, 'w', encoding='utf-8').write('\n'.join(out_lines))
    print('zapisano', SPIS)
