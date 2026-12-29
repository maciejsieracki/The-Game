# C22/MIG15/TASK04/G30/EVAL/HOST-MAP-CITY-ENTRY/01 — BLOCK

- Result UTC: 2026-12-28 20:00:35 UTC.
- Session/turn/SQLite seq: unavailable in this subagent workspace; no host session or game turn was accessed and no replay was attempted. Assignment identifies input seq7897.
- Evaluated `scratch/G30-TASK04-OP-HOST-MAP-CITY-ENTRY/runner.cjs`: 13,517 bytes, SHA-256 `cee9ccb7d5f58083d0e2e2f07dc1f6444d2f6624728eed3e92ac4df4d00f5615` (matches assignment).

## Assessment

The host route requires an existing pinned map page, not a city-founding flow, and does not create/found a city or purchase anything. It looks for a unique public DOM marker, checks visible name and an explicit player ownership cue, checks that the marker's center point is the top hit target, clicks it, then requires `.civ-v-w3-city-name` to match. It reports `BLOCK_NO_PUBLIC_CITY_MARKER` with a concrete required UI state when zero visible candidates survive the marker selector. The source paths named in README show map-city badges are `THREE.Sprite` objects backed by `CanvasTexture`; static scan found no `data-public-city-marker` in the checked source tree. Thus a map exposing only those canvas/WebGL badges is not actionable through this public-DOM route. This is a credible static reason to block; it is not proof of what the pinned build or live map renders.

The name match is not exact before clicking. If `data-city-name` is absent, any label containing the requested name substring is converted to the expected name (`normalize(label).includes(normalize(expectedName)) ? expectedName : label`). For overlapping names, a public marker for a different city can be classified as the requested city. The post-click city-view name check should then block if it differs, but the wrong marker has already been clicked/opened. That falls short of a pre-click exact-name gate. A visible duplicate exact target is rejected as ambiguous; overlays covering the marker center are rejected. Only the center pixel is tested, so partial cover elsewhere is not detected.

Ownership is read from the same public marker label and rechecked from that stored label after the click; there is no separate ownership label read from the opened city view. This is suitable only if the marker itself visibly and accurately exposes `Gracz`/`Twoje`. The adapter does not infer owner from private state.

Compatibility with seq7872: both target the same pinned build. This route attempts to leave the page in a city view whose `.civ-v-w3-city-name` matches `G30_TARGET_CITY_NAME`. Seq7872 expects a city view and independently verifies its `.civ-v-w3-city-name` against `G30_FIRST_CITY_NAME` before exiting to map/Army panel. There is no direct artifact handoff or equality check between these two environment fields; an operator must supply the same exact city name. No runtime page state was produced here to prove the chain.

One host-side concern: this adapter calls `browser.close()` in `finally` after connecting over CDP. The comment says it leaves host Chrome running, but that behavior is not established by this code or offline test and may affect the attached shared browser. Also, the `--contract-check` path checks pin declarations/formats, not file contents; the actual host path calls `verifyBuild`, and I independently checked the four local pinned files below.

## Offline checks

- `node --check .../runner.cjs` — PASS.
- `node .../runner.cjs --contract-check` — PASS with synthetic marker helpers: one owned marker `READY_TO_OPEN`; overlay, duplicate target, foreign owner, no marker, and wrong URL block. This does not open a browser or prove a real DOM marker exists.
- Runtime — BLOCK / NOT RUN, as required. No Chrome, WSL, Codex or replay of UNKNOWN. No city map click or game state change occurred.

## Pins independently verified

- `index.html`: 21,656,369 bytes, `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`
- `audio-pack-1.js`: 39,803,262 bytes, `98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d`
- `audio-pack-2.js`: 39,999,512 bytes, `9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0`
- `audio-pack-3.js`: 11,556,324 bytes, `68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb`
- Playwright package metadata: 1,454 bytes, SHA-256 `428ba2490bb4eec3a9bf62838207d35318ecfb6677801ae770445bfa52007c27`.

Verdict: BLOCK for runtime and public-marker availability. Static map renderer evidence supports the explicit no-marker block case. Offline ownership/overlay/ambiguity gates are covered, but substring name inference, source/build linkage, and shared-CDP shutdown risk remain limitations.
