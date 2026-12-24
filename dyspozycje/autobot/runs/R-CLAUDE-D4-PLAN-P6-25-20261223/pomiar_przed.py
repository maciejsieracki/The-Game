#!/usr/bin/env python3
"""Pomiar PRZED: ile funkcji pinu stara tabela wskazuje błędnie, także po najlepszym stałym przesunięciu pliku."""
import csv, json
from collections import defaultdict
from pathlib import Path
H = Path(__file__).resolve().parent
Z = json.loads((H / "zakresy.json").read_text())
own = {(f, i): m for m, v in Z["moduly"].items() for f, a, b in v["stare"] for i in range(a, b + 1)}
F = defaultdict(list)
for r in csv.DictReader(open(H / "funkcje.tsv"), delimiter="\t"):
    if "Function" in r["rodzaj"] and r["modul"] != "-": F[r["plik"]].append((int(r["linia_od"]), int(r["linia_do"]), r["modul"]))
bad = lambda f, k: sum(not (own.get((f, a - k)) == own.get((f, b - k)) == m) for a, b, m in F[f])
tot = [0, 0, 0]
for f, l in sorted(F.items()):
    k = min(range(-50, 401), key=lambda k: (bad(f, k), abs(k)))
    tot = [tot[0] + len(l), tot[1] + bad(f, 0), tot[2] + bad(f, k)]
    if bad(f, 0): print(f"{f}: {len(l)} funkcji, błędnych {bad(f, 0)}, po najlepszym stałym przesunięciu (+{k}) {bad(f, k)}")
print("razem funkcji {}, błędnych {}, po stałym przesunięciu {}".format(*tot))
