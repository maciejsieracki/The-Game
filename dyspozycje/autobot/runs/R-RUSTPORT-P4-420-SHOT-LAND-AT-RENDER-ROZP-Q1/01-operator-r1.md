# R-RUSTPORT-P4-420 — operator r1

Status: RECON-CLOSED; GAP CONFIRMED as a timestamp-contract/test gap, with no demonstrated failure in the normal client ordering. Read-only against base `98136c80b643fb256f6fa012386961586722b147`; no checkout, Cargo, or repository edits were made.

## Wniosek

The fixed-speed path is already covered. `BattlePlayback` accepts an event at its nominal time or at the exact `frame_ms` grid (`rust-port/renderer/src/battle/playback.rs:101-119`), and the Melee/Shot/TowerShot/Boulder consumers validate those stamps (`:815-912`). Existing renderer tests cover nominal plus grid and reject off-grid values (`rust-port/renderer/tests/battle_playback_move_shot.rs:789-832,958-1017`). The DTO validator intentionally does not normalize or prove these timings; it only checks finite/order constraints (`rust-port/view-model/src/battle.rs:918-978`).

The remaining gap is the in-flight speed-change contract:

* The narrow producer stamps `Melee.hit_at` and `Shot.land_at` from the frame active at launch (`rust-port/engine/src/domain/siege_tactics_loop.rs:3517-3570,5696-5732`). `TowerShot.land_at` is likewise stamped at shoot time (`:1330-1348`).
* The later callback can occur at a different frame after respeed; `complete_shot` uses the callback time and emits `Damage` with that `t0` (`:5734-5778`). Thus the animation-flight stamp, actual reported hit/damage time, and damage-label frame are distinct values.
* `BattlePlayback` validates `land_at`/`hit_at` using the currently configured frame. In the normal client path the launch action is consumed before `set_siege_battle_speed` updates the playback (`rust-port/client/src/lib.rs:1300-1374`), so no immediate production rejection was demonstrated. There is, however, no contract test for launch on old grid → speed change during flight → callback/damage on new grid, nor proof that a delayed/buffered launch remains valid under the new frame. This is the concrete #420 residual, not a static nominal/grid defect.

## Label separation

`Damage` alone updates HP and creates `FloatLabel::damage(..., wall_clock)` (`rust-port/renderer/src/battle/playback.rs:897-912`). `FloatLabel::sample` is a separate 2,000 ms rise/fade function (`rust-port/renderer/src/battle/dynamics.rs:85-88,1195-1244`); playback stores labels but does not turn them into a hit/miss result. Therefore the label's visible frame is derived from damage callback wall-clock, not from projectile nominal flight or `Shot.land_at`. Current client assertions cover label start/accumulated wall time, not the expiry/visibility boundary (`rust-port/client/tests/siege_battle_client.rs:1592-1744`).

## Smallest qualified Part A

Add one core consumer/bridge regression scenario, without changing #424:

1. Emit a shot/melee at an old frame grid and preserve its launch `land_at`/`hit_at`.
2. Change speed before the flight callback; feed the callback `Damage.t0` from the producer's actual callback time.
3. Assert the stream is accepted in the real client ordering, that the two timestamps remain distinguishable, and that the label samples immediately before 2,000 ms and expires at 2,000 ms.

If the intended contract permits delayed launch consumption, the same test must first reproduce the counterexample: old-frame `Shot.land_at` (e.g. old 512 ms grid) consumed after `frame_ms=16` is rejected because the new grid is 384 ms for the 380 ms flight. Resolving that policy is Part A core (timestamp/frame provenance or validation rule); native label projection/integration is separate Part B/#410.

Do not fold in #424: authentic hit/miss selection and producer vectors belong to that task. A shot animation without a positive `Damage` is not evidence that #420 should invent a miss field.

## Evidence and history

The prior speed bridge (#407) and mid-change timing (#413) explicitly left the `hit_at`/`land_at` renderer debt for #405/#420; the current base contains those producer/consumer paths but no #420 implementation or report. No Cargo command was run.
