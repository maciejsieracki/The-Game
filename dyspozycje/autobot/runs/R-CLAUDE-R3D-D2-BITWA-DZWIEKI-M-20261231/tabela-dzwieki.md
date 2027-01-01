# Tabela dźwięków bitwy — R-CLAUDE-R3D-D2-BITWA-DZWIEKI-M-20261231 (runda 3, poprawki rund 5 i 6, obrona rundy 6)

Źródło wzorca: web @07d2fbd72, wyłącznie `git show 07d2fbd72:gra/src/battle/battleScene.ts`.
Stan portu: worktree `claude-wip/d2-bitwa-dzwieki`. Kolumna „port przed” = runda 1 (pomiar),
kolumna „port po” = stan po rundzie 3 (łącznik + podłączenie).

## Ścieżka dźwięku po rundzie 3

1. `renderer/src/battle/playback.rs` zapisuje `SceneCall` w kolejności (bez zmian, poza allowlistą).
2. `src-tauri/src/gpu3d/battle.rs` `BattleOverlay::take_audio` zamienia nowe wywołania na zdarzenia
   przez `gpu3d/battle_audio.rs` (`sound_of`, `take_new`); prędkość bitwy idzie z `clock.speed_mul()`.
   Cios wręcz czeka do `t0 + BLOW_HIT_T` czasu bitwy (runda 6, wiersz 6).
3. `gpu3d/runtime.rs` `tick_frame` dokłada zdarzenia do `to_main`; `send_to_main` wysyła je jako
   `map3d://battle-audio` (`state_event.rs`, `MainEvent::BattleAudio`).
4. `frontend-v2/src/controller/battleAudio.ts` (`attachBattleAudio`, podpięte w `main.ts`) odbiera
   zdarzenia, tworzy `BattleAudio` przy `map3d://battle` = true, gasi go przy false, reaguje na gest
   i na klawisz M w oknie main; M z okna 3D przychodzi jako zdarzenie `mute`.
5. Okno 3D (`public/map3d/input.js`) wysyła `battleKey` dla M (bez Ctrl/Meta/Alt, bez powtórzeń).
6. Gest: naciśnięcie myszy lub klawisza w oknie 3D i na panelach bitwy przychodzi do `main` jako `gesture` (wiersz 3).

## Wiersze

