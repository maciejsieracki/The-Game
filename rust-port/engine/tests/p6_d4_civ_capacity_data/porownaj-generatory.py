#!/usr/bin/env python3
"""Porownanie markerow generatora (1 = FAITHFUL, 2 = CURRENT) na tej samej probie seedow.

Uzycie (z katalogu tests/p6_d4_civ_capacity_data):
    python3 porownaj-generatory.py porownanie/<rozmiar>-<typ>.csv [...]

Dla kazdej pary (rozmiar, typ, land, seed, k_label, c_label) z markerem 1 i 2 porownuje pola
liczace miasta i cywilizacje (COMPARED). Wiersze LIMIT_CZASU nie sa porownywane; mapy przerwane
w ktorymkolwiek markerze sa wypisane osobno. Pola czasowe (gen_ms, plan_ms) pomijane.
Wynik: liczba par, liczba roznic na pole, lista roznic (do 30), tabela per (rozmiar, typ, land).
"""

import csv
import sys
from collections import Counter, defaultdict

COMPARED = [
    "requested_typy", "civs_raw", "cs_slots_raw", "civ_slots_raw", "pend_raw", "pend_kolizje",
    "status", "civs_placed", "cs_placed", "cs_min_per_civ", "fits", "blad",
]


def load(paths):
    rows = []
    for p in paths:
        with open(p, encoding="utf-8") as fh:
            rows.extend(csv.DictReader(fh))
    return rows


def main():
    rows = load(sys.argv[1:])
    pairs = defaultdict(dict)
    limits = set()
    for r in rows:
        key = (r["size"], r["typ"], r["land"], r["seed"], r["k_label"], r["c_label"])
        if r["status"] == "LIMIT_CZASU":
            limits.add((r["size"], r["typ"], r["land"], r["seed"], r["gen"]))
            continue
        pairs[key][r["gen"]] = r
    diff_count = Counter()
    per_cell = defaultdict(lambda: [0, 0])  # [pary, pary z roznica]
    shown = []
    n_pairs = 0
    for key, by_gen in pairs.items():
        if "1" not in by_gen or "2" not in by_gen:
            continue
        n_pairs += 1
        a, b = by_gen["1"], by_gen["2"]
        cell = (key[0], key[1], key[2])
        per_cell[cell][0] += 1
        differs = False
        for f in COMPARED:
            if a[f] != b[f]:
                diff_count[f] += 1
                differs = True
                if len(shown) < 30:
                    shown.append((key, f, a[f], b[f]))
        if differs:
            per_cell[cell][1] += 1
    print(f"pary (gen 1 vs gen 2, bez LIMIT): {n_pairs}")
    print("roznice na pole:", dict(diff_count) if diff_count else "brak")
    print("mapy przerwane LIMIT_CZASU (rozmiar, typ, land, seed, gen):")
    for item in sorted(limits):
        print("  ", ",".join(item))
    print("per (rozmiar, typ, land): pary / pary z roznica")
    for cell in sorted(per_cell, key=lambda c: (c[0], c[1], -int(c[2]))):
        print("  ", ",".join(cell), per_cell[cell][0], per_cell[cell][1])
    if shown:
        print("pierwsze roznice (klucz, pole, gen1, gen2):")
        for item in shown:
            print("  ", item)


if __name__ == "__main__":
    main()
