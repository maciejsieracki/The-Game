# Independent evaluator — AutoBot #241 full save/load evidence

**Verdict: PASS-WITH-NOTES for docs-only integration; deploy: N/A.** The specific commit `2afd9fec98def912fbd6286ce480a95e9bef10ba` adds an operator report and evidence artifacts only (11 added files; no game source, runtime bundle, or deployment files in this commit diff). Integrate only this evidence commit/files. The wider topic branch is not equivalent to that isolated docs-only delta: it diverges from supplied `main` and its cumulative diff contains numerous source/bundle changes, so do not merge the whole branch as docs-only.

## Independent checks

- Verified `result.json` SHA-256: `e5d6508c4e9dddc1e213aeeb45b6685840ac40f98efc7bededf9381e6213b998`; it matches the JSON in the target Git commit and the supplied `/dev/shm` run copy.
- Verified the pinned FALA949 HTML file SHA-256 locally: `52220645faf63cf9edb24ff585494d9e12d4a35715203b3d1dfbb234ea3d57d1`, matching the run result's recorded pin.
- The trace records successful menu saves and menu loads at turns 16, 20, 25, and 30. Each save is followed by an actual engine turn before loading. At each load, all five recorded fields match: turn, total cities, total units, player cities, and `awaitingFirstCity` (4 × 5 = 20/20). It records 0 page errors and 0 unexpected 404s.
- Inspected the saved screenshot: it shows the production pause menu, the save action, and the “Gra zapisana: «Q241 tura 16»” toast. The loaded screenshot shows the game at turn 16. The evidence set contains save/load screenshots for all four checkpoints.
- Inspected the runner and trace without executing them; no Chromium was launched and no repository/WIP files were changed. The runner invokes the real end-turn engine through a debug hook; production menu save/load is exercised through visible UI controls. State collection also uses debug hooks.

## Scope and caveats

- This is one Romans / small Continents map / seed 4242 scenario, not the full SAVEMAT matrix and not a starvation scenario.
- Turn advancement is engine-real but hook-triggered rather than a manual click on the end-turn UI. The evidence supports the production-menu save/load path plus real turn progression, with that automation boundary stated.
- Two logged end-turn blocks were caused by a pending Greek trade offer. The trace records resolving it through the visible Diplomacy Audience reject action; these are not page errors or unexpected 404s.
- The archived runner's defaults point at FALA947 and a different bundle hash. The recorded FALA949 result and local pinned bundle hash agree, but reproducing the exact run requires its FALA949 environment overrides, which are not included in the JSON.
- No game behavior changed in the isolated evidence commit. N/A deploy is appropriate for integrating that documentation/evidence only.
