#!/usr/bin/env python3
"""Extract the matched crossover city/owner readouts from compressed runner JSONL."""
import gzip
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
OUT = {}
for label in ("control", "swapped"):
    turns = {}
    with gzip.open(ROOT / label / "turns.jsonl.gz", "rt", encoding="utf-8") as stream:
        for line in stream:
            row = json.loads(line)
            if row.get("turn") not in (2, 5, 10, 15, 20, 25):
                continue
            audit = row["growthAudit"]
            cities = audit["cities"]
            if isinstance(cities, list):
                cities = {c["cityId"]: c for c in cities}
            turns[str(row["turn"])] = {
                "selectedCities": {
                    city_id: {
                        "owner": cities[city_id]["owner"],
                        "population": cities[city_id]["population"],
                        "buildings": cities[city_id]["buildings"],
                        "improvementsInNeighborhood": [
                            tile["improvement"] for tile in cities[city_id]["neighborhood"]
                            if tile.get("improvement") != "brak"
                        ],
                    }
                    for city_id in ("city0", "city12")
                },
                "irrigation": audit["irrigation"],
                "playerAutopilot": audit["playerAutopilot"],
                "growthPace": audit["growthPace"],
            }
    summary = json.loads((ROOT / label / "summary.json").read_text(encoding="utf-8"))
    OUT[label] = {"summary": summary, "selectedTurns": turns}
print(json.dumps(OUT, ensure_ascii=False, indent=2))
