# Host instructions — G41 TASK05 queue head intent fix

Run only against the pinned `cfbe3ae0` build and an authorized public evidence capture. `queue-head-intent.cjs --verify <structured-snapshots.json>` expects the same `expected`, `beforeSnapshot`, `afterProduction`, `afterReload`, and `expectedSave` record fields as the G40 verifier.

The head row is now checked before `bindBefore()` returns: its `followGeneral` must be exactly `true`, and its `rallyGeneralId` must equal the expected selected leader ID. Missing, false, or mismatched values fail closed. Completion still requires matching queue tail intent after production and after save readback, alongside the prior city, template, produced-unit, leader, and save-slot checks.

Use the same identity from the observed public UI for both queue snapshots. Do not infer queue intent, city/template IDs, or the spawned unit's leader from a rendered label or selected leader state. Offline passes validate verifier behavior over supplied fields only; public capture provenance and real game behavior remain for host review. No browser/runtime qualification was performed by this task.
