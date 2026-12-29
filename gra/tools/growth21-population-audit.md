# Growth #21 population audit

## Scope and result

This measures the F1022 tree at commit `3e42fb7f299feffacd2b24ea306fbc413f26a398`. Six independent worlds were run: seeds 11 and 22 at observed game difficulties Easy, Normal, and Hard. Each completed 40 real end-turn transitions, with a starting snapshot at the game's reported T1 and one snapshot after every transition through T41. The runtime seed, map seed, difficulty, and population-growth pace were read from the running game.

The disposable build used the `?civTest=1` start hook. In F1022 `gra/src/main.ts:36932`, that hook originally passed `wzrostLudnosciPace: 'wysoki'`; this audit changed that test-only argument to `normalny`, and `doStartGame` applies it at `gra/src/main.ts:53028–53029`. The runtime confirmed `normalny` in all six runs. This is a controlled test-hook start setting, so treat these as full turn measurements from the modified test start, not as an unmodified UI-start capture.

| Difficulty | Seed | Player (Romans) population | Major AI (Greeks) population | Greek city-state population | Roman city-state population | Eliminations |
|---|---:|---:|---:|---:|---:|---:|
| Easy | 11 | 1 → 7 | 1 → 12 | 1 → 6 | 1 → 5 | 0 |
| Easy | 22 | 1 → 7 | 1 → 6 | 1 → 6 | 1 → 12 | 0 |
| Normal | 11 | 1 → 7 | 1 → 19 | 1 → 0 | 1 → 6 | 1 city-state |
| Normal | 22 | 1 → 7 | 1 → 19 | 1 → 0 | 1 → 11 | 1 city-state |
| Hard | 11 | 1 → 5 | 2 → 67 | 1 → 0 | 1 → 7 | 1 city-state |
| Hard | 22 | 1 → 5 | 2 → 105 | 1 → 0 | 1 → 11 | 1 city-state |

Each cell also records every city’s ID, owner, population, coordinates, and siege flag, plus per-owner food reserve, food yield/rate where the HUD exposes it, army food demand, and the other economy readbacks. AI HUD-only food-rate fields are null by design; their actual reserve and per-city populations are present. Full snapshots are in the proof bundle.

The observed roster was stable in the T1 starting snapshot: player owner 0 Romans, major AI owner 1 Greeks, Greek city-state owner 2, and Roman city-state owner 3. This includes a same-type AI/city-state pair (Greek), and a city-state matching the player’s type (Roman). The runner requested zero city-states, but the live world still contained two city-state owners; the observed roster, not the requested count, is reported. The AI and city-state roster remained comparable across all six runs.

Each seed produced a different terrain-only fingerprint. The fingerprint hashes sorted hex coordinates, actual base-terrain enums, overlays, and river edges; it does not include the seed. A seed’s fingerprint stayed the same across the three difficulty levels. All six cells observed the requested seed and difficulty, completed all 40 transitions, used normal population-growth pace, and reported zero WebGL requests. Normal and Hard runs each had one city-state elimination. No player gold was injected and no replacement player city was founded.

## Reproduction

The build used the F1022 source commit above and test-only files stored outside the repository in `proof/grow21/harness/`. Keep all patches and runs in a disposable archive; no test adapter is shipped in this worktree.

1. Set portable paths, extract the commit, and expose its installed Playwright dependency through `NODE_PATH`:

   ```sh
   WORKTREE=/path/to/f1023-grow21
   PROOF_DIR=/path/to/proof/grow21
   ARCHIVE="${TMPDIR:-/tmp}/grow21-archive"
   HEAVY_LOCK="${TMPDIR:-/tmp}/c22-heavy.lock"
   mkdir -p "$ARCHIVE"
   git -C "$WORKTREE" archive 3e42fb7f299feffacd2b24ea306fbc413f26a398 | tar -x -C "$ARCHIVE"
   ln -s "$WORKTREE/gra/node_modules" "$ARCHIVE/gra/node_modules"
   export NODE_PATH="$ARCHIVE/gra/node_modules"
   ```

2. Apply the no-WebGL adapter and the isolated runtime instrumentation patch only inside the archive:

   ```sh
   (cd "$ARCHIVE" && patch -p1 < "$PROOF_DIR/harness/no-webgl-adapter-4052b2.diff" && patch -p1 < "$PROOF_DIR/harness/runtime-readback.patch")
   ```

   The runtime patch adds read-only seed/difficulty/pace/map/city snapshots and the real pending-trade rejection path. It also changes the `?civTest=1` start hook’s growth pace argument from `wysoki` to `normalny` as described above.

3. Build the archive. Start the server in a separate terminal and leave it running on port 18750 while the six cells run:

   ```sh
   (cd "$ARCHIVE/gra" && flock "$HEAVY_LOCK" bash -lc './node_modules/.bin/tsc --noEmit --pretty false && ./node_modules/.bin/vite build --outDir ../dist --emptyOutDir')
   python3 -m http.server 18750 --directory "$ARCHIVE/dist" --bind 127.0.0.1
   ```

4. From `gra/`, run the external runner once for each pair `11/easy`, `22/easy`, `11/normal`, `22/normal`, `11/hard`, `22/hard`, using the same output directory. It writes unique `cell-DIFFICULTY-SEED.json` and `proof-DIFFICULTY-SEED.json` files:

   ```sh
   flock "$HEAVY_LOCK" node "$PROOF_DIR/harness/runner.cjs" \
     --dist "$ARCHIVE/dist" --out "$PROOF_DIR/campaign/validated" \
     --seeds 11 --turns 40 --civ-types 2 --city-states 0 \
     --map Malenki --modes easy --cell-sec 500
   ```

   Change only `--seeds` and `--modes` for each matrix row. The lock is acquired separately for every invocation. The runner launches `/usr/bin/chromium` with `chromiumSandbox: true` and `args: []`; its init script rejects WebGL and fails the run if the request counter is nonzero.

5. Validate with `python3 "$PROOF_DIR/validate_campaign.py" "$PROOF_DIR/campaign/validated"`. The validator checks the six-cell matrix, runtime metadata, a T1 baseline plus 40 transitions, player/AI/city-state presence, same-type Greek AI/city-state pairing, distinct terrain-only maps across seeds, zero WebGL requests, and no retained browser profiles.
In Hard/11 a neutral owner `-1` city with population 1 appears at T41; it is retained in the raw city snapshot and excluded from the player/AI/city-state totals above. The runner dismisses blocking incoming AI trade offers by calling the game’s real rejection handler so that the idle player can continue the turn. It does not grant resources or refound cities. AI economy balance is enabled in the runner for every cell; this is held constant and is part of the measured setup. `setFast(true)` skips rendering only. These are full game end-turns, but the fixed map size and AI offer policy limit how broadly the population totals should be generalized.

## Proof files

The complete per-turn campaign JSON and independent generator readback JSON are in `proof/grow21/campaign/validated/`. `validation.log` is the output of the validator. `run-command.txt`, `findings.md`, `artifact-hashes.txt`, the runner, the no-WebGL adapter, and the test-only instrumentation patch preserve the exact procedure and its inputs. An earlier easy/22 attempt that stopped at a blocking trade offer is preserved separately under `campaign/preliminary/`; it is not part of the six validated results. No browser profile is retained.
