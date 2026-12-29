# Battle #23: controlled manual order comparison

## Run

This diagnostic re-ran the preserved MEASMAN r3 production manual-battle harness on historical commits A `1a571aee1`, B `a18ac343f`, and C `719fb52eb`. Each run used seed 1 for both the mirrored Hastati 6v6 and mixed Hastati 6 + Archer 4 scenarios; attack orders, speed index 9, symmetric difficulty 1.05, cap 30, and `shim=0` were held constant. The harness seeded both `Math.random` and `BattleScene._combatRng` independently from the same scenario seed.

The original bm3 harness launch flags were replaced in temporary archives with `chromiumSandbox: true, args: []`. A temporary test-only renderer adapter kept the real BattleScene and combat code active while making drawing a no-op. A page init guard threw on every `WebGL*` canvas context request. All six pages reported zero WebGL attempts and no page errors. No renderer adapter or historical source edit was applied to the tracked game tree.

The original bm3 runner and entry were read from `origin/autobot-wip/MEASMAN-r3`. The saved JSON can be summarized by setting `PROOF_DIR` to the directory containing the run outputs and invoking:

```sh
PROOF_DIR="/path/to/battle23-proof"
python3 -B gra/tools/battle23-first-order-summary.py \
  "$PROOF_DIR/A-seed1-paired.json" \
  "$PROOF_DIR/B-seed1.json" \
  "$PROOF_DIR/C-seed1.json"
```

Each input is a JSON array with one record per scenario. The records must include `tag`, `seed`, `mode`, `shim`, `diff`, `speedIdx`, `webglAttempts`, `errors`, `trace`, `blows`, `blowsAtk`, and `hitsAtk`. `B-seed1.json` and `C-seed1.json` each contain both scenario records from one run. A was run in two invocations: `A-s1.json` contains the mirrored scenario record, and `A-seed1.json` contains the mixed scenario record. `A-seed1-paired.json` is their concatenation as JSON arrays, preserving both original records.

## Measured results

| Version | Mirrored 6v6: attacker blows / hits | Mixed: attacker blows / hits |
|---|---:|---:|
| A · `1a571aee1` | 170 / 61 | 120 / 43 |
| B · `a18ac343f` | 32 / 13 | 29 / 13 |
| C · `719fb52eb` | 99 / 31 | 185 / 80 |

These seed 1 results match the corresponding six preserved R3 rows exactly. The historical table labels cap outcomes “limit 30 tur” and stores 32 in its `rundy` column. The runner reports `roundNo=31` and `rounds=32`: the `rounds` value counts snapshots from round 0 through round 31, so it is a record count, not the configured cap or engine round number.

## First observed order divergence

In the mirrored trial, A first enters `_manualOrderStrike` in round 1 for `atk1 → def1`; its first seeded combat value is `18.96772885` and it deals 1 damage. B’s first traced manual order is round 2, `atk0 → def0`, and it produces no attacker blow before the next unit activation. C first reaches the same round 2 order and produces two blows: `18.96772885` for 1 damage, then `31.77876356` for 10 damage.

At B’s first order, the trace records `_fullMoveRuleActive=true`; the historical `_manualOrderStrike` writes `struckRound` before calling `_doAttack`, whose one strike guard returns immediately when that marker equals the round. C records the same full move condition but its corrected order path calls `_doAttack` before that marker is written. This identifies the swallowed order at the first B manual strike. It does not explain why A reached its first order in round 1 while B/C reached it in round 2.

The numeric RNG stream begins identically, but early events consume and assign those values to different units and sides. In B, round 2 begins with defender `def0 → atk0` using the first two values; in C the player order `atk0 → def0` consumes them first. This establishes that equal seeds do not make A/B/C event sequences equivalent, and the first B order in this matched trial is swallowed at the existing `ONE_STRIKE` guard. The underlying earliest movement or activation change that puts the A order in round 1 and B/C in round 2 is not isolated by this run; the logs establish the first observed order/strike divergence, not its full upstream cause.

For the mixed trial, first observed orders differ by composition: A reaches melee `atk1 → def1` in round 1; B and C first show ranged `atk6 → def1` in round 1, each with a blow. This does not isolate a universal “first cios” transition across scenarios.

## Evidence and limits

- Raw paired output: `$PROOF_DIR/A-seed1-paired.json`, `$PROOF_DIR/B-seed1.json`, and `$PROOF_DIR/C-seed1.json`.
- Runner output and launch errors: `$PROOF_DIR/*stdout.log` and `$PROOF_DIR/*stderr.log`.
- Temporary no-WebGL BattleScene adapter: `$PROOF_DIR/no-webgl-battleScene.adapter.diff`.
- Run scope is two matched seed 1 trials per version. It reproduces the seed 1 rows, not all 36 R3 trials.
- No graphics certification, gameplay change, campaign run, or production renderer change is claimed.