| # | Dźwięk | Web: miejsce wywołania | Web: synteza (parametry) | Port przed (runda 1) | Port po (runda 3) | Status |
|---|---|---|---|---|---|---|
| 1 | Klawisz M (wyciszenie sfx+muzyki) | `battleScene.ts:10936-10949` (`_onKeyMute`) | pomija edytowalne pola, Ctrl/Meta/Alt; `preventDefault`; oba szyny naraz | Brak obsługi | `isMuteKeyPress` + `handleKey` w `main` (`controller/battleAudio.ts`); M w oknie 3D: `input.js` → `battle_audio::is_mute_key` (`runtime.rs` `map_input`) → `MainEvent::BattleAudio(Mute)`. Testy: `mute_key_of_the_map_window_reaches_main` (`src-tauri/src/gpu3d/battle_camera.rs`), `mute_is_the_key_m_of_either_case_only` (`src-tauri/src/gpu3d/battle_audio.rs`), `M in the window toggles the sounds and the music once per press` (`src-tauri/frontend-v2/src/controller/battleAudio.test.mjs`) | ZROBIONE (test na atrapie; odsłuch NIE_ZMIERZONO). RÓŻNICA ŚWIADOMA: web `_onKeyMute` (`battleScene.ts:10936-10949`) nie sprawdza `e.repeat`, więc przytrzymany M przełącza wielokrotnie; port ignoruje powtórzenia (`!event.repeat` w `controller/battleAudio.ts` i `public/map3d/input.js:161`), bo dispatch (pkt 3 celów) wymaga „raz na naciśnięcie” |
| 2 | Przełączniki Muzyka/Efekty w zębatce | `battleScene.ts:10951-10965` (`_toggleSfx`, `_toggleMusic`), `:3280,3284` | ustawia gain master i ambient | Brak | Moduł ma `toggleSfx`/`toggleMusic`, ale zębatka (HUD) nie jest przeniesiona | RÓŻNICA (brak HUD i zębatki: web przełącza Muzykę i Efekty w `_toggleSfx`/`_toggleMusic`, `battleScene.ts:10951-10965`; port ma `toggleSfx`/`toggleMusic` w module, ale bez podpięcia do UI, poza zakresem rundy 3) |
| 3 | Gest audio tworzy kontekst i startuje tło | `battleScene.ts:10991-10994` (`_onAudioGesture`), nasłuch `pointerdown`/`keydown` w bitwie `:3523-3524`, `_ensureAudio` `:10997` | `AudioContext` przy pierwszym geście w bitwie | Brak | Gest w bitwie z trzech miejsc (runda 6, obrona): (a) okno `main`: `pointerdown`/`keydown` capture → `onGesture`; (b) okno 3D: każde naciśnięcie myszy i klawisza → `MainEvent::BattleAudio(Gesture)` (`runtime.rs` `map_input`; klawisze tylko dla `main`, np. Spacja i Enter: `mod.rs` `Gpu3dHandle::take` → `LoopCmd::Gesture`); (c) panele nad bitwą: `pointerdown` (`battlePanels/page.ts`) → `PanelInput::Gesture` → `siege_lead.rs` → to samo zdarzenie. Kontroler woła `audio.onGesture()` (`ensureAudio` + `startAmbient`). Okno paneli nie ma klawiatury (`focusable(false)`, `panel_window.rs`). Testy: `a_press_in_the_map_window_is_a_gesture_of_the_battle_audio`, `a_press_on_the_panels_is_a_gesture_of_the_battle_audio`, `a press in the map window or on the panels starts the audio without any gesture of this window`, `main.battleAudio.test.mjs` | ZROBIONE (testy na atrapie). NIE_ZMIERZONO: czy WebView2 uruchomi w `main` kontekst utworzony poza gestem tego dokumentu dzięki wcześniejszym kliknięciom w `main` (aktywacja użytkownika jest per dokument); w `src-tauri` nie ma ustawienia autoplay |
| 4 | Gain master 0.25 i ambient 0.05 | `_applyAudioGains` `battleScene.ts:10975-10989`, `_ambBaseGain` `:11022` | master 0.25 (0 gdy wyciszone); ambient 0.05 | Brak | `MASTER_GAIN`/`AMBIENT_GAIN` (`battlePanels/battleAudio.ts`); test sprawdza wartości węzłów po M | ZROBIONE |
| 5 | Szum (bufor 0.4 s) | `_noiseBuf` `:11025` | bufor szumu, współdzielony | Brak | `noiseBuf` w module | ZROBIONE |
| 6 | Cios wręcz (clash) | `_sfxMelee` `:11043`; wywołanie `:8812` w `_singleBlow` (`if (!ranged)`); `_singleBlow` wołany w chwili trafienia `localT >= BLOW_HIT_T` = 150 ms (`:9122-9124`) i drugi raz dla kontrataku w tej samej klatce (`:9141`); po końcu bitwy trafienia nie ma (`:9118`) | 3 parcjały 2100/3100/4500 Hz, odstrojenie ±8%, zanik 0.18–0.30 s; szum HP 3000 Hz; limit 40 ms; `speedMul>=16` przepuszcza 18% | Brak | `SceneCall::LungeStart` → `melee` w chwili `t0 + BLOW_HIT_T` (`battle_audio::take_new`, runda 6; do rundy 5 grał o 150 ms za wcześnie, na starcie wypadu); cios przerwany końcem bitwy milczy. Testy: `melee_clash_is_heard_when_the_blow_connects` (`battle.rs`), `a_blow_cut_off_by_the_end_of_the_battle_is_silent` (`battle_audio.rs`). KONTRATAK: web woła `_sfxMelee` drugi raz (`:9141` → `:8812`), ale przy `speedMul<16` limit 40 ms (`:11046`) ten drugi dźwięk odrzuca, więc słychać jeden. Port: `counter_strike` emituje tylko `BattleAction::Damage` (`rust-port/engine/src/domain/siege_tactics_loop.rs:7592`), nie `Melee` (jedyna emisja `:3597`), więc `LungeStart` (`playback.rs:837`) dla kontrataku nie pada | ZROBIONE dla `speedMul<16`. BRAK ŹRÓDŁA dla kontrataku: przy `speedMul>=16` web, gdy pierwszy cios odpadnie w losowaniu 18%, losuje drugi raz dla kontrataku (`:11047`); port nie dostaje zdarzenia kontrataku i tego drugiego losowania nie ma |
| 7 | Strzał dystansowy (świst) | `_sfxShot` `:11080`; wywołania `:4260` (wieża), `:9220` (strzał jednostki) | sine 1900→650 Hz, szum bandpass Q=3; limit 50 ms; `speedMul>=16` przepuszcza 25% | Brak | `UnitProjectile` i `TowerProjectile` → `shot` | ZROBIONE |
| 8 | Śmierć jednostki (uderzenie) | `_sfxDeath` `:11116`; wywołanie `:9933` w `_startFade` (guard `:9928`) | sine 150–180 Hz → 55 Hz w 0.18 s; `speedMul>=16` przepuszcza 30% | Brak | `KillUnit` z `removed: true` → `death`; `removed: false` (strażnik `ru.removed`, `kill_unit` zwraca false) nie gra. Test: `each_web_sound_has_its_call` | ZROBIONE |
| 9 | Ucieczka (rout) | `_sfxRout` `:11134`; wywołanie `:9801` (`_startRout`, `if (!this._autoBatchPlanning)`) | sawtooth 280–310 → 90 Hz; `speedMul>=16` przepuszcza 40% | Brak | `RoutSfx` → `rout`. RÓŻNICA/BRAK ŹRÓDŁA: port nie rozróżnia planowania klonów (`_autoBatchPlanning`); czy takie akcje trafiają do strumienia playbacku, nie zweryfikowano (rust-port poza allowlistą) | RÓŻNICA (web pomija Rout przy planowaniu klonów, `:9801`; port nie ma strażnika, `playback.rs:990` pushuje `RoutSfx` przy każdym Rout) |
| 10 | Taran (uderzenie w bramę) | `_sfxRamImpact` `:7366`; wywołanie `:7324` (start `_animateRam`) | ciężki boom (`:7366-7390`) | Brak | `RamStart` → `ramImpact` (w tej samej chwili co start animacji taranu, jak web) | ZROBIONE |
| 11 | Katapulta (uderzenie w mur) | `_sfxCatapultImpact` `:7608`; wywołanie `:7598` (koniec lotu kamienia, `t >= 1`) | sine 90→40 Hz w 0.35 s + szum przez lowpass 1800 Hz (`:7608` i dalej) | Brak | `WallHit` → `catapultImpact`. Start kamienia (`BoulderLaunch`) nie ma dźwięku w webie, więc nie gra | ZROBIONE |
| 12 | Zwycięstwo (fanfara) | `_sfxVictory` `:11153`; wywołanie `:10673` w `_showEndScreen` (każdy wynik, także remis) | triangle, szczyt 0.5, zanik 0.28 s | Źródło końca bitwy w porcie: `SceneCall::Finished` (akcja `End`, `playback.rs:808`) | `Finished` → `victory`. Test: `battle_end_reaches_main_as_a_sound`, `battle_end_is_heard_once_at_the_speed_of_the_battle` | ZROBIONE |
| 13 | Tło (akordy pad i melodia) | `_startAmbient` `:11176` (start po geście lub po M) | akordy pad (sine przez lowpass 820 Hz, narastanie i wybrzmiewanie) i pojedyncze nuty melodii pentatonicznej przez delay; bez ciągłego drone i bez bębna (`_ambDrumTimer` to tylko nazwa pola); wariant wg `terrain` | Brak | Start po geście i po M w `main`. BRAK ŹRÓDŁA: port nie ma nazwy terenu bitwy (`teren`, `this.terrain`); `BattleSetupDto` (rust-port/view-model, poza allowlistą) ma tylko `desertPalette`. Bez nazwy działa wariant domyślny | BRAK ŹRÓDŁA (wariant wg terenu: port nie ma nazwy terenu bitwy, grany jest wariant domyślny) |
| 14 | Koniec bitwy: milknięcie i brak dubli | `battleScene.ts:3780-3787` (zdjęcie listenerów, `_teardownAudio`) | zamyka kontekst, czyści timery | Brak | `BATTLE_EVENT` false → `teardown()` (zamyka kontekst, czyści timery i węzły); nowa bitwa = nowy `BattleAudio`. Testy: `the end of the battle tears the context down; the next battle starts a new one`, `the sounds of a battle that is not open are ignored` | ZROBIONE (test na atrapie) |

