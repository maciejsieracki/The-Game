# C22/MIG15/TASK04/G43/EVAL/HUD-CROPS-CHECK/01

## Verdict: PASS for offline defense checks only

The exact archived host result is `BLOCK_NO_TWO_SAFE_MAP_CROPS`: it records a visible 1280×720 canvas, nine map candidates, and the full-screen `.civ-hud` root among the exclusions. The defense test reproduces zero safe crops from those exclusions. The pinned CSS has a full-screen fixed `.civ-hud` root with `pointer-events:none`; the revised probe skips that root exclusion only after the computed-style proof passes.

With a synthetic style proof, the wrapper chooses two disjoint canvas-hit-tested crops: `(154,115,204,115)` and `(154,288,204,115)`. The painted gold HUD descendant and open build overlay remain excluded, and neither crop intersects any remaining exclusion. Painted background, pointer capture, pseudo-element paint, and direct text all refuse the root exception.

The wrapper was run offline against fake page methods. On the refusal path it returns `BLOCK_NO_TWO_SAFE_MAP_CROPS`, `pointCommitAllowed:false`, `pointAuthorized:false`, `clickCount:0`, `approvalPath:false`, `workflow:STOP`, and `p8:HOLD`, with zero screenshot calls. On the synthetic green path it still returns false for every authorization/commit/map-state field; it made two screenshot calls and zero input calls.

## Checks and boundaries

- Recomputed all six defense manifest artifacts from bytes; all pins match.
- Recomputed and matched the frozen CSS and shared PNG analyzer pins.
- `node --check` passed for the defense module, defense regression, and independent evaluator.
- The defense regression and independent fake-page wrapper checks passed.
- No host, browser, Chrome, product, point authorization, map authorization, or input dispatch was used. Synthetic style evidence does not establish that a live host satisfies the transparent-root exception. No map state is qualified. Workflow remains STOP and P8 remains HOLD.

Exact byte sizes and SHA-256 values for this EVAL are in `SHA256SUMS.txt`; consumed OP inputs are pinned in `offline-eval.json` and `manifest.json`.
