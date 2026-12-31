# K1 r5 (wersja 4): klasyfikacja testów złotych map. Wersja 4 dodaje regułę (2) o literalnym pinie liczbowym
# w assert_eq!(count(...), N) (N >= 2 cyfry) - łapie gestosc_relief_pustynia_las_zmieniaja_mape_zgodnie_z_kierunkiem_weba.
# Złota mapa = test, którego domknięcie wywołań (helpery z tego pliku i z modułów #[path])
# (1) dochodzi do generatora map (generate / generate_map* / generate_session_* / session_generated_*)
# ORAZ (2) dochodzi do zapisanego oczekiwania: include_str!/include_bytes! (plik web/golden),
# stała hashu (0x + >=8 hex, fnv, hash) albo pin/wektor (golden|vector|wektor|pin w ciele lub nazwie).
# Użycie: python3 -I 16f-klasyfikacja-r4.py <katalog tests/>
import os, re, sys
root = sys.argv[1]
GEN = re.compile(r'\b(generate_map\w*|generate_session_\w+|session_generated_\w+|generate)\s*\(')
EXP = re.compile(r'golden|include_str!|include_bytes!|read_to_string|fs::read|\.csv"|\.json"|\.txt"|fnv1a|0x[0-9a-fA-F]{8,}|\bhash|\bPIN\b|vector|wektor|\bpin', re.I)
PIN3 = re.compile(r"assert_eq!\(\s*count\([^;]*,\s*\d{2,}\s*\)")
FN = re.compile(r'(?m)^\s*(?:pub\s+)?fn\s+(\w+)\s*\(')
PATH = re.compile(r'#\[path\s*=\s*"([^"]+)"\]\s*\n\s*(?:pub\s+)?mod\s+\w+\s*;')
def load(fpath, seen):
    if fpath in seen or not os.path.exists(fpath):
        return {}
    seen.add(fpath)
    src = open(fpath, encoding='utf-8').read()
    bodies, starts = {}, [(m.start(), m.group(1)) for m in FN.finditer(src)]
    for i, (pos, name) in enumerate(starts):
        end = starts[i+1][0] if i+1 < len(starts) else len(src)
        bodies.setdefault(name, src[pos:end])
    for rel in PATH.findall(src):
        for k, v in load(os.path.normpath(os.path.join(os.path.dirname(fpath), rel)), seen).items():
            bodies.setdefault(k, v)
    return bodies
out = ['plik\ttest\tklasa\tgen\texp']
for fname in sorted(os.listdir(root)):
    if not fname.endswith('.rs'):
        continue
    fpath = os.path.join(root, fname)
    bodies = load(fpath, set())
    own = open(fpath, encoding='utf-8').read()
    tests = sorted(set(re.findall(r'#\[test\]\s*(?:#\[[^\]]*\]\s*)*(?:pub\s+)?fn\s+(\w+)', own)))
    if not tests:
        continue
    consts = set(re.findall(r'const\s+(\w+)\s*:\s*&str\s*=\s*include_(?:str|bytes)!', own))
    for t in tests:
        seen, stack = set(), [t]
        while stack:
            n = stack.pop()
            if n in seen or n not in bodies:
                continue
            seen.add(n)
            for m in re.finditer(r'\b(\w+)\s*\(', bodies[n]):
                if m.group(1) in bodies and m.group(1) not in seen:
                    stack.append(m.group(1))
        gen = any(GEN.search(bodies[n]) for n in seen)
        exp = (any(EXP.search(bodies[n]) or PIN3.search(bodies[n]) for n in seen)
               or any(re.search(r'\b%s\b' % c, bodies[n]) for n in seen for c in consts)
               or bool(EXP.search(t)))
        cls = 'GOLDEN' if (gen and exp) else ('GEN-bez-oczekiwania' if gen else 'bez-generatora')
        out.append(f'{fname}\t{t}\t{cls}\t{int(gen)}\t{int(exp)}')
print('\n'.join(out))