## Parametry

Parametry syntezy są w `frontend-v2/src/battlePanels/battleAudio.ts` z rundy 2 (1:1 z webem, wpisane wcześniej
i nie zmienione w rundzie 3). Rundą 3 dołożono tylko przepływ zdarzeń i sterowanie.

## Kryteria dispatchu — stan po rundzie 3

1. Tabela: ta tabela; „port po” wypełnione dla wierszy 1–14.
2. Parametry syntezy identyczne z webem: spełnione dla wierszy 4–13 (moduł rundy 2). Różnice: wiersz 6 (kontratak
   przy `speedMul>=16`), wiersz 9 (planowanie klonów), wiersz 13 (wariant terenu) — opisane powyżej.
3. M w oknie main i 3D: ZROBIONE (main: `handleKey` w kontrolerze; 3D: `input.js` → Rust → zdarzenie).
4. Koniec bitwy milknie, brak dubli: ZROBIONE (teardown przy `map3d://battle` false, nowy kontekst przy kolejnej bitwie).
5. Test przez prawdziwy kod frontu z atrapą AudioContext: ZROBIONE dla kontrolera (`controller/battleAudio.test.mjs`,
   10 testów) i dla pętli okna Rust (`battle_camera.rs`, `battle.rs`). Odsłuch na sprzęcie: NIE_ZMIERZONO.

## Reguła przeciw samooszukiwaniu

Testy syntezy nie są jedynym dowodem: test `battle_end_reaches_main_as_a_sound` przechodzi przez playback
(akcja `End` → `SceneCall::Finished` → zdarzenie) i pętlę `tick_frame`, a test M w oknie 3D przechodzi przez
`parse_input` i `map_input`. Cofnięcie łącznika (usunięcie `take_audio` z `tick_frame`) czerwieni te testy.
