# Host instructions — CITY-COUNT-UI/01

This package is an offline-ready step for the existing disposable-copy host harness. It does not launch a browser or own/close the host page. Call `runCityListStep(page)` on the same Playwright `page` whose public UI is already loaded. The step opens only the public `button[data-act="cities"]`, reads the rendered city-list panel, closes it with its visible close button (Escape fallback), then reports whether the turn stayed unchanged. It never clicks a city row, map, or turn control.

Example inside the authorized host harness:

```js
const { runCityListStep } = require('./G41-TASK04-OP-CITY-COUNT-UI-01/city-count-ui.cjs');
const cityList = await runCityListStep(page);
```

Interpretation:

- `READ_RETURNED` with `{ state: "empty", count: 0 }` requires the visibly rendered `.civ-city-list-hud.open` panel to contain the exact public empty message and zero city rows.
- `READ_RETURNED` with `{ state: "count", count: N }` requires at least one rendered `.sl-item` row. If the panel’s numeric summary is present, it must agree with the row count.
- `BLOCK` means the list, explicit empty state/count, unique visible turn label, or return to map could not be verified. In particular, a hidden/unrendered panel or a visible panel with no empty message and no rows is never interpreted as zero.
- `mapClicked` is always false. A later founding action still requires human visual review of a current map screenshot and a uniquely legal point; this package provides neither.

Pinned context reviewed offline:

- Host evidence `scratch/host-8595-a/result.json`: 17,115 bytes, SHA-256 `6D3C2A1B243FD463D81E614BC23FC3B83404D49A16ECFD4CFF8FE2C4DBFFBB86` (the supplied exact host result).
- Frozen build index referenced by that result: `scratch/host-task14-cfbe3ae0-02/index.html`, 21,656,369 bytes, SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`.
- Frozen UI source inspected: `The-Game/gra/src/ui/cityListHud.ts`, 12,541 bytes, SHA-256 `E1A59BE46E3BCFC2D5F0B06E9E2E4D5D9E8FD82C08677D6AE9659ECD5B141233`; `mapToolbarHud.ts`, 9,371 bytes, SHA-256 `88892939A22F3A6CB48A16CADB39AD51E4F68DA551D26505468B8DA64F60E922`.

The host result’s visible clues identify the `Miasto — lista i produkcja` toolbar button at the public UI layer. The frozen source wires that button through `data-act="cities"`; the city-list source renders `.civ-city-list-hud.open`, `.sl-item` rows, and `.sl-empty-msg` for the empty state. Live host integration has not been run as part of this offline task.
