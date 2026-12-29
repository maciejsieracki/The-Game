# F1026: civilization and owner count reconciliation

## Scope

This note reconciles the already preserved seed 99 and seed 88 campaign observations with source semantics at base commit `930b5478dc595ad7ca488f4a5b5d06913d061b51` (tree `46c4c4d70e2ed83e1aa05b56f4c52761118e7b00`). It does not replay either seed, generate a map, or claim completion of the historical B8 matrix. It measures actual owner counts only; land fraction and map-generation timing are out of scope.

## Observed owner counts

The seed 99 observation's first available turn 1 `growthSnapshots[0].owners` contains 45 records with distinct owner IDs 0–44: 1 player, 14 AI, and 30 city-state owners. The separate `civs` owner-classification list records 14 `cityState:false` and 30 `cityState:true`; it excludes the player, which is why it contains 44 rather than 45 records. This artifact was partial (`done:false`, 79 turns recorded), so it is evidence for its initial observed roster only, not for a completed campaign.

The seed 88 observation's first available `fleetTelemetry.turns[0].cities` contains 59 cities owned by 45 distinct IDs, 0–44. Its save/load probe reports 44 loaded non-player owners. The campaign record says 50 turns completed. This snapshot does not contain a per-owner `cityState` classification table; the breakdown below is checked against source semantics and the independently explicit seed 99 classification.

For both seeds, 15 `civTypes` corresponds to 15 major civilization types total: the player's type plus 14 AI types. It is not a request for 15 AI owners and it is not the count of all owner IDs. The 2 `cityStates` setting is applied per major-civ cluster: each of the 15 major types has its capital/major owner plus 2 city-state owners. Expected initial owner total is therefore `15 * (1 + 2) = 45`, composed of 1 player + 14 AI + 30 city-states. The observed seed 99 classification and seed 88 owner-ID cardinality agree with this model.

## Source basis

At the pinned base:

- `gra/src/ui/aiCivPicker.ts` defines the AI selection cap as `floor(civTypesCount) - 1`, explicitly reserving one slot for the player's nation.
- `gra/src/ui/newGameFlow.ts` reads the civilization and city-state settings and passes them into start parameters.
- `gra/src/main.ts` passes `cityStatesCount` to `rywaleNaKlaster` and `civTypesCount` to `aktywneTypy` when building the start plan.
- `gra/src/map/clusters.ts` documents `rywaleNaKlaster` as the number of cities in each cluster in addition to the capital, and computes placement for the requested active type count.
- `gra/src/map/villages.ts` independently states the expected start-city formula as `civTypesCount * (1 + cityStatesCount)`.

Thus the parameter name `cityStatesCount` is easy to misread as a global total; in this start-plan path it means city-state rivals per major type/cluster. Owner IDs are individual player/AI/city-state identities; major civilization types are the distinct selected major roster, with the player occupying one type slot.

## Reproducible read-only check

Given the preserved JSON observations, this Python snippet recomputes the cardinalities without executing the game:

```python
import json
from collections import Counter

seed99 = json.load(open("proof/ship25/r8-stop/cell-hard-99.json"))
first99 = seed99["growthSnapshots"][0]
assert first99["turn"] == 1
assert len({x["owner"] for x in first99["owners"]}) == 45
print(Counter(x["kind"] for x in first99["owners"]))
# Counter({'city-state': 30, 'AI': 14, 'player': 1})

seed88 = json.load(open("proof/settle25/seed88/cell-hard-88.json"))
first88 = seed88["fleetTelemetry"]["turns"][0]
assert first88["turn"] == 1
assert len({x["ownerId"] for x in first88["cities"]}) == 45
assert seed88["saveLoadProbe"]["loadedOwners"] == 44
print(len(first88["cities"]), len({x["ownerId"] for x in first88["cities"]}))
# 59 45

assert 15 * (1 + 2) == 45
```

The read-only inputs are the preserved files `proof/ship25/r8-stop/cell-hard-99.json`, `proof/ship25/r8-stop/proof-hard-99.json`, `proof/settle25/seed88/cell-hard-88.json`, and `proof/settle25/seed88/proof-hard-88.json`. Their SHA-256 values, in that order, are `0689a0cbaabe94cbd1252c9cee4297b16a47c627f4c9221f0e998affa5c32319`, `6a8af0bb0f1a537f0837262640b38122afde76793b22060741ffd26003807d3f`, `873f1cefacf90cbb65b68a570a1a79a9fd1bc60469daf7da91ed801a87f217bd`, and `56be9e9eb5d219115602b3232812919b7c67bb0b8100777c73d59ef3b5b2091a`.

## Limits and disposition

These two preserved runs independently corroborate the current 15-type / 2 city-state-per-type interpretation. They are separate from B8 and do not resolve whether B8's historical matrix completed. They also do not establish that the preserved campaign builds are byte-identical to the pinned source commit; the source commit is used here for static interpretation only. No raw saves, private run identifiers, local machine paths, or campaign identities are reproduced in this note.
