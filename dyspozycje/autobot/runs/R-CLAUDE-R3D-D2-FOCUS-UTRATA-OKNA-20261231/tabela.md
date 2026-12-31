# Tabela: stan okna map3d, web vs port (R-CLAUDE-R3D-D2-FOCUS-UTRATA-OKNA-20261231)

Źródło prawdy: web @ pin 07d2fbd72, czytany tylko przez `git show` / `git grep`.
Port: worktree `claude-wip/d2-utrata-okna`, pomiary testami pętli okna (`tick_frame`, `Window` z `map_click.rs` i `battle_camera.rs`).
Okno natywne (zdarzenia systemowe, Windows): NIE_ZMIERZONO.

| # | Stan okna | Web (pin 07d2fbd72) plik:linia | Port PRZED (pomiar) | Port PO | Status |
|---|---|---|---|---|---|
| 1 | Zminimalizowane: klatki | `gra/src/main.ts:44052` pętla `renderLoop` na `requestAnimationFrame`; przeglądarka wstrzymuje rAF w ukrytej karcie. Brak handlera `visibilitychange` w `gra/src` (git grep: 0 trafień). | `pacing.rs:114` (`!drawable()` → `Idle`), 100/100 iteracji w `a_minimised_window_does_not_pan_with_a_held_key`: plan = Idle, zero klatek | bez zmian | ZGODNE |
| 2 | Zminimalizowane: pan kamery trzymanymi klawiszami | `gra/src/main.ts:44285` `if (!isBattleSceneOpen()) camCtrl.update();` wewnątrz rAF (`:44052`) → w ukrytej karcie brak panu | `runtime.rs` `tick_camera` bez bramki na okno: x 224.6 → 1172.8 w 100 iteracjach (dt 0,05 s, 5 s czasu) przy oknie 0×0 | brak zmiany kamery; `tick_camera` ma `state.drawable()` | RÓŻNICA → ZROBIONE (test czerwony przed, zielony po) |
| 3 | Zminimalizowane: zegar odtwarzania bitwy | `gra/src/battle/battleScene.ts:9247`, `:9293` `requestAnimationFrame(loop)`; stoi w ukrytej karcie | `runtime.rs` `tick_battle` bez bramki: v_now 33,3 → 1033,3 ms w 60 klatkach przy oknie 0×0 (1 s animacji „w tle”) | `tick_battle` zwraca bez zmian, gdy `!state.drawable()`; v_now stoi | RÓŻNICA → ZROBIONE (test `a_minimised_window_does_not_play_the_battle` czerwony przed, zielony po) |
| 4 | Pierwsza klatka po powrocie: zegar bitwy | `gra/src/main.ts:44060` `dt = Math.min(now - prevTime, 0.1)`; `battleScene.ts` cap 100 ms | `battle.rs:481`, `:591` (`wall_delta` ≤ 100 ms, port `_scaledWallDelta`) | po powrocie przyrost ≤ 100 ms w pierwszej klatce (asercja w teście: 0 < back ≤ 100) | ZGODNE |
| 5 | Pierwsza klatka po powrocie: pan kamery | `gra/src/main.ts:44060` (cap 0,1 s dt) | `rust-port/renderer/src/camera.rs:436-437` (`frame_factor`, cap 0,1 s); test `camera_controller.rs:186` | bez zmian w kontrolerze; brak skoku z czasu minimalizacji (pkt 2) | ZGODNE |
| 6 | Zminimalizowane: marsz (glide ruchu jednostki) | `renderLoop` (`main.ts:44052`) prowadzi `anim` przez `dt` z rAF; w ukrytej karcie stoi | `runtime.rs` `tick_move` na zegarze, nie na klatkach; istniejący test `map_click.rs` „minimised on the way: the glide goes on” (`end_glide_without_frames`) potwierdza, że marsz kończy się bez klatek | NIE ZMIENIANE (istniejący test wprost wymaga zakończenia marszu w oknie 0×0; osłabienie testu zabronione) | RÓŻNICA ZOSTAWIONA — DO DECYZJI (patrz raport, punkt 4) |
| 7 | Utrata fokusu, okno widoczne: klawisze trzymane | `gra/src/render/camera.ts:212` `_onWindowBlur` czyści tylko kursor; `:232` `window.addEventListener('blur', ...)`; klawisze trzymane do `keyup` (`:230-231`) | `camera.rs:265` `Focus{focused:false}` → `CameraInput::Blur` (tylko kursor); test `camera.rs:819-820` „web blur keeps the key held” | bez zmian | ZGODNE |
| 8 | Przejęcie fokusu przez okno 3D z okna main | web: jedna strona, `keyup` zawsze kończy pan (`camera.ts:231`) | `mod.rs` `focus_inputs` (`:873`) i `camera.rs:305` `release_pan_keys`: zwalnia klawisze, bo `keyup` może trafić do innego webview | bez zmian | ZGODNE Z ZAMIERZENIEM (dwa webview, nie ma odpowiednika w webie) |
| 9 | Brak fokusu, okno widoczne (nie zminimalizowane) | web: rAF działa w widocznej karcie bez fokusu | `pacing.rs` `plan()` nie czyta fokusu (Redraw/Present); fokus nie wchodzi do gałęzi rysowania | bez zmian | ZGODNE wg kodu; NIE_ZMIERZONO natywnie |
| 10 | Zasłonięte okno (widoczne, nie zminimalizowane) | web: karta widoczna, rAF działa | `shown = false` po `PresentOutcome::Skipped`; bitwa stoi tylko w kamerze (`battle_camera.rs:279` `shown && drawable`), zegar bitwy idzie dalej jak w web | bez zmian | ZGODNE wg kodu; NIE_ZMIERZONO natywnie |

Wnioski:
- Pkt 2 i 3 były realnym odstępstwem od webu: okno zminimalizowane przesuwało kamerę i odtwarzanie bitwy w czasie rzeczywistym, a po powrocie widok był „przeskoczony”.
- Pkt 6 (marsz) zostaje odstępstwem, bo istniejący test wprost go wymaga; wymaga decyzji właściciela.
