#!/usr/bin/env python3
"""D4 limity kreatora nowej gry: generator danych `data/new-game-limits.json`.

Zrodlo: `tests/p6_d4_civ_capacity_data/agregat-pomiar.csv` (tylko `gen = 2`, rozmiary
Malenki i Mały, typy kontynenty/wyspy, udzial lądu 20..80). Skrypt NIE liczy wlasnych
danych: przepisuje komorki pomiaru i liczy tabele limitow wedlug reguly z decyzji
wlasciciela (2026-12-23/24). Ta sama regula jest w silniku
(`src/domain/mapgen/new_game_limits.rs`); test `p6_d4_new_game_limits` porownuje
wynik silnika z polem `tabela` i CSV z polem `pomiar`.

Uruchamianie (z katalogu rust-port/engine):
    python3 tests/p6_d4_new_game_limits_data/generate.py          # zapis
    python3 tests/p6_d4_new_game_limits_data/generate.py --check  # kod 1 gdy plik nieaktualny

Menu referencyjne (epoka kamien, niezalezne od epoki wyboru): trojki z
`data/e-start-params.json` (typy_cywilizacji_per_epoka.kamien) oraz miast-panstw z
`data/e-start-params.json` (miasta_panstwa) i progow z `data/derived/mapgen-nowa-gra.json`
(to samo co `miasta_panstwa_triple` / `civ_types_triple_for_map_label` w silniku).
"""

import csv
import json
import math
import sys
from pathlib import Path

ENGINE = Path(__file__).resolve().parents[2]
CSV_PATH = ENGINE / "tests" / "p6_d4_civ_capacity_data" / "agregat-pomiar.csv"
OUT_PATH = ENGINE / "data" / "new-game-limits.json"
EST = ENGINE / "data" / "e-start-params.json"
NOWA = ENGINE / "data" / "derived" / "mapgen-nowa-gra.json"

PROG = 0.90
ROZMIARY = ["Malenki", "Mały"]
TYPY = ["kontynenty", "wyspy"]
UDZIALY = [20, 30, 40, 50, 60, 70, 80]


def menu_kamien(rozmiar, est, nowa):
    """Trojka (min, default, max) wg silnika: civ z e-start, cs z miasta_panstwa + progi."""
    civ = est["skala_mapy"][rozmiar]["typy_cywilizacji_per_epoka"]["kamien"]
    tz = nowa["typy_cywilizacji"]["triple_z_domyslnej"]
    mp = nowa["miasta_panstwa"]
    d = est["skala_mapy"][rozmiar]["miasta_panstwa"]
    mx = min(d + tz["krok_max"], mp["sufit"])
    mn = max(tz["minimum"], d - tz["krok_min"])
    if mn >= mx:
        mn = max(tz["minimum"], mx - tz["krok_rozdzielenia"])
    civ_opts = sorted({civ["min"], civ["default"], civ["max"]})
    cs_opts = sorted({mn, d, mx})
    return civ_opts, cs_opts


def load_cells():
    cells = {}
    with open(CSV_PATH, encoding="utf-8") as fh:
        for r in csv.DictReader(fh):
            if r["gen"] != "2" or r["size"] not in ROZMIARY:
                continue
            key = (r["size"], r["typ"], int(r["land"]), int(r["k_req"]), int(r["c_req"]))
            share = float(r["share_fits"])
            if key in cells and cells[key] != share:
                raise SystemExit(f"sprzeczny wiersz pomiaru: {key}")
            cells[key] = share
    return cells


def fits(cells, size, typ, land, k, c):
    """Udzial zmierzony; para bez pomiaru: najblizsza zmierzona z k'>=k, c'>=c (suma odleglosci,
    remis: mniejsze k', potem mniejsze c'); brak takiej pary -> None (para nieoferowana)."""
    v = cells.get((size, typ, land, k, c))
    if v is not None:
        return v >= PROG
    best = None
    for (s, t, l, kk, cc), share in cells.items():
        if (s, t, l) != (size, typ, land) or kk < k or cc < c:
            continue
        dist = (kk - k) + (cc - c)
        cand = (dist, kk, cc, share)
        if best is None or cand[:3] < best[:3]:
            best = cand
    return None if best is None else best[3] >= PROG


def cap(opts, ok):
    """Najwieksza liczba K: kazda oferowana wartosc <= K spelnia ok(). None = brak limitu."""
    for v in opts:
        if not ok(v):
            return v - 1
    return None


def build():
    est = json.loads(EST.read_text(encoding="utf-8"))
    nowa = json.loads(NOWA.read_text(encoding="utf-8"))
    cells = load_cells()
    menu = {}
    for r in ROZMIARY:
        civ_opts, cs_opts = menu_kamien(r, est, nowa)
        menu[r] = {"civ": civ_opts, "cs": cs_opts}
    tabela = []
    for r in ROZMIARY:
        civ_opts, cs_opts = menu[r]["civ"], menu[r]["cs"]
        for t in TYPY:
            for u in UDZIALY:
                civ_max = cap(civ_opts, lambda k: fits(cells, r, t, u, k, cs_opts[0]))
                cs_max = {}
                for k in civ_opts:
                    cs_max[str(k)] = cap(cs_opts, lambda c: fits(cells, r, t, u, k, c))
                tabela.append({"rozmiar": r, "typ": t, "udzial": u,
                               "civ_max": civ_max, "cs_max": cs_max})
    pomiar = [
        {"rozmiar": s, "typ": t, "udzial": l, "k": k, "c": c, "share": v}
        for (s, t, l, k, c), v in sorted(cells.items())
    ]
    return {
        "_opis": "D4 limity kreatora nowej gry (Malenki, Mały; kontynenty, wyspy). Generowane przez "
                 "tests/p6_d4_new_game_limits_data/generate.py z agregat-pomiar.csv (gen = 2). Nie edytować ręcznie.",
        "zrodlo": "rust-port/engine/tests/p6_d4_civ_capacity_data/agregat-pomiar.csv",
        "gen": 2,
        "prog_zapas": PROG,
        "menu_kamien": menu,
        "pomiar": pomiar,
        "tabela": tabela,
    }


def main():
    data = build()
    text = json.dumps(data, ensure_ascii=False, indent=1) + "\n"
    if "--check" in sys.argv:
        current = OUT_PATH.read_text(encoding="utf-8") if OUT_PATH.exists() else ""
        if current != text:
            print("new-game-limits.json nieaktualny", file=sys.stderr)
            return 1
        print("new-game-limits.json aktualny")
        return 0
    OUT_PATH.write_text(text, encoding="utf-8")
    print(f"zapisano {OUT_PATH} ({len(data['pomiar'])} komorek, {len(data['tabela'])} wierszy tabeli)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
