# F1027 — Galera T102 diagnostic follow-up

This note records the bounded follow-up to the R8d stop reported in the [F1025 Galera report](F1025-FLEET25.md). The question was whether the accepted Galera order caused the campaign to stop at T102.

## Result

The stop was caused by an open army merge decision. The replay reached T102, where the normal UI displayed `POŁĄCZENIE ARMII` for hex `(83,62)`: two units were already on the hex and one Galera was arriving. While this `civ-amp` dialog remained open, the ordinary end-turn action did not advance to T103.

The current source explains this guard: `canPlayerInitiateEndTurn()` checks `isArmyMergePanelOpen()` in `gra/src/main.ts`, and `isArmyMergePanelOpen()` reports whether the merge panel root exists in `gra/src/ui/armyMergePanel.ts`. The NNS diagnostic reported `blocked:false`; battle diagnostic fields `preBattleOpen`, `pendingAuto`, `sceneOpen`, `summaryOpen`, and `resolving` were all false. The original R8d runner did not include the army merge panel in its three-overlay recovery check, which is why it described the blocker as unidentified.

## Controlled follow-up

The follow-up loaded the same seed 99, hard, small-map T101 checkpoint (`fleet25-r8-T101`) from a fresh private copy of the locally generated profile. It used the archived instrumented bundle, the Chromium sandbox (`chromiumSandbox:true`, `args:[]`), and the WebGL guard. The follow-up runner changed only in the private scratch copy.

At T102 the runner asserted the visible modal text, coordinate, and 2+1 composition, then checked that the uniquely matching `.civ-amp-btn-sep[data-act="sep"]` control was visible and enabled with the label `Zostaw osobno`. It focused that ordinary UI control and pressed Enter. The dialog closed, the turn remained T102, and the player Galera was still present with the same observed ID `rec_102_city0_o6qy0k`, owner 0, at `(83,62)`, with 28.8/28.8 HP. The observed roster count remained 105 across this choice.

The next ordinary end-turn advanced to T103. The saved readbacks contain 16 owner rows for T103 and one player Galera (`0:Galera:1`); the total unit count was 106. The run ended with `partial:false`, no error, and zero WebGL attempts. The T102 and T103 transitions took 9,351 ms and 11,665 ms in this replay.

This confirms the named merge decision was the blocker in this replay and that choosing `Zostaw osobno` allowed the next turn while preserving a Galera. It does not show that Galera production itself caused a deadlock.

## Scope and limits

No game source or gameplay behavior was changed. The candidate for this task is this documentation file only. The runtime evidence used the archived F1025 instrumented bundle and the T101 campaign checkpoint; it is not a current-checkout production build test. This is one campaign seed and one specific army merge decision. It does not establish that all turn stops or decision panels are handled by the campaign runner.

The earlier prep46 measurements remain bounded to their recorded preparation cases. They found no preparation hang in those cases, but do not establish representative late-game or large-map performance. That broader #46 scope remains open for separate evidence.

The detailed replay inputs, outputs, modified scratch runners, logs, and hashes are archived separately under `proof/freeze27/`. Chromium profiles and saves remain in private scratch and are not part of the archive.
