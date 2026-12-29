# C22/MIG15/TASK02/G43/DEFENSE/VISIBLE-TURN/01

## Repair

The frozen modern bottom bar renders the turn text as `<div class="et-turn-lbl">Tura N …</div>` directly inside `.civ-bottom-bar`. Its adjacent end-turn control is a separate `button[data-end]`. The legacy HUD has a different `span.turn` beside buttons, so the prior `.turn` read can miss the modern visible text. The repaired wrapper reads only `.civ-bottom-bar > .et-turn-lbl:visible`, matching the host DOM report, requires exactly one visible node, requires a `DIV` outside a button and without button role, and parses the numeric turn from the displayed label. It does not derive evidence from the clickable end-turn button and does not hardcode a turn number.

The existing page wrapper contract is retained. The corrected label is required alongside exactly one full-size uncovered canvas; `mapUncovered` remains a required gate. Missing or ambiguous turn labels leave readiness unproven and preserve upstream `WORLD_READINESS_TIMEOUT`. A visible map-generation loader still waits only up to the configured bound and returns BLOCK on timeout with the last loader phase.

## Offline checks

```powershell
node --check existing-page.cjs
node --check existing-page.test.cjs
node existing-page.test.cjs
node verify-and-copy-source.cjs
```

Wrapper tests cover a visible noninteractive turn label with a dynamic turn number, hidden and ambiguous visible labels, a button-shaped label rejection, `mapUncovered` failure, and a loading-overlay timeout. They also retain the existing full wizard-to-diplomacy, hit-test, no map click, and no offer-send cases. No browser, Chrome, host, user save, or product action is used.

## Frozen source

`frozen-copy/` contains raw Git blobs from tree `cfbe3ae0d762634ad423cfb641ab46e4d3675f81`, including `main.ts`, legacy `hud.ts`, modern `bottomBarHud.ts`, and `mapLoadingOverlay.ts`. `source-verification.json` and `input-pins.json` contain exact Git blob IDs, sizes, and SHA-256 values. Host DOM report `scratch/host-9702-dom/result.json` (211 bytes, SHA-256 `f3d5496d3b1081434f28aaf879c7fe1801fc4adfbc12f66cb17db19056b94c7e`) independently shows the turn label as a visible `DIV.et-turn-lbl` whose parent class is `civ-bottom-bar` and separately lists its bounding box and text.

The unresolved earlier `mainTsSha256` claim `b7c6aef55c8afa97aa6499326e5851c4ba074ecd517baa8bf3353150222ada78` remains recorded as a mismatch against the raw frozen main blob SHA-256 `7537571640b3d34a6bfb60663b6d67b38d6721dce36257b9762d1b8efc913fa7`. This package does not import or claim that mismatched hash.
