#!/usr/bin/env python3
"""Agregaty pomiaru D4 (macierz cywilizacji), przeliczane z surowych wierszy CSV.

Uzycie (z katalogu tests/p6_d4_civ_capacity_data):
    python3 agregat.py <plik_agregatu.csv> [<plik_tabeli.md>] [<plik_czasow_map.csv>]

Wejscie: wszystkie pliki `<rozmiar>-<typ>.csv` z tego katalogu (wiersz na seed x udzial lądu x
kombinacje zadan, zapisane przez `d4_capacity_measure`). Kolumna `gen` = marker generatora sesji
(1 = FAITHFUL, runda 1; 2 = CURRENT, runda 2). Wiersz `LIMIT_CZASU` = mapa przerwana limitem czasu
generacji; nie wchodzi do rozkladow, liczona osobno jako `n_limit`.

Zasady liczenia (jawne, zeby Evaluator mogl odtworzyc tabele bez zalozen):
- Wiersz bez planu sesji (status inny niz OK: BRAK_KLASTRA_GRACZA, START_NIEPRZEJEZDNY, BLAD_*,
  PANIKA) liczy sie jako 0 postawionych cywilizacji i 0 miast-panstw w statystykach rozkladu.
  Osobno podawana jest liczba takich seedow (n_brak_gracza, n_start, n_blad).
- Percentyl 10 = metoda najblizszego rzedu (dolny ogon): v[ceil(0.1*n)-1].
- Mediana = mediana dolna dla parzystego n (liczby calkowite).
- `share_fits` = odsetek seedow, w ktorych zmiescilo sie wszystko, co zadano (cywilizacje i
  co najmniej `c_req` miast-panstw na kazda postawiona cywilizacje).
- Mapa `LIMIT_CZASU` nie wchodzi do rozkladow (ani do odsetka seedow). Komorka z przerwanymi mapami
  ma `n_limit > 0` i jest oznaczona w tabeli jako obciazona.
- Poziomy kreatora (epoka kamien) sa wpisane tu z tych samych wartosci, co asercje testu
  `d4_capacity_wizard_levels_match_table` w p6_d4_civ_capacity.rs.
"""

import csv
import glob
import math
import os
import statistics
import sys
from collections import defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))

# Poziomy kreatora, epoka kamien (e-start-params.json, miasta_panstwa_triple).
WIZ = {
    "Malenki": dict(civ_min=2, civ_def=3, civ_max=5, cs_min=3, cs_def=4, cs_max=5),
    "Mały": dict(civ_min=3, civ_def=4, civ_max=6, cs_min=4, cs_def=5, cs_max=6),
    "Standardowy": dict(civ_min=4, civ_def=5, civ_max=7, cs_min=5, cs_def=6, cs_max=7),
}
POOL = 8  # epoch_civ_type_pool(kamien)
SUFIT = 9  # max_miast_panstwa()

OK = "OK"
LIMIT = "LIMIT_CZASU"
RAW_FILES = {f"{size}-{typ}.csv" for size in ("malenki", "maly", "standardowy") for typ in ("kontynenty", "wyspy")}
THRESHOLDS = [("zapas", 0.90), ("ostrzejszy", 1.00), ("lagodniejszy", 0.50)]


def pct10(values):
    v = sorted(values)
    n = len(v)
    return v[max(0, math.ceil(0.10 * n) - 1)]


def median_low(values):
    return int(statistics.median_low(values))


def fmt(x):
    return "" if x is None else str(x)


def load_rows():
    rows = []
    for path in sorted(glob.glob(os.path.join(HERE, "*-*.csv"))):
        if os.path.basename(path) not in RAW_FILES:
            continue
        with open(path, encoding="utf-8") as fh:
            for r in csv.DictReader(fh):
                r["_file"] = os.path.basename(path)
                rows.append(r)
    return rows


def keep_complete_seeds(rows):
    """Odrzuca seedy niepelne (przerwany przebieg zapisuje seed wiersz po wierszu).

    Pelny seed ma tyle wierszy, ile kombinacji zadan dla danego rozmiaru i typu (maksimum po seedach).
    Zwraca (zachowane_wiersze, liczba_odrzuconych_seedow)."""
    by_seed = defaultdict(list)
    for r in rows:
        by_seed[(r["size"], r["typ"], r["land"], r["seed"])].append(r)
    expected = defaultdict(int)
    for (size, typ, _, _), rs in by_seed.items():
        expected[(size, typ)] = max(expected[(size, typ)], len(rs))
    kept, dropped = [], 0
    for (size, typ, _, _), rs in by_seed.items():
        if len(rs) == expected[(size, typ)]:
            kept.extend(rs)
        else:
            dropped += 1
    return kept, dropped


