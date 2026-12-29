# C22/MIG15/TASK04/G43/OP/MANPOWER-FIXTURE-DIAGNOSTIC/01

Verdict: BLOCK — no official, isolated scenario-preparation path is available in the pinned build to make the prior 12/42-city recruitment fixtures validly distinguish the Manpower gate from recruitment cost. Workflow STOP; P8 HOLD. No product action, browser, host adapter, purchase, or runtime test was performed.

## Provenance and pin checks

- Frozen source tree: `cfbe3ae0d762634ad423cfb641ab46e4d3675f81`; checked-out `The-Game` source commit is `0168941e3d084207402bd8fc4c21457764b3f703`, matching the host observations' `expectedFrozenBuild.sourceCommit`.
- Existing pinned build: `scratch/host-task14-cfbe3ae0-02/index.html`, 21,656,369 bytes, SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`; both 12/42 host records name this exact build pin.
- TASK04 host observation 12: `scratch/host-14101-a/result-12.json`, 761 bytes, SHA-256 `c646d90f7d75c40e56f7a947cf68eabac6a99a55eeb58538178108d1b48a03d0`.
- TASK04 host observation 42: `scratch/host-14101-a/result-42.json`, 761 bytes, SHA-256 `3d4868abe712ec411f3696a9788f24ed5e5522a79cc3c98dc3c9089fb6d49b67`.
- Separate baseline observation: `scratch/host-14205-card/result.json`, 594 bytes, SHA-256 `d15dc7b3115a0a219de6da343f572dde6e2277487a421c6001e498383505b1fe`.
- Static source inspected at the pinned source commit: `The-Game/gra/src/game/manpower.ts` (31,274 bytes; SHA-256 `86fc6ddbcb2bf6ff79ab36c966d89fd2f5159de4f590dc250712df5e521cf10e`), `The-Game/gra/src/ui/unitRecruitCard.ts` (20,420 bytes; SHA-256 `9668ae8aaa996bc7b7242d06c90b9b79891e10b5d4e0f7ce5c92465a0135a64b`), and `The-Game/gra/data/epoka-ludnosc-manpower.json` (1,726 bytes; SHA-256 `a8df43a5c3ae40b329328572bc475a05c113a96fdfb6a7ef62ea730035293e2d`).

## Findings

Both prior cloned-city host observations terminate before any purchase or game-state action with `BLOCK_CIVTEST_HOOK_INCOMPLETE`. Each explicitly records `browserLaunched:false`, `hostLaunched:false`, and `hook.hasHook/hasRows/hasClone/hasSetResources/hasQueues` all false. This establishes that those attempts lacked their advertised fixture bootstrap. It does not establish that either fixture was over Manpower cap, short on gold, or even reached a recruitment card. The 12- and 42-city cases must remain individually undiagnosed.

The separate `host-14205-card` observation is different evidence: its visible card explicitly states recruitment is paused because units exceed the Manpower limit; treasury is 5000 and purchases are 0. This supports a Manpower-gate observation for that one baseline only. It cannot be transferred to either cloned fixture.

Static code separates the two predicates: the Manpower path derives a cap from population/era and compares current empire Manpower with the unit's Manpower cost (`canAffordUnitManpowerEmpire`); the card's gold affordability uses `skarb >= item.koszt`, with a separate gold-shortage tooltip. Source analysis confirms the rules are independently representable, but it does not supply a legal fixture initializer or prove runtime behavior of this build.

## Missing authoritative input and read-only test entry conditions

Missing input: an official initializer/readback contract for the pinned build that can produce an isolated disposable city/empire fixture and expose its rows, populations, era, per-city/current Manpower, unit Manpower cost, treasury, and gold cost before any action. The prior host records explicitly report the expected hook, rows, clone, resource setter, and queues as absent. No permitted static input identifies another supported initializer. Without that contract, assigning values to a clone or calling an undocumented adapter would invent setup behavior.

A valid host-only read-only verification can begin only after that initializer is documented and proven available on the exact pinned build. Before opening the panel, require a disposable isolated page, exact build hash, completed bootstrap marker, and a readback showing for every owned city `0 <= currentManpower <= manpowerMax` under its population/era; aggregate empire Manpower must also be at or below aggregate cap. Record unit gold cost and Manpower cost from the same build. Then observe, without clicking or changing state, two isolated cards: (A) treasury at least gold cost, but empire Manpower strictly below unit Manpower cost; (B) empire Manpower at least unit Manpower cost, but treasury strictly below gold cost. Verify the visible disabled reason and zero purchase/queue deltas. A fixture with ample gold and the explicit Manpower shortfall can distinguish the gate; the converse fixture can distinguish gold cost. Do not infer either from city count alone. With the current missing initializer and absent hook, this test cannot validly start.



