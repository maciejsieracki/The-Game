# C22/MIG15/TASK04/G30/OP/PUBLIC-CITY-ENTRY-FEASIBILITY/01

## Result

`BLOCK` for a city-list-to-city-panel route and for any name-only identity claim. This is a static audit only. No Chrome, WSL, Codex subprocess, game page, or prior unknown run was accessed.

## Build and source linkage

The audit pins `scratch/host-task14-cfbe3ae0-02` to the four output hashes recorded by its `build.log`. That log records `TYPECHECK_OK cfbe3ae0d762634ad423cfb641ab46e4d3675f81` before the Vite build. The audit reads source from those exact Git commit objects, not from the later dirty `scratch/candidate-mig15` working files. The exact source commit blobs and SHA-256 values are reported by `audit.cjs`.

The output package is the build pinned by the existing TASK04 host-map adapter and the `scratch/G30-host-ui-08.json` diagnostic. It is not a live runtime qualification. `scratch/host-task14-cfbe3ae0-02/wiki.log` also says `FAIL built HTML lacks pinned Wiki version marker`; preserve that build qualification issue.

## Static findings

- The exact committed production renderer `gra/src/render/cities.ts` creates the badge with `makeCityMapBadgeSprite`, stores `sprite.userData['cityId']`, and adds it to the Three scene. `gra/src/render/cityMapStatChip.ts` paints the badge onto a DOM-created canvas and wraps it in `THREE.CanvasTexture`. There is no `data-city-name` creation in those renderer sources or in the pinned `index.html`.
- The public city selector in `gra/src/ui/empireDetailPanel.ts` renders `data-miasto-scope` buttons whose values are stable `cityId`s and whose labels are city names. Their click handler only changes `miastoScopeCityId` and rerenders the detail view; it does not open the city panel. This selector is therefore a public list/filter route, not a city-entry route.
- The public map click path in `gra/src/main.ts` calls `openCityPanelForPlayer(clickedCity)`. The rendered badge is visually labeled, while hit testing uses the sprite's internal `cityId`. This supplies a map-to-city-panel route by clicking a visible city location, not a list-to-panel route.
- Name-only navigation is unsafe. The exact commit's 15 city-name pools contain 97 names shared between two or more civilization pools (1,528 total name entries). `empireDetailTypes.ts` also documents same-owner duplicate names after conquest. Use a stable city ID or a uniquely chosen map location; a label alone cannot distinguish every target.

## Host test to run on the approved host

Use only a disposable, authorized game fixture on the exact pinned build. Do not replay an unknown session.

1. Open the public Empire Details → Miasto view. From rendered public DOM only, capture each visible city button's displayed name and `data-miasto-scope` ID. If the fixture contains two rows with the same name, record both IDs.
2. Click each same-name row in turn. Verify the selected scope follows that ID and the detail panel remains open. Expected current behavior: the list filters the detail view; it does not open either city panel. If it unexpectedly opens a city, record the exact visible evidence and selected ID.
3. Use the visible map to click a specific city's badge/location. Verify the public city panel heading is visible and matches the expected name. With duplicate names, separately require a public identity signal that distinguishes the selected city; matching the name alone is insufficient.
4. Report `BLOCK_NO_LIST_TO_CITY_ROUTE` if the list click only filters statistics, and `BLOCK_IDENTITY_NOT_VISIBLE` if the city panel exposes only a duplicate name. Do not claim a pass from source inspection or a synthetic duplicate fixture.

## Offline audit

```powershell
node --check scratch\G30-TASK04-OP-PUBLIC-CITY-ENTRY-FEASIBILITY\audit.cjs
node scratch\G30-TASK04-OP-PUBLIC-CITY-ENTRY-FEASIBILITY\audit.cjs
```

Expected result: `OFFLINE_STATIC_LINK_OK`, the exact source commit and build pins, 97 duplicate pool names, and the static public-route findings. This command reads build artifacts and Git objects only; it does not launch or connect to a game.
