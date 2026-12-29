# Host map-to-city entry adapter

This separate adapter starts from an already-open map with an already-founded city. It will not click a settlement/founding prompt, submit a purchase, or use product APIs. It requires a unique public DOM marker whose accessible label exposes the exact city name plus an explicit player ownership cue (`Gracz`/`Twoje`). It checks marker visibility and the topmost hit target before clicking, then requires `.civ-v-w3-city-name` to match.

## Static source finding

The checked source path `scratch/candidate-mig15/gra/src/render/cities.ts` creates a city badge with `makeCityMapBadgeSprite` and adds a `THREE.Sprite`. `scratch/candidate-mig15/gra/src/render/cityMapStatChip.ts` paints that badge onto an `HTMLCanvasElement` and wraps it in `THREE.CanvasTexture`. The static scan found no unique public DOM marker that carries city name and ownership. If the host tab has only the canvas/WebGL badge, the adapter writes `BLOCK_NO_PUBLIC_CITY_MARKER` and names the required UI state. It does not guess coordinates or use private state.

## Offline checks

```powershell
node --check scratch\G30-TASK04-OP-HOST-MAP-CITY-ENTRY\runner.cjs
node scratch\G30-TASK04-OP-HOST-MAP-CITY-ENTRY\runner.cjs --contract-check
```

Synthetic negatives cover an obscuring overlay, duplicate/ambiguous city names, foreign-city marker, missing marker, and wrong city-view name. These are logic checks only.

## Host command

On the approved host only, first hold the shared host lock. Supply the actual target city name from an authorized public capture; do not guess it. Set the pinned build path, lock declaration, and existing CDP endpoint, then run:

```powershell
$env:G30_HOST_FLOCK_HELD = '1'
$env:G30_CDP_ENDPOINT = '<existing approved host Chrome CDP endpoint>'
$env:G30_FROZEN_BUILD = (Resolve-Path 'scratch/host-task14-cfbe3ae0-02').Path
$env:G30_TARGET_CITY_NAME = '<exact visible city name>'
node scratch\G30-TASK04-OP-HOST-MAP-CITY-ENTRY\runner.cjs --host-map-entry
```

The adapter checks all four frozen build file hashes/byte counts and Playwright 1.56.1 package SHA before attach. If the public marker is absent, it reports `BLOCK_NO_PUBLIC_CITY_MARKER` with required UI state. No 7755 replay is performed by this artifact.
