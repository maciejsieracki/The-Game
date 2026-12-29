# Independent Evaluation — C22/MIG15/TASK05/OP/MIG15-R3

## Scope and verdict

**Scoped verdict: BLOCK for runtime qualification of #39A per-order queue intent and chosen-general behavior across production and save/load.** The artifact correctly limits its claim to static source/readback checks. Those checks and the captured source hashes are reproducible; they do not establish production runtime or IndexedDB behavior.

## Independently verified identity and hashes

The candidate is at HEAD `0168941e3d084207402bd8fc4c21457764b3f703`, matching the README and `readback.json`. I independently recomputed byte lengths and SHA-256 for all six candidate sources named in `readback.json`; every length and digest matched. The capture records `gra/node_modules` absent, which I also confirmed. The verifier's runtime status is therefore appropriately `BLOCK` and its top-level verdict `BLOCK`.

Evaluation artifact hashes (SHA-256):

- `README.md` — 4498 bytes, `e4dd72171d50ee1b8500d59d7a03c4d40ede48109e4967695f3c678a0712b039`
- `verify-readback.cjs` — 4653 bytes, `866093965b1c625679404db2b5d22765700f189918a53ee41d4238abc5a73615`
- `readback.json` — 3420 bytes, `29dee4f1725391b7a3db9d9757568279dc4bfa9a001f6d2826305bf294a95448`

## Objections / open evidence

1. **Runtime evidence is missing.** No build, Chromium/live test, production turn, or IndexedDB readback was run. Static inspection cannot close that qualification gap.
2. **Pending-queue readback remains untested.** The live test currently checks queue intent at L6, runs real turns until units spawn, and only then saves/reloads. This does not show that pending queue items survive production save/load. The README calls this out and supplies an appropriate proposed insertion point immediately after L6, before the first turn; it is a plan, not completed evidence.
3. **Chosen-leader persistence is only partly covered statically.** The synthetic contract test checks selected leader and queued target through serialize/deserialize and checks the chosen general for spawn routing. The live harness is designed to check non-nearest leader selection and live spawn routing, then save/load after spawn and confirm the selected leader. It does not couple selected-leader readback to a still-pending queue.
4. **The verifier is a source-pattern checker.** Its `PASS` entries establish that expected identifiers/assertion strings occur in the hashed files; they do not execute those tests or prove the asserted behavior. This limitation is stated accurately in the README and `readback.json`. The separate `live-queue-intent-readback-gap` PASS means the gap was detected by its static predicate, not that queue persistence passed.
5. **Acceptance criteria remain unmet.** Runtime command exit status, pending-before/pending-after equality and non-emptiness, chosen leader after reload while pending, later real-turn spawn destination, and absence of unexpected page errors all remain UNKNOWN until the live evidence is run.

## Containment

No candidate, product, or browser files were edited or executed. This evaluation only records the bounded findings above. Keep the runtime qualification BLOCK until the documented live checks, including the pending-queue save/load readback, are run against the same candidate bytes and their results are captured.