def level_of_k(size, k):
    w = WIZ[size]
    names = [n for n in ("civ_min", "civ_def", "civ_max") if w[n] == k]
    return "/".join(names)


def level_of_c(size, c):
    w = WIZ[size]
    names = [n for n in ("cs_min", "cs_def", "cs_max") if w[n] == c]
    if c == SUFIT:
        names.append("sufit")
    if c == 0:
        names.append("0")
    return "/".join(names)


def limit_seeds_of(rows):
    """Klucze (rozmiar, typ, land, seed) mapy przerwanej limitem czasu."""
    return {(r["size"], r["typ"], r["land"], r["seed"]) for r in rows if r["status"] == LIMIT}


def aggregate(rows):
    limits = limit_seeds_of(rows)
    groups = defaultdict(list)
    for r in rows:
        key = (r["size"], r["typ"], int(r["land"]), r["k_label"], int(r["k_req"]), r["c_label"], int(r["c_req"]))
        groups[key].append(r)

    out = []
    for key in sorted(groups, key=lambda k: (k[0], k[1], -k[2], k[4], k[6])):
        size, typ, land, k_label, k_req, c_label, c_req = key
        all_rs = groups[key]
        n_limit = len({r["seed"] for r in all_rs if (r["size"], r["typ"], r["land"], r["seed"]) in limits})
        gens = sorted({r["gen"] for r in all_rs})
        # Mapy przerwane nie wchodza do rozkladow.
        rs = [r for r in all_rs if r["status"] != LIMIT]
        seeds = {r["seed"] for r in rs}
        n = len(rs)
        if n == 0:
            out.append(
                {
                    "size": size, "typ": typ, "land": land, "k_label": k_label, "k_req": k_req,
                    "c_label": c_label, "c_req": c_req, "poziom_k": level_of_k(size, k_req),
                    "poziom_c": level_of_c(size, c_req), "n_seedow": 0, "n_wierszy": 0,
                    "n_limit": n_limit, "gen": "/".join(gens), "share_fits": 0,
                }
            )
            continue
        ok = [r for r in rs if r["status"] == OK]
        civs = [int(r["civs_placed"]) if r["status"] == OK else 0 for r in rs]
        cs = [int(r["cs_placed"]) if r["status"] == OK else 0 for r in rs]
        cs_civ = [int(r["cs_min_per_civ"]) if r["status"] == OK else 0 for r in rs]
        fits = sum(1 for r in rs if r["fits"] == "1")
        req = [int(r["requested_typy"]) for r in rs]
        out.append(
            {
                "size": size,
                "typ": typ,
                "land": land,
                "k_label": k_label,
                "k_req": k_req,
                "c_label": c_label,
                "c_req": c_req,
                "poziom_k": level_of_k(size, k_req),
                "poziom_c": level_of_c(size, c_req),
                "n_seedow": len(seeds),
                "n_wierszy": n,
                "n_limit": n_limit,
                "gen": "/".join(gens),
                "n_ok": len(ok),
                "n_brak_gracza": sum(1 for r in rs if r["status"] == "BRAK_KLASTRA_GRACZA"),
                "n_start_nieprzej": sum(1 for r in rs if r["status"] == "START_NIEPRZEJEZDNY"),
                "n_blad": sum(1 for r in rs if r["status"] not in (OK, "BRAK_KLASTRA_GRACZA", "START_NIEPRZEJEZDNY")),
                "req_med": median_low(req),
                "ogr_pula": sum(1 for r in rs if int(r["requested_typy"]) < k_req),
                "civs_min": min(civs),
                "civs_p10": pct10(civs),
                "civs_med": median_low(civs),
                "cs_min": min(cs),
                "cs_p10": pct10(cs),
                "cs_med": median_low(cs),
                "cs_civ_min": min(cs_civ),
                "cs_civ_p10": pct10(cs_civ),
                "cs_civ_med": median_low(cs_civ),
                "n_fits": fits,
                "share_fits": round(fits / n, 4),
                "pend_kolizje_suma": sum(int(r["pend_kolizje"]) for r in rs),
                "gen_ms_med": median_low([int(r["gen_ms"]) for r in rs]),
                "gen_ms_max": max(int(r["gen_ms"]) for r in rs),
                "plan_ms_med": median_low([int(r["plan_ms"]) for r in rs]),
            }
        )
    return out


