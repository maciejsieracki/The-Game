STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-DZWIEKI-M-20261231
GOAL: W bitwie w porcie słychać te same dźwięki i tło co w web, w tych samych momentach, a M wycisza i włącza jak w web.
ZMIANY/COMMIT: gałąź lokalna claude-wip/d2-bitwa-dzwieki, worktree /tmp/claude-0/s/463370339795/scratchpad/d2-81. Commit kodu: 8a13d82d673f4e144beb59d2a47a47382319a75c (zawiera także tabela-dzwieki.md). Ten raport idzie w osobnym commicie; pełny SHA końcowego commita jest w polu commit wyniku strukturalnego.
Zmienione pliki (allowlista runy: frontend-v2/**, gpu3d/**, locales bez zmian, runs/**):
- src-tauri/src/gpu3d/battle_audio.rs (NOWY): mapowanie SceneCall -> Sound (LungeStart=melee, UnitProjectile/TowerProjectile=shot, KillUnit{removed:true}=death, RoutSfx=rout, RamStart=ramImpact, WallHit=catapultImpact, Finished=victory); take_new (kursor po wywołaniach, bez dubli); is_mute_key (klawisz m/M z okna 3D); testy jednostkowe.
- src-tauri/src/gpu3d/battle.rs: pole audio_seen w ActiveBattle, BattleOverlay::take_audio, test battle_end_reaches_main_as_a_sound (wersja overlay: battle_end_is_heard_once_at_the_speed_of_the_battle).
- src-tauri/src/gpu3d/runtime.rs: tick_frame dokłada zdarzenia dźwięku do to_main po tick_battle; map_input wysyła MainEvent::BattleAudio(Mute) dla M w oknie 3D (tylko gdy bitwa otwarta i panel miasta nie przejmuje klawisza).
- src-tauri/src/gpu3d/state_event.rs: wariant MainEvent::BattleAudio, nazwa map3d://battle-audio (BATTLE_AUDIO_EVENT).
- src-tauri/src/gpu3d/mod.rs: pub mod battle_audio.
- src-tauri/src/gpu3d/battle_camera.rs: testy mute_key_of_the_map_window_reaches_main, battle_end_reaches_main_as_a_sound; istniejący test kamery (mouse_moves_the_battle_camera_like_the_web) odfiltrowuje zdarzenia BattleAudio przed porównaniem z [] (patrz ZMIANY W ISTNIEJĄCYCH TESTACH).
- src-tauri/src/gpu3d/siege_tests.rs: send_to_main harnessu pomija MainEvent::BattleAudio przy budowie `told` (patrz ZMIANY W ISTNIEJĄCYCH TESTACH).
- src-tauri/frontend-v2/src/controller/battleAudio.ts (NOWY): attachBattleAudio (zdarzenia map3d://battle-audio, start/teardown wg map3d://battle, gest pointerdown/keydown w capture, klawisz M w main z isMuteKeyPress, pominięcie powtórzeń klawisza), playBattleSound, pressOf.
- src-tauri/frontend-v2/src/controller/battleAudio.test.mjs (NOWY): 10 testów na atrapie AudioContext (węzły, bramki 0.25/0.05, mute przez main i przez zdarzenie, ctrl/alt/edycja/repeat, teardown, nowa bitwa = nowy kontekst, przerzedzanie przy prędkości 16).
- src-tauri/frontend-v2/src/main.ts: import i wywołanie attachBattleAudio(tauriTransport) obok attachCameraKeys.
- src-tauri/frontend-v2/public/map3d/input.js: isMuteKey (m/M bez Ctrl/Meta/Alt); keydown bez e.repeat wysyła battleKey.
- src-tauri/frontend-v2/src/main.cameraKeys.test.mjs: fałszywy Tauri listen wywołuje wszystkie nasłuchy zdarzenia (jak prawdziwy Tauri).
- dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-BITWA-DZWIEKI-M-20261231/tabela-dzwieki.md: kolumna „port po” wypełniona, ścieżka dźwięku opisana.
Nie zmieniano: gra/, rust-port/**, src-tauri/Cargo.toml, src-tauri/src/lib.rs (bridge_contract niewymagany), scene.rs, .github/, locales/.
Plik battlePanels/battleAudio.ts (moduł rundy 2) nie zmieniony w tej rundzie.

TESTY (wszystkie w worktree, cargo pod flock, RUSTUP_TOOLCHAIN=1.100.1, CARGO_TARGET_DIR w worktree usuwany po bramkach; logi w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-BITWA-DZWIEKI-M-20261231/):
- cargo test --features gpu3d --lib: 404 passed, 0 failed, 14 ignored (log cargo-test-full-3.log). Przed poprawką: 4 failed w testach istniejących (zdarzenia dźwięku w asercjach) — naprawione przez filtrowanie zdarzeń dźwięku (patrz niżej), bez osłabiania reszty asercji.
- cargo clippy --features gpu3d --lib --tests -- -D warnings: kod 0 (clippy-feat-3.log).
- cargo clippy --lib --tests -- -D warnings (bez cechy): kod 0 (clippy-nofeat-3.log).
- cargo fmt --check: kod 0 (po rustfmt na battle_audio.rs i runtime.rs; diff ograniczony do dodanych linii).
- git diff --check (cached i w bramkach): czysto.
- tsc --noEmit (frontend-v2): kod 0.
- npm run check: kod 0 (npm-check-3.log).
- npm run harness:i18n: WYNIK PASS, kod 0.
- npm run typecheck:harness: kod 0.
- npm run harness:i18n:mutate: kod 0 (oczekiwane mutanty czerwone; „not ok” w logu to przewidziane wyniki mutantów).
- node tools/check-no-logic-imports.mjs src: 0 trafień.
- node tools/i18n/check-new-code-en.mjs --base ede04721a5 --head 8a13d82d67: kod 0, 0 trafień błędów; 5 ostrzeżeń niebloków: słowo „BITW” w nagłówku ID tematu w komentarzach nowych plików (battleAudio.ts, battleAudio.test.mjs, battle_audio.rs, controller/battleAudio.test.mjs, battlePanels/battleAudio.test.mjs). Decyzja: ID tematu zostaje (identyfikator, nie treść); do rozważenia przez Final Control.
- node tools/bramki-przed-push.mjs (domyślnie): git-diff-check, i18n-kod-en, frontend-v2-szybkie (typecheck, typecheck:harness, check, harness:i18n, harness:i18n:mutate), frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, testdata-gen-testy — wszystkie ZIELONE, kod 0. Kroki długie (gpu3d-lokalnie, frontend-v2-testy-node, bridge-contract-cjs, src-tauri-clippy) i workflow CI: NIE URUCHOMIONO przez bramkę domyślną; zastąpione: cargo test pełny, clippy obie wersje, node --test na jawnej liście (43 pliki: src/main.*.test.mjs, src/controller/*.test.mjs, src/battlePanels/*.test.mjs, tools/testdata-gen.test.mjs): 499 testów, 493 pass, 0 fail, 6 pominiętych.
- Mutacje (cofnięcie łącznika, dowód że testy łapią regresję):
  * Rust: usunięcie wpięcia take_audio do to_main w tick_frame -> battle_end_reaches_main_as_a_sound CZERWONY (log mutation-rs.log); plik przywrócony, cmp zgodny.
  * JS: usunięcie reguły „bez powtórzeń” (event.repeat) -> „M in the window toggles...” CZERWONY (9/10); przywrócono, 10/10.
  * Moduł rundy 2 (mutacje MASTER_GAIN, przesunięcie partiali) — wykonane w rundzie 2, bez zmian.
- Odsłuch na sprzęcie: NIE_ZMIERZONO.

ZMIANY W ISTNIEJĄCYCH TESTACH (do decyzji Final Control; żadna asercja nie została usunięta ani osłabiona co do zdarzeń gry):
1. battle_camera.rs, mouse_moves_the_battle_camera_like_the_web: przed asercją `to_main == []` wyfiltrowano MainEvent::BattleAudio. Powód: bitwa z akcją End w tym scenariuszu oddaje dźwięk zwycięstwa, który jest zamierzonym nowym zdarzeniem; test nadal sprawdza, że kamera nie wysyła żadnych zdarzeń gry.
2. siege_tests.rs, send_to_main harnessu: MainEvent::BattleAudio jest zapisywany w names i pomijany w told. Powód: told liczy zmiany gry (state, arrived, press, panels); asercje assert_told pozostają dokładne.
3. main.cameraKeys.test.mjs: fałszywy __TAURI__.event.listen zastępował poprzedni nasłuch tego samego zdarzenia (map3d://battle); teraz wywołuje wszystkie nasłuchy, jak Tauri. Bez tego nowy nasłuch attachBattleAudio przesłaniał nasłuch cameraKeys w teście (3 testy czerwone). Asercje testu bez zmian.

RÓŻNICE I BRAK ŹRÓDŁA (jawnie, nie zgadywano):
- Wiersz 6 (cios wręcz): web gra przy każdym ciosie niedystansowym (_singleBlow :8812); port zapisuje LungeStart przy starcie wypadu. Czy to jeden cios na wypad, nie zweryfikowano (rust-port poza allowlistą).
- Wiersz 9 (rout): web pomija dźwięk w planowaniu klonów (_autoBatchPlanning :9801); port nie rozróżnia tego w RoutSfx. Czy takie akcje trafiają do strumienia, nie zweryfikowano.
- Wiersz 13 (tło): wariant wg terenu (web _startAmbient :11185-11195) wymaga nazwy terenu bitwy; BattleSetupDto (rust-port/view-model, poza allowlistą) jej nie ma. Działa wariant domyślny.
- Wiersz 8 (śmierć): web gra dźwięk w _startFade po strażniku ru.removed; port: KillUnit{removed:true} odpowiada wykonanej zmianie (kill_unit zwraca true tylko wtedy). Zgodne, z tym zastrzeżeniem, że dźwięk zależy od kolejności wywołań playbacku.
- Opóźnienie: zdarzenia dźwięku idą do main raz na klatkę okna 3D (≤ ~16 ms), web gra od razu.
- Dźwięk wymaga gestu w oknie main (AudioContext tworzony tam). Sygnały z okna 3D przed pierwszym gestem main są cicho pomijane, jak w web przed gestem.
- Gest w oknie 3D nie tworzy kontekstu main (brak zdarzenia gestu między oknami): M z okna 3D działa, ale kontekst powstaje dopiero przy pierwszym kliknięciu/klawiszu w main lub M w main.

BLOKADY (jawna lista):
1. Wiersz 2 tabeli (przełączniki Muzyka/Efekty w zębatce i tekst HUD „Dzwiek: WYL (M)”): NIEZROBIONE. Moduł ma toggleSfx/toggleMusic, ale HUD i zębatka nie są przeniesione; poza GOAL rundy (GOAL mówi o M), ale to część web-owego UI dźwięku.
2. Próbne scalenie (wypisane, bez fetch i bez zmian w gałęziach obcych):
   - claude-wip/d2-klawisze-zapisu (tip w chwili scalenia próbnego 10ec7a763975; bieżący tip 42d9e18a2e, 10ec7a763975 jest jego przodkiem; 8848e85f6e i ad0db33b46 to obiekty typu tree, nie commity): KONFLIKT w src-tauri/frontend-v2/src/main.ts, sąsiedztwo attachCameraKeys (dopisek attachBattleAudio kontra blok saveKeys). Rozstrzygnięcie: zachować obie zmiany przy integracji; nie rozwiązywano w tej rundzie.
   - origin/rust-port-wip/claude-d2-podpowiedzi-fc (d050e5928c): scalenie czyste (kod 0).
3. Commit atrybucji (konflikt do decyzji Final Control, jak w rundzie 2): dispatch i polecenie tej rundy wymagają stopki `Co-Authored-By: Claude <noreply@anthropic.com>`; obowiązująca reguła atrybucji sesji wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Zastosowano regułę sesji (Haiku 5.5) oraz `Claude-Session: https://claude.ai/code/session_01Eq7NKF583cberr2XoJAVvf`. Wymaga rozstrzygnięcia przez Final Control; zmiana stopki to amend, nie zmiana kodu.
4. Bramki długie (gpu3d-lokalnie, frontend-v2-testy-node, bridge-contract-cjs, src-tauri-clippy) nie były uruchomione przez bramkę domyślną; pokryte zastępczo jak wyżej. Jeśli Final Control wymaga `--pelne`, należy je uruchomić osobno.
5. Odsłuch: NIE_ZMIERZONO.

RUNDY: 3/10 (zużyto 3; poprzedni werdykt 2/10: BLOCK, brak łącznika zdarzeń i podłączenia M; ta runda usuwa oba). Bez decyzji właściciela.
NASTĘPNY KROK: Evaluator, potem Final Control na gałęzi claude-wip/d2-bitwa-dzwieki (commit kodu 8a13d82d67 i commit raportu). Do rozstrzygnięcia: stopka atrybucji (blokada 3), tekst „BITW” w nagłówkach (ostrzeżenie kod-EN), trzy zmiany w istniejących testach (sekcja ZMIANY W ISTNIEJĄCYCH TESTACH), konflikt main.ts z klawiszami zapisu (blokada 2). Przy integracji: scalić z claude-wip/d2-klawisze-zapisu z zachowaniem obu zmian w main.ts.
DEPLOY/PUSH: NIE WYKONANO
