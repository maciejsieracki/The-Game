#!/usr/bin/env python3
"""Losowe funkcje z sekcji 5 dokumentu wobec `git show` pinu; niezależnie od AST (czyta sam tekst).

Sprawdza: pierwsza linia zawiera definicję, ostatnia zamyka blok i jest pierwszym takim zamknięciem,
funkcja mieści się w nowym zakresie swojego modułu z sekcji 1. Argumenty: [liczba] [ziarno] albo `all`.
"""
import random, re, subprocess, sys
from pathlib import Path
HERE = Path(__file__).resolve().parent
ROOT = Path(subprocess.check_output(["git", "-C", str(HERE), "rev-parse", "--show-toplevel"], text=True).strip())
PIN = "07d2fbd72f758705f8e1d59cc4968027ffbafe75"
t = (ROOT / "dyspozycje/rust-port/p6/P6-25-MAPGEN-LINIE-07D2FBD72.md").read_text()
zak, mod, rows = {}, None, []
for l in t.splitlines():
    m = re.match(r"\| (M\w+) \| (.*?) \| (.*?) \| \d+ → ", l)
    if m: zak[m[1]] = {f: [tuple(map(int, (x.split("-") * 2)[:2])) for x in r.split(", ")] for f, r in re.findall(r"`([\w.-]+)`: ([\d, -]+)", m[3])}
    m = re.match(r"### (M\w+) \(", l)
    if m: mod = m[1]
    m = re.match(r"\| `([\w.-]+\.ts)` \| (\d+)-(\d+) \| `(\w+)` \|", l)
    if m and mod: rows.append((mod, m[1], int(m[2]), int(m[3]), m[4]))
src = {}
def ok(r):
    m, f, a, b, n = r
    if f not in src: src[f] = subprocess.check_output(["git", "-C", str(ROOT), "show", f"{PIN}:gra/src/map/{f}"], text=True).splitlines()
    L = src[f]
    d = re.match(rf"(export )?(async )?(function {n}\b|(const|let) {n}\b)", L[a - 1])
    # koniec: pierwsza linia od początku funkcji zaczynająca się od „}" bez kontynuacji sygnatury, albo funkcja jednoliniowa
    e = a if re.search(r"[};]\s*$", L[a - 1]) and L[a - 1].count("{") == L[a - 1].count("}") else next(i for i in range(a + 1, len(L) + 1) if re.match(r"\}(;|\)|\s*$)", L[i - 1]) and not re.match(r"\}\)?:|\},", L[i - 1]) and not L[i - 1].rstrip().endswith("{"))
    z = any(x <= a and b <= y for x, y in zak[m][f])
    return bool(d) and e == b and z, L[a - 1].strip()[:70]
if sys.argv[1:] == ["all"]: probka = rows
else:
    n, seed = (list(map(int, sys.argv[1:])) + [25, 20261223][len(sys.argv) - 1:])[:2]
    rnd = random.Random(seed)
    mods = sorted({r[0] for r in rows})
    probka = [rnd.choice([r for r in rows if r[0] == m]) for m in mods]          # po jednej z każdego modułu
    probka += rnd.sample([r for r in rows if r not in probka], max(0, n - len(probka)))
zle = 0
for r in probka:
    g, l = ok(r); zle += not g
    if len(probka) < 100 or not g: print("OK " if g else "ZLE", *r, "|", l)
print(f"sprawdzono {len(probka)} z {len(rows)} funkcji, modułów {len({r[0] for r in probka})}, niezgodnych {zle}")
sys.exit(bool(zle))