AGG_FIELDS = [
    "size", "typ", "land", "k_label", "k_req", "poziom_k", "c_label", "c_req", "poziom_c",
    "n_seedow", "n_wierszy", "n_limit", "gen", "n_ok", "n_brak_gracza", "n_start_nieprzej", "n_blad",
    "req_med", "ogr_pula",
    "civs_min", "civs_p10", "civs_med",
    "cs_min", "cs_p10", "cs_med",
    "cs_civ_min", "cs_civ_p10", "cs_civ_med",
    "n_fits", "share_fits", "pend_kolizje_suma", "gen_ms_med", "gen_ms_max", "plan_ms_med",
]


def write_agg(path, agg):
    with open(path, "w", encoding="utf-8", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=AGG_FIELDS, extrasaction="ignore", lineterminator="\n")
        w.writeheader()
        for row in agg:
            w.writerow(row)


def find(agg, size, typ, land, k=None, c=None):
    for a in agg:
        if a["size"] == size and a["typ"] == typ and a["land"] == land:
            if k is not None and a["k_req"] != k:
                continue
            if c is not None and a["c_req"] != c:
                continue
            yield a


def limit_civs_at_c(agg, size, typ, land, c_req, thr):
    """Najwieksza liczba cywilizacji przy zadanych c miast-panstw na klaster, z odsetkiem seedow >= thr.

    Zwraca None, gdy zaden poziom nie spelnia progu (wtedy w tabeli: 0 po zaokragleniu w dol)."""
    best = None
    for a in find(agg, size, typ, land, c=c_req):
        if a["share_fits"] >= thr and (best is None or a["k_req"] > best):
            best = a["k_req"]
    return best


def limit_cs_per_civ(agg, size, typ, land, k_req, thr):
    """Najwieksza liczba miast-panstw na cywilizacje przy k_req cywilizacjach (c >= 1, prog thr)."""
    best = 0
    for a in find(agg, size, typ, land, k=k_req):
        if a["c_req"] > 0 and a["share_fits"] >= thr and a["c_req"] > best:
            best = a["c_req"]
    return best


def annotate_civs(value):
    if value is None:
        return "brak"
    return f"{value} (pula)" if value == POOL else str(value)


def annotate_cs(value):
    if value is None or value == 0:
        return "brak"
    return f"{value} (sufit)" if value == SUFIT else str(value)


def triple(values):
    return " · ".join(values)


def build_table(agg):
    """Tabela dla wlasciciela: trzy warianty (ostrzejszy · zapas · lagodniejszy) w kazdej komorce.

    Kolumny odpowiadaja pozycjom 4a i 4b z dispatchu: cywilizacje przy 0, minimum i domyslnej liczbie
    miast-panstw; miasta-panstwa na cywilizacje przy minimum i domyslnej liczbie cywilizacji."""
    variants = [("ostrzejszy", 1.00), ("zapas", 0.90), ("lagodniejszy", 0.50)]
    lines = []
    lines.append("# Tabela limitow kreatora - pomiar D4 (epoka kamien)")
    lines.append("")
    lines.append(
        "Kazda komorka: **ostrzejszy · zapas · łagodniejszy**. Ostrzejszy = wszystkie seedy "
        "(100%), zapas = co najmniej 90% seedow, łagodniejszy = co najmniej 50% seedow. Liczba to "
        "najwieksza wartosc, przy ktorej odpowiedni odsetek seedow zmiescil wszystko, co zadano. "
        "`(pula)` = limit daje pula cywilizacji epoki (8), `(sufit)` = sufit kreatora (9 miast-panstw), "
        "`brak` = zaden poziom nie spelnil progu. Wyjasnienia i wnioski: 14-operator-r2.md (runda 2); kolumna gen: 1 = generator FAITHFUL (runda 1), 2 = generator CURRENT (runda 2)."
    )
    lines.append("")
    for size in ["Malenki", "Mały", "Standardowy"]:
        for typ in ["kontynenty", "wyspy"]:
            cells_any = [a for a in agg if a["size"] == size and a["typ"] == typ]
            lines.append(f"## {size}, {typ}")
            lines.append("")
            if not cells_any:
                lines.append("NIE_ZMIERZONO (brak danych dla tego rozmiaru i typu).")
                lines.append("")
                continue
            lines.append(
                "| Udział lądu | Cywilizacje przy 0 miast-państw | Cywilizacje przy min. miast-państw | "
                "Cywilizacje przy dom. miast-państw | Miasta-państwa na cywilizację przy min. cywilizacji | "
                "Miasta-państwa na cywilizację przy dom. cywilizacji | Seedy bez klastra gracza przy 0 miast-państw (maks. po cywilizacjach) | Seedy zmierzone |"
            )
            lines.append("|---|---|---|---|---|---|---|---|")
            w = WIZ[size]
            for land in [80, 70, 60, 50, 40, 30, 20]:
                cells = list(find(agg, size, typ, land))
                if not cells:
                    lines.append(f"| {land}% | NIE_ZMIERZONO | NIE_ZMIERZONO | NIE_ZMIERZONO | NIE_ZMIERZONO | NIE_ZMIERZONO | NIE_ZMIERZONO | 0 |")
                    continue
                n_seeds = max(a["n_seedow"] for a in cells)
                n_limit = max(a["n_limit"] for a in cells)
                gens = "/".join(sorted({g for a in cells for g in a["gen"].split("/")}))
                seeds_txt = f"{n_seeds} (gen {gens})" + (f"; przerwane LIMIT_CZASU: {n_limit}" if n_limit else "")
                if n_seeds == 0:
                    lines.append(f"| {land}% | przerwane (LIMIT_CZASU) | przerwane | przerwane | przerwane | przerwane | przerwane | {seeds_txt} |")
                    continue
                civ0 = [annotate_civs(limit_civs_at_c(agg, size, typ, land, 0, t)) for _, t in variants]
                civ_cmin = [annotate_civs(limit_civs_at_c(agg, size, typ, land, w["cs_min"], t)) for _, t in variants]
                civ_cdef = [annotate_civs(limit_civs_at_c(agg, size, typ, land, w["cs_def"], t)) for _, t in variants]
                cs_kmin = [annotate_cs(limit_cs_per_civ(agg, size, typ, land, w["civ_min"], t)) for _, t in variants]
                cs_kdef = [annotate_cs(limit_cs_per_civ(agg, size, typ, land, w["civ_def"], t)) for _, t in variants]
                bez = max((a["n_brak_gracza"] for a in cells if a["c_req"] == 0), default=0)
                lines.append(
                    f"| {land}% | {triple(civ0)} | {triple(civ_cmin)} | {triple(civ_cdef)} | "
                    f"{triple(cs_kmin)} | {triple(cs_kdef)} | {bez} | {seeds_txt} |"
                )
            lines.append("")
    return "\n".join(lines).rstrip("\n") + "\n"


