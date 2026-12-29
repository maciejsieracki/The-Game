# G34 TASK04 OP MULTI-CITY-COST — preparation result

Key: `C22/MIG15/TASK04/G34/OP/MULTI-CITY-COST/01`
Status: `BLOCK` for the requested 12/42-city runtime scenario.

## Pinned baseline reviewed

Input: `scratch/host-8223c-04/launcher-result.json`
SHA-256: `9f67c806c0620b063db1b1412365211e3d3b5ffa428aa939529fc61e88729781`
It declares `diagnosticOnly: true`. Its captured path creates one city (Ateny), selects a city production marker, starts a Palace order, and returns to the map. The captured order shows `Koszt: 80` and `Wykup (80)`. It does not show a purchase being executed, measured treasury before/after, a 12/42-city panel, per-city queued counters, a partial purchase/retry, identity rejection, or duplicate charge behavior.

The only city evidence retained here is that pinned single-city diagnostic baseline. No values have been expanded or represented as a runtime result.

## Focused check outcomes

- Source SHA pin: PASS (hash matches the assigned value).
- Pinned source scope: PASS (Ateny, single-city setup; Palace price text 80).
- Multi-city 12/42 scenario and costs/counters: BLOCK (not captured by pinned evidence).
- Partial-purchase retry: BLOCK (no such event in pinned evidence).
- Wrong-identity rejection: BLOCK (no wrong-identity action or observed no-charge snapshot).
- Duplicate-charge protection: BLOCK (no repeated action and actual before/after resource snapshots).
- Runtime claims: none. This work did not launch Chrome or the game and did not generate simulated runtime evidence.

## Host command preparation

The pinned launcher itself writes `launcher-result.json` with exclusive-create mode in its own directory, so rerunning it would collide with the source file. Do not execute it against that path. The eventual host run must use a copied launcher in this new directory with its output path changed to `multi-city-cost-host-result.json`, plus a new capture routine that actually observes the requested 12/42-city purchase/retry path and records source build pins, UTC, exact city identity, row costs, gold/manpower/material snapshots, queued counters, and each purchase attempt. Its runtime must stay headless, muted, loopback-only, and flock-sandboxed.

Prepared invocation once that host-specific capture is supplied (not executed here):

```powershell
node .\scratch\G34-TASK04-OP-MULTI-CITY-COST-01\launcher-multicity-cost.cjs .\scratch\G34-TASK04-OP-MULTI-CITY-COST-01\multi-city-cost-host-result.json
```

The executable is intentionally not fabricated: current evidence does not establish a safe, correct way to synthesize 12/42 in the real UI or the required purchase flow. The pinned launcher remains diagnostic-only and cannot satisfy that capture contract.

## Limits

The assignment is blocked until a host-side capture can exercise the real production panel and record actual transactions. In particular, no test result about transaction costs, retries, identity validation, or duplicate charging should be inferred from this baseline.
