# HUD crop defense — offline only

Task key: `C22/MIG15/TASK04/G43/DEFENSE/HUD-CROPS/01`

The exact archived result `host-9623-a-result.json` records `BLOCK_NO_TWO_SAFE_MAP_CROPS`. The cause is the `.civ-hud` root exclusion spanning the whole 1280×720 canvas. Its actual source CSS in `The-Game/Gra-FINALNA.html` (lines 5254–5257) sets `position:fixed; inset:0; pointer-events:none` and supplies no background, border, shadow, filter, mask, or outline. The root is a transparent input-inert layout container. Root exclusion alone masks every crop.

The new copied module skips that root exclusion only when computed styles at the same element prove: no pointer events; full opacity; transparent background and no background image; no borders, shadow, filter, mask, clipping, or outline; no painted `::before` or `::after`; and no direct text. Every other HUD descendant remains eligible for exclusions. Painted text or graphics, interactive descendants, and every detected overlay remain excluded. Crop hit testing still must identify the canvas at its sample points. Uncertainty leaves the root excluded and returns BLOCK.

The original source module is preserved as `compositor-map-probe.base.cjs`; the revised module is `compositor-map-probe.cjs`. Tests are local synthetic geometry tests only. They reproduce the original failure, prove a green two-disjoint-crop case when the transparent/inert root is removed, reject painted/interactive/pseudo/text roots, preserve descendant and overlay exclusions, and verify early BLOCK fields (`pointCommitAllowed:false`, `workflow:STOP`, `p8:HOLD`) with zero screenshot calls.

No host, browser, Chrome, UI input, map-readiness claim, point authorization, click, or product change was made. Passing offline tests does not establish that the current host computed styles satisfy the exception; the host module must observe and prove those styles during a separately authorized host observation.

Run only the offline test:

```powershell
node scratch/G43-TASK04-DEFENSE-HUD-CROPS-01/compositor-map-probe.test.cjs
```
