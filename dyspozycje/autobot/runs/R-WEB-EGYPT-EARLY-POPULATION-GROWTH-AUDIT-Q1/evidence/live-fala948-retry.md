# Live retry on ROBOCZA FALA 948 — Egypt population audit

STATUS: INFRA (bounded map-generation cap; no playable city cohort)
DOMAIN: INFRA
TEMAT: `R-WEB-EGYPT-EARLY-POPULATION-GROWTH-AUDIT-Q1`
GOAL: Compare an early human city with Egypt AI in a deterministic fresh game using the owner's high-human/low-AI culture/religion settings.

## Exact artifact and setup

- Served the existing ROBOCZA bundle from `gra-robocza/Gra-ROBOCZA.html`, FALA 948.
- Bundle MD5 `852047669174ecf61f48cd9a8d7b60db`; SHA-256 `2902f1734c142dc4c952a1111368fd54bdb8e98d0e166b0f23a7d9f6486aeb1c` (matched `ROBOCZA-MANIFEST.json`).
- Seed 4242, Maly, Stone, normal game difficulty, player culture/religion `trudny`, AI `latwy`. The new-game log selected Egypt and Greece in its deterministic AI roster.
- One Playwright browser launch; the script polled the map overlay every 5 seconds and stopped once the map cap elapsed. The only setup mutation was founding the player city through the normal game hook, but that hook was never reached because the map was not playable. No treasury, granary, population, or gate state was modified.

## Observation

The overlay progressed through 3/10, 6/10, and 7/10, then remained at `Budowanie sceny — rzeki…`. At the 90-second map cap the live state still reported 0 cities; no initial human/Egypt pair existed and no turn was advanced. A late `[ClusterStart]` console line arrived during shutdown after the cap, but no playable state was read. The exact polling samples are in `fala948-bounded-cohort.json`. The browser and local static server were closed after the one attempt.

## Interpretation and limits

This is a repeated environment/harness block before gameplay, not evidence for or against an Egypt growth imbalance. It does not explain the original report, for which the save/seed/turn remain unavailable. No second browser attempt is authorized in this run; retry only after a different environment or setup demonstrably completes world generation. The source-level matched formula fixture is separate and remains valid because the FALA 948 source diff does not touch the population growth formula or its bonus JSON.

TESTS: map setup attempted once; 0 cities / 0 turns. Exact bundle hash verified. Existing static fixture: 45 civ-era checks + 9 human/Egypt matched comparisons PASS on the pinned growth source.
BLOKADY: map generation did not produce a playable cohort within the bounded cap; original save/seed/turn unavailable.
NASTĘPNY KROK: preserve the block and continue other queue items. Revisit only when a playable-map environment or original save/seed is available.
DEPLOY/PUSH: NIE WYKONANO
