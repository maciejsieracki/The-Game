#!/usr/bin/env python3
"""Miejsce każdej funkcji webu (funkcje.tsv, pin) w porcie Rust w drzewie roboczym -> porty.tsv.

1. Punkt wyjścia: Dodatek A STAN-MAPGEN.md (kolumna port, numery linii z bazy 5aa0efdb9). Skrypt czyta nazwę
   `fn`/`struct` z tej linii w tamtej bazie i szuka jej definicji w dzisiejszym pliku.
2. Pliki spoza STAN-MAPGEN (M14-M17): nazwa snake_case w plikach portu modułu.
3. Wyjątki ręczne: WYJATKI. Brak wyniku = "BRAK".
"""
import csv, re, subprocess, sys
from pathlib import Path
HERE = Path(__file__).resolve().parent
ROOT = Path(subprocess.check_output(["git", "-C", str(HERE), "rev-parse", "--show-toplevel"], text=True).strip())
STAN, BASE = ROOT / "dyspozycje/autobot/runs/R-CLAUDE-D4-STAN-MAPGEN-20261223/STAN-MAPGEN.md", "5aa0efdb94417e67f092d17a29505f7cdf74b92e"
D = "rust-port/engine/src/domain/"
DEF = r"^\s*(?:pub(?:\([^)]*\))?\s+)?(?:const\s+)?(?:fn|struct|enum)\s+(\w+)"
PLIKI = {"M14": ["territory.rs", "wonder_placement.rs"], "M15": ["roads.rs", "improvement_build.rs"],
         "M16": ["improvement_build.rs", "freshwater.rs"], "M17": ["map_snapshot.rs"], "M02": ["mapgen/params.rs"]}
WYJATKI = {l.split("\t")[0]: l.rstrip("\n").split("\t")[1:] for l in open(HERE / "porty-wyjatki.tsv") if "\t" in l}

cache = {}
def old_line(p, n):
    if p not in cache: cache[p] = subprocess.check_output(["git", "-C", str(ROOT), "show", f"{BASE}:{D}{p}"], text=True).splitlines()
    return cache[p][n - 1]
def find(p, name):
    for i, l in enumerate((ROOT / D / p).read_text().splitlines(), 1):
        m = re.match(DEF, l)
        if m and m[1] == name: return i
def fill(t):
    def f(m):
        n = find(m[1], m[2]) or sys.exit(f"wyjątek: brak {m[0]}")
        return f"{m[1]}:{n} `{m[2]}`"
    return re.sub(r"\{([\w/.]+)#(\w+)\}", f, t)
def snake(n): return re.sub(r"(?<=[a-z0-9])([A-Z])", r"_\1", n).lower().strip("_")

stan, plik = {}, None
for l in STAN.read_text().splitlines():
    if l.startswith("### "): plik = l[4:].split(" (")[0].split("/")[-1]
    m = re.match(r"\| \d+-\d+ \| `([^`]+)`\*? \| ", l)
    if m and plik:
        c = [x.strip() for x in l.strip("|").split(" | ")]
        stan[plik, m[1]] = (c[3], c[4], c[6].rstrip("| "))
out, brak = [], []
for r in csv.DictReader(open(HERE / "funkcje.tsv"), delimiter="\t"):
    if "Function" not in r["rodzaj"]: continue
    k = f"{r['plik']}:{r['nazwa']}"; port, uw = None, ""
    if k in WYJATKI: port, uw = (fill(x) if x != "-" else "" for x in WYJATKI[k])
    elif (r["plik"], r["nazwa"]) in stan:
        p, sesja, uwaga = stan[r["plik"], r["nazwa"]]
        locs = []
        for x in p.split("<br>"):
            m = re.match(r"([\w/]+\.rs):(\d+)$", x)
            if m:
                f = m[1]
                nm = re.match(DEF, old_line(f, int(m[2])))
                n = find(f, nm[1]) if nm else None
                if not n: print("ZNIKŁO", k, x, nm and nm[1]); continue
                locs.append(f"{f}:{n} `{nm[1]}`")
        if locs: port = "; ".join(locs)
        elif sesja == "nd": port, uw = "nie dotyczy", uwaga
        elif "wchłonięte" in p: port, uw = "wchłonięte", uwaga
    elif r["modul"] in PLIKI:
        for f in PLIKI[r["modul"]]:
            n = find(f, snake(r["nazwa"]))
            if n: port = f"{f}:{n} `{snake(r['nazwa'])}`"; break
    if not port: port = "BRAK"; brak.append((r["modul"], k))
    out.append((r["modul"], r["plik"], r["nazwa"], r["linia_od"], r["linia_do"], port, uw))
with open(HERE / "porty.tsv", "w") as h:
    print("modul", "plik", "funkcja", "linia_od", "linia_do", "port", "uwaga", sep="\t", file=h)
    for o in out: print(*o[:-1], o[-1] or "-", sep="\t", file=h)
for b in brak: print("BRAK", *b)
