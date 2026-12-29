# Host handoff — G40 TASK05 queue identity

This OP ran offline only. Do not treat its synthetic tests as evidence that production completed in the game.

`queue-intent-identity.cjs --verify <file>` accepts a JSON record with `expected`, `beforeSnapshot`, `afterProduction`, `afterReload`, and `expectedSave`. It checks city ID and name, template ID and name, a unique head queue item, its queue ID, persisted `followGeneral` and `rallyGeneralId`, the remaining queue IDs and intents after production and reload, the actual produced unit's city/template/leader IDs, the selected leader, and save slot/label. Missing or ambiguous fields fail closed.

The frozen UI exposes queue index and rendered text for building rows. The G39 independent check (seq 8441) found no association between a row and its city, and no stable template ID check. The frozen production data stores recruitment intent fields, but the public queue DOM used by the prior observer does not expose them; the observed UI also has no proved actual spawned-unit leader ID. Therefore do not manufacture a JSON file from labels or infer those fields from selected leader state. Current product evidence is **BLOCK** until the authorized host can expose each required identity through already-public UI evidence or the owner authorizes a product change. Chrome and live observation were not used by this OP.

If the host can independently capture the required public fields, pass that exact capture to `--verify`. Keep the capture alongside the output and record its source, capture time, build pin, size, and SHA-256. A successful verifier result validates the supplied record only; capture provenance and real production still require separate review.
