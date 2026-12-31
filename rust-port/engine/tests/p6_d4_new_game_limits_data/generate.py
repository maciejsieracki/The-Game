#!/usr/bin/env python3
"""D4 new-game wizard limits: generator of `data/new-game-limits.json`.

Source: `tests/p6_d4_civ_capacity_data/agregat-pomiar.csv` (only `gen = 2`, the Malenki and Maly
sizes, continents/islands, land share 20..80). The script does NOT compute its own data: it copies
the measured cells and computes the limit table with the owner's rule (2026-12-23/24). The same
rule lives in the engine (`src/domain/new_game_limits.rs`); the test
`p6_d4_new_game_limits` compares the engine result with the `table` field and with the CSV in the
`measurement` field.

Run (from rust-port/engine):
    python3 tests/p6_d4_new_game_limits_data/generate.py          # write
    python3 tests/p6_d4_new_game_limits_data/generate.py --check  # exit 1 when the file is stale

The limit table is one for all epochs: the civ counts it checks are the union of the menus of all
epochs, from `data/e-start-params.json` (typy_cywilizacji_per_epoka, a data key name). The field
`reference_menu_stone` keeps the stone-epoch menus (the measured epoch). The city-state
values from `data/e-start-params.json` (miasta_panstwa) together with the thresholds in
`data/derived/mapgen-nowa-gra.json` (the same as `miasta_panstwa_triple` and
`civ_types_triple_for_map_label` in the engine).
"""

import csv
import json
import sys
from pathlib import Path

ENGINE = Path(__file__).resolve().parents[2]
CSV_PATH = ENGINE / "tests" / "p6_d4_civ_capacity_data" / "agregat-pomiar.csv"
OUT_PATH = ENGINE / "data" / "new-game-limits.json"
EST = ENGINE / "data" / "e-start-params.json"
NOWA = ENGINE / "data" / "derived" / "mapgen-nowa-gra.json"

SHARE_THRESHOLD = 0.90
# Size and world-type labels are game data keys (the CSV and the menus use them).
SIZES = ["Malenki", "Mały"]  # i18n-allow: game data labels of the map-size menu
WORLD_TYPES = ["kontynenty", "wyspy"]  # i18n-allow: game data labels of the world type
LAND_SHARES = [20, 30, 40, 50, 60, 70, 80]
EPOCHS = ["kamien", "braz", "zelazo"]  # i18n-allow: game data epoch ids


def offered_civ_opts(size, est):
    """Civ counts the menus of all epochs offer, ascending, without duplicates."""
    per_epoch = est["skala_mapy"][size]["typy_cywilizacji_per_epoka"]
    return sorted({per_epoch[e][name] for e in EPOCHS for name in ("min", "default", "max")})


def reference_menu_stone(size, est, nowa):
    """(min, default, max) triples as the engine computes them: civ from e-start, city-states from miasta_panstwa + thresholds."""
    civ = est["skala_mapy"][size]["typy_cywilizacji_per_epoka"]["kamien"]
    tz = nowa["typy_cywilizacji"]["triple_z_domyslnej"]
    mp = nowa["miasta_panstwa"]
    default = est["skala_mapy"][size]["miasta_panstwa"]
    upper = min(default + tz["krok_max"], mp["sufit"])
    lower = max(tz["minimum"], default - tz["krok_min"])
    if lower >= upper:
        lower = max(tz["minimum"], upper - tz["krok_rozdzielenia"])
    civ_opts = sorted({civ["min"], civ["default"], civ["max"]})
    city_state_opts = sorted({lower, default, upper})
    return civ_opts, city_state_opts


def load_cells():
    cells = {}
    with open(CSV_PATH, encoding="utf-8") as fh:
        for row in csv.DictReader(fh):
            if row["gen"] != "2" or row["size"] not in SIZES:
                continue
            key = (row["size"], row["typ"], int(row["land"]), int(row["k_req"]), int(row["c_req"]))
            share = float(row["share_fits"])
            if key in cells and cells[key] != share:
                raise SystemExit(f"conflicting measurement row: {key}")
            cells[key] = share
    return cells


def fits(cells, size, world_type, land, k, c):
    """Measured share; for a pair without a measurement: the nearest measured pair with k'>=k, c'>=c
    (sum of distances, tie: smaller k', then smaller c'); no such pair -> None (pair not offered)."""
    value = cells.get((size, world_type, land, k, c))
    if value is not None:
        return value >= SHARE_THRESHOLD
    best = None
    for (s, t, l, kk, cc), share in cells.items():
        if (s, t, l) != (size, world_type, land) or kk < k or cc < c:
            continue
        dist = (kk - k) + (cc - c)
        cand = (dist, kk, cc, share)
        if best is None or cand[:3] < best[:3]:
            best = cand
    return None if best is None else best[3] >= SHARE_THRESHOLD


def cap(opts, ok):
    """Largest K: every offered value <= K satisfies ok(). None = no limit."""
    for v in opts:
        if not ok(v):
            return v - 1
    return None


def build():
    est = json.loads(EST.read_text(encoding="utf-8"))
    nowa = json.loads(NOWA.read_text(encoding="utf-8"))
    cells = load_cells()
    reference = {}
    for size in SIZES:
        civ_opts, city_state_opts = reference_menu_stone(size, est, nowa)
        reference[size] = {"civ": civ_opts, "city_states": city_state_opts}
    table = []
    for size in SIZES:
        civ_opts = offered_civ_opts(size, est)
        city_state_opts = reference[size]["city_states"]
        for world_type in WORLD_TYPES:
            for land in LAND_SHARES:
                civ_max = cap(civ_opts, lambda k: fits(cells, size, world_type, land, k, city_state_opts[0]))
                city_states_max = {}
                for k in civ_opts:
                    city_states_max[str(k)] = cap(city_state_opts, lambda c: fits(cells, size, world_type, land, k, c))
                table.append({"size": size, "world_type": world_type, "land": land,
                              "civ_max": civ_max, "city_states_max": city_states_max})
    measurement = [
        {"size": s, "world_type": t, "land": l, "k": k, "c": c, "share": v}
        for (s, t, l, k, c), v in sorted(cells.items())
    ]
    return {
        "_description": "D4 new-game wizard limits (Malenki, Maly; continents, islands). Generated by "
                        "tests/p6_d4_new_game_limits_data/generate.py from agregat-pomiar.csv (gen = 2). Do not edit by hand.",
        "source": "rust-port/engine/tests/p6_d4_civ_capacity_data/agregat-pomiar.csv",
        "gen": 2,
        "share_threshold": SHARE_THRESHOLD,
        "reference_menu_stone": reference,
        "measurement": measurement,
        "table": table,
    }


def main():
    data = build()
    text = json.dumps(data, ensure_ascii=False, indent=1) + "\n"
    if "--check" in sys.argv:
        current = OUT_PATH.read_text(encoding="utf-8") if OUT_PATH.exists() else ""
        if current != text:
            print("new-game-limits.json is stale", file=sys.stderr)
            return 1
        print("new-game-limits.json is up to date")
        return 0
    OUT_PATH.write_text(text, encoding="utf-8")
    print(f"wrote {OUT_PATH} ({len(data['measurement'])} cells, {len(data['table'])} table rows)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
