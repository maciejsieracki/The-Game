# W9 B contract checkpoint

- Dispatch: `6e5f7cd6712dbfcbe4c9b5d154ebd43a9e8326b6`
- Candidate: `c8fd76cf77c2ce19911d2d3c6e634190f4c03d70` (detached, clean at checkpoint)
- WEB pin: `07d2fbd72f758705f8e1d59cc4968027ffbafe75`
- Cargo: not started; this checkpoint is static source/test inspection only.

## WEB contract evidence

At `gra/src/main.ts:36799-36860`, `launchSiegeStormFromMap` requires the besieger owner to be the WEB human (`0`), a present city and anchor, and `city.maMur`. It constructs the attack roster with `appendReadyMachinesToRoster(..., false)`, so already-rostered units and peeked ready machines are distinct; peeking does not consume readiness. If defenders are absent or the collected defender roster is empty, the code first checks `fortifiedCityCaptureBlocked`. A blocked capture returns with no mutation. Otherwise it calls `consumeReadyMachines(city)` and then `captureCityWithoutBattle(city, anchor, atkRoster)`.

`consumeReadyMachines` in `gra/src/game/siegeMachines.ts:74-81` copies the city's `ready` array and clears that array. `captureCityWithoutBattle` at `main.ts:36368+` then calls `applyCityCaptureToMap(city, atkRoster, anchor.ownerId, anchor)`. That wrapper invokes the shared `applyCityCaptureAfterBattle` capture effects and then post-capture hooks, settles wonder transfer, war-loss bookkeeping, and siege cleanup. It refreshes the map after success. This is a direct no-scene route; it does not construct a `BattleScene`.

## Rust red input and API boundary

The existing real bridge test `rust-port/engine/tests/p6_k5loop_wiring_b.rs::puste_miasto_kwalifikuje_machiny_z_faktycznego_rosteru_przez_most` creates an empty defending city, clears ready machines, and adds a real adjacent attacker `7099` of type `Taran`. It issues real `StartSiegeStorm` twice and expects `EngineRejected` plus typed `NoDefendersCaptureRequested`, unchanged state, no active session (`StepSiegeBattle` gives `NoActiveBattle`), identical SaveGame text, and unchanged `siege_battles_started == 0`. This is the preserved red marker for the qualified route, at lines ~578-625 in this candidate.

`prepare_storm` (`siege_battle_apply.rs:974-1045`) already gates human attacker and declared war, requires a wall, then returns that marker when the defender roster is empty and an attacking or ready siege machine qualifies. Internal Rust human owner is `1`, corresponding to WEB `0`; the existing gate enforces this mapping. The capture helper `city_capture_apply::apply_storm_capture` is only reached from `finish` after a real `SessionOutcome`. It calls `enter_city_hex_after_atk_win`, which includes battle-specific defender removal/retreat and attacker movement, before applying capture effects. Ready machines are consumed in `apply_outcome` (`siege_battle_apply.rs:1750`), also a Finish-only step.

## Qualification limits / design checkpoint

- AI-AI is not on this `StartSiegeStorm` route: the existing Start gate requires the human attacker. Do not expand it. `apply_storm_capture` independently rejects AI-AI because the regular-war auto-peace producer is not ported (D-ZMA-7).
- A target city whose Rust owner is `0` is rejected by the shared capture helper as ambiguous with WEB owner numbering (D-ZMA-5). The ordinary qualifying example targets an AI-owned city (e.g. owner `101`), so the narrow supported test can explicitly exclude owner `0`; legacy/ambiguous ownership requires a separate data-contract decision.
- Direct Start success needs an explicit no-scene result plus one `StateChanged`. Current `BridgeResponse` has only `siege_battle: Option<_>` and `save_game`; a new `BridgeResult` variant is explicitly unsuitable because client consumers match it exhaustively. Current client `RenderClient::start_siege_storm` (`client/src/lib.rs:1248+`) unconditionally expects a `SiegeBattlePayload` and constructs a `SiegeBattleView` (and possibly scene). Thus a new additive direct-capture outcome needs a sibling response field and a narrow client branch/test, or an equivalent already-supported contract. This is an actual integration contract change, even if ordinary battle JSON stays identical.
- Reusing `apply_storm_capture` without change is not yet demonstrated equivalent: it expects battle `ApplyRosters` and performs battle-result entry semantics. A direct no-defender path can potentially share the actual capture-effects core, but must not synthesize a `SessionOutcome` or call `Finish`; the direct entry/ready-machine transaction needs its own narrow operation.

Checkpoint conclusion: the red input is reproducible and the WEB order is clear. A test-only/red checkpoint is ready. Do not implement the direct route until the parent accepts the explicit response/client contract boundary and the capture helper is separated from battle-only entry semantics. No Cargo has run.

## Odczyt orkiestratora i kontynuacja r1

Zakres dispatchu obejmuje wąski kontrakt mostu i klienta, więc praca jest kwalifikowalna w tej samej rundzie. Preferowany sposób to jawne opcjonalne pole bezscenowego przejęcia w istniejącym `SiegeBattlePayload`, istniejący terminalny stan `Applied`, rozpoznanie go przez klienta przed tworzeniem sceny oraz jedno `StateChanged` na sukcesie. Zwykłe odpowiedzi zachowują kształt dzięki pomijaniu pustego pola. Wyodrębnienie wspólnych efektów podboju z wejściem adekwatnym do pinu mieści się w allowliście. Pozostają dotychczasowe walidacje ownera 0 i nieobsługiwanej drogi AI–AI. Bez używania sztucznego Finish i bez poszerzania API o obowiązkowy wariant dopasowywany przez istniejących klientów.