def check_unique(rows):
    """Ten sam (rozmiar, typ, land, seed, kombinacja) nie moze wystapic dwa razy (np. dwa markery)."""
    seen = set()
    for r in rows:
        key = (r["size"], r["typ"], r["land"], r["seed"], r["k_label"], r["c_label"])
        if key in seen:
            sys.exit(f"duplikat wiersza: {key} (sprawdz kolumne gen i pliki)")
        seen.add(key)


def slow_maps(rows):
    """Jedna linia na mape: rozmiar, typ, land, seed, marker, czas generacji, status (do pozycji 15)."""
    maps = {}
    for r in rows:
        key = (r["size"], r["typ"], int(r["land"]), int(r["seed"]), r["gen"])
        maps.setdefault(key, (int(r["gen_ms"]), r["status"]))
    return sorted(
        ((k, ms, st) for k, (ms, st) in maps.items()),
        key=lambda t: (t[0][0], t[0][1], t[0][2], t[0][3]),
    )


def write_slow_maps(path, maps):
    with open(path, "w", encoding="utf-8", newline="") as fh:
        w = csv.writer(fh, lineterminator="\n")
        w.writerow(["size", "typ", "land", "seed", "gen", "gen_ms", "status"])
        for (size, typ, land, seed, gen), ms, st in maps:
            w.writerow([size, typ, land, seed, gen, ms, st])


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(2)
    rows = load_rows()
    if not rows:
        sys.exit("brak wierszy CSV w " + HERE)
    check_unique(rows)
    maps = slow_maps(rows)
    if len(sys.argv) > 3:
        write_slow_maps(sys.argv[3], maps)
        print(f"czasy map: {len(maps)} map -> {sys.argv[3]}")
    rows, dropped = keep_complete_seeds(rows)
    if dropped:
        print(f"uwaga: odrzucono {dropped} niepelnych seedow (przerwany przebieg)")
    agg = aggregate(rows)
    write_agg(sys.argv[1], agg)
    print(f"agregat: {len(agg)} komorek z {len(rows)} wierszy -> {sys.argv[1]}")
    if len(sys.argv) > 2:
        with open(sys.argv[2], "w", encoding="utf-8") as fh:
            fh.write(build_table(agg))
        print(f"tabela -> {sys.argv[2]}")


if __name__ == "__main__":
    main()
