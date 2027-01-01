#!/usr/bin/env python3
"""Generates web-start-techs.json from the pinned web tech table (pin 07d2fbd72).

Usage (from the repository root, the pin is read with git show, nothing is executed from the data):
  git show 07d2fbd72f758705f8e1d59cc4968027ffbafe75:gra/data/tech.json > <dir>/tech.json
  python3 -I gen_web_start_techs.py <dir>/tech.json > web-start-techs.json

Mirrors web `grantTechEpokWczesniejszych` (gra/src/game/research.ts:596-612): `braz` grants the techs of
epoch `Kamień`, `zelazo` grants `Kamień` and `Brąz` (exact label match on `Epoka`), `kamien` grants nothing.
The web gives the same set to every AI owner (gra/src/main.ts:2582-2586, setupAiOwnerEpoch).
"""
import json
import sys

PIN = "07d2fbd72f758705f8e1d59cc4968027ffbafe75"
PRIOR = {"kamien": [], "braz": ["Kamień"], "zelazo": ["Kamień", "Brąz"]}

with open(sys.argv[1], encoding="utf-8") as handle:
    techs = json.load(handle)["technologie"]

out = {
    "_pin": PIN,
    "_source": "gra/data/tech.json (pin), field technologie[].Technologia / Epoka",
    "epochs": {},
}
for epoch, labels in PRIOR.items():
    granted = sorted(
        {row["Technologia"] for row in techs if row.get("Technologia") and (row.get("Epoka") or "") in labels}
    )
    out["epochs"][epoch] = granted
json.dump(out, sys.stdout, ensure_ascii=False, indent=2)
sys.stdout.write("\n")
