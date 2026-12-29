#!/usr/bin/env python3
"""Summarize controlled MEASMAN r3 JSON for battle #23, preserving source rows."""
import json
import sys


def load(paths):
    rows = []
    for path in paths:
        rows.extend(json.load(open(path, encoding="utf-8")))
    return rows


def first_order(row):
    strikes = [ev for ev in row.get("trace", []) if ev.get("ev") == "manualStrike"]
    if not strikes:
        return None
    ev = strikes[0]
    next_activation = min(
        (a["seq"] for a in row.get("trace", []) if a.get("ev") == "act" and a["seq"] > ev["seq"]),
        default=float("inf"),
    )
    blows = [
        b for b in row.get("blows", [])
        if ev["seq"] < b["seq"] < next_activation and b.get("side") == "atk" and b.get("att") == ev.get("id")
    ]
    return ev, blows


def main(paths):
    by_version = {}
    for row in load(paths):
        tag = row["tag"]
        by_version.setdefault(tag, []).append(row)
        assert row["mode"] == "attack" and row["shim"] == "0" and row["diff"] == "1.05" and row["speedIdx"] == "9"
        assert row.get("webglAttempts") == []

    for tag in sorted(by_version):
        for row in sorted(by_version[tag], key=lambda x: x["scen"]):
            first = first_order(row)
            if first is None:
                action = "no manualStrike trace"
            else:
                ev, blows = first
                action = f"first order round={ev['round']} {ev['id']}->{ev['tgt']} blows={len(blows)}"
                if blows:
                    action += " rolls=" + ",".join(f"{b['roll']:.7f}:dmg{b['dmg']}" for b in blows)
            print(
                f"{tag} | {row['scen']} | seed={row['seed']} | blowsAtk={row['blowsAtk']} "
                f"hitsAtk={row['hitsAtk']} | {action} | webgl={len(row.get('webglAttempts', []))}"
            )


if __name__ == "__main__":
    if len(sys.argv) < 2:
        raise SystemExit("usage: python3 -B battle23-first-order-summary.py A.json B.json C.json")
    main(sys.argv[1:])
