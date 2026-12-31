STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-FOCUS-UTRATA-OKNA-20261231 (dział D2 OKNO, pozycja D2-15)
GOAL: Okno map3d przy minimalizacji nie rysuje klatek, przy samym braku fokusu zachowuje się jak widoczna karta web, a po powrocie nie ma skoku kamery ani animacji ponad to, co robi web. Od rundy 2 marsz jednostki w zminimalizowanym oknie idzie dalej jak dziś (decyzja właściciela, odpowiedź A); GOAL „bez skoku animacji” nie obejmuje marszu.

ZMIANY/COMMIT:
- Oceniany commit: f2b1fbe18ec12e5e84218fed67b475c581ce3012 (gałąź claude-wip/d2-utrata-okna). Baza: 5173292df87aea28f6a1c71d8fb8baa749488ed2.
- Zakres diffu względem bazy (7 plików, 262+/2-): src-tauri/src/gpu3d/battle_camera.rs (+1 test), src-tauri/src/gpu3d/map_click.rs (+1 test), src-tauri/src/gpu3d/runtime.rs (2 bramki: tick_battle, tick_camera; 2 komentarze), dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-FOCUS-UTRATA-OKNA-20261231/{00-dispatch.md, 10-operator-r1.md, 14-operator-r2.md, tabela.md}. Wszystkie pliki kodu mieszczą się w allowlistcie. Nie dotknięto gra/, rust-port/, .github/, src-tauri/frontend-v2, scene.rs, siege_tests.rs, testdata/city-attack.json, lib.rs. Diff kodu w runtime.rs nie tknął innych funkcji.
- Commit rundy 2 (f2b1fbe18e) zmienia wyłącznie tabela.md (wiersz 6 i wnioski) oraz 14-operator-r2.md. Kod z 15b2ea9230 jest bez zmian. Zgodnie z dopiskiem właściciela wpis o marszu jest w tabela.md jako świadoma różnica.
- Istniejący test „minimised on the way: the glide goes on” (map_click.rs:2565) nie został zmieniony ani osłabiony (diff nie zawiera usuniętych linii w map_click.rs).

TESTY:
- Świeży worktree na f2b1fbe18e (usunięty na końcu), RUSTUP_TOOLCHAIN=1.100.1, flock cargo.lock, timeout -k 10 900.
- cargo test --features gpu3d --lib: 401 passed, 0 failed, 14 ignored (log: /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-FOCUS-UTRATA-OKNA-20261231/eval-r2-test-full.log).
- Mutacja (kopia runtime.rs, zdjęte obie bramki state.drawable() w tick_battle i tick_camera, plik przywrócony i zweryfikowany przez git status = czysty): cargo test --features gpu3d --lib minimised → 2 FAILED: a_minimised_window_does_not_play_the_battle (battle_camera.rs:1663, „no battle time while minimised”, 33,3 → 1033,3 ms) i a_minimised_window_does_not_pan_with_a_held_key (map_click.rs:2706, kamera 1172,8 mimo oknie 0×0). Oba testy są czerwone po cofnięciu i zielone na commicie, więc są realnym dowodem przez pętlę okna (tick_frame).
- cargo fmt --check: EXIT 0.
- cargo clippy --features gpu3d --lib -- -D warnings: EXIT 0.
- node tools/i18n/check-new-code-en.mjs --base 5173292df87aea28f6a1c71d8fb8baa749488ed2 --head HEAD: EXIT 0 (0 trafień, 92 dodanych linii w zakresie).
- git diff --check 5173292df…HEAD: EXIT 0.
- Nie uruchomiono (poza zakresem tej oceny lub wymagają CI): clippy bez cechy gpu3d, cargo test --test bridge_contract (lib.rs nie zmieniono), node tools/bramki-przed-push.mjs, frontend-v2 (tsc, node --test, harness i18n), CI gpu3d-lokalnie/msrv/tauri-windows. NIE_ZMIERZONO: natywne okno, zdarzenia systemowe i Windows (zgodnie z regułą przeciw samooszukiwaniu).
- Weryfikacja odnośników web (pin 07d2fbd72, tylko git show / git grep): gra/src/main.ts:44052 (renderLoop na requestAnimationFrame), :44060 (dt cap 0,1 s), :44285 (`if (!isBattleSceneOpen()) camCtrl.update();`) zgodne; gra/src/battle/battleScene.ts:9247 i :9293 (requestAnimationFrame(loop)) zgodne; gra/src/render/camera.ts:212 (_onWindowBlur), :230-232 (keydown/keyup/blur) zgodne; git grep visibilitychange w gra/src: 0 trafień, zgodne z tabela.md.

BLOKADY:
- Brak blokad środowiska. Defekt poniżej jest w zakresie tematu i blokuje ocenę PASS.

USTALENIA (wada w zakresie tematu, defenseNeeded=true):
1. [important] Bitwa oblężenia gra dalej w zminimalizowanym oknie, sprzecznie z GOAL i z komentarzem dodanym w tick_battle. Ścieżka: runtime.rs:1450-1470 (tick_frame) wywołuje `siege.frame(state, &mut world.battle, dt * 1000.0, report)` bez bramki state.drawable(). W siege_lead.rs:263-277 `led.wall_acc += wall_ms` oraz EngineCommand::StepSiegeBattle są wykonywane niezależnie od pola area okna; wall_ms jest tylko ograniczany do maksimum na klatkę, nie zerowany. Tick pętli działa też przy oknie 0×0 (FramePlan::Idle, tick_frame jest wywoływany bez względu na plan), więc stan oblężenia (krok silnika, rozstrzygnięcia) postępuje w ukrytym oknie, a po powrocie jest „przeskoczony”. Web: walka działa w battleScene na rAF (battleScene.ts:9247/9293), które staje w ukrytej karcie; port tego nie odzwierciedla. Komentarz runtime.rs:1148-1151 („a minimised window advances no battle time”) jest więc fałszywy dla oblężenia. Oczekiwana poprawka: zbramkować krok oblężenia dla okna bez powierzchni (np. wall_ms = 0 gdy !state.drawable(), albo pominąć siege.frame, z uwzględnieniem że take_saved/take_events i ending.frame muszą nadal działać poprawnie po powrocie), dodać test pętli okna dla oblężenia w zminimalizowanym oknie (test w allowlistowanym pliku, bez zmian w scene.rs i siege_tests.rs), który jest czerwony bez poprawki i zielony z nią, oraz dopisać wiersz do tabela.md (stan oblężenia: web battleScene.ts rAF → port PRZED/PO → status). Komentarz w tick_battle doprecyzować, jeśli dotyczy tylko zwykłej bitwy.
   Poziom dowodu: ścieżka kodu sprawdzona czytaniem, bez testu odtwarzającego. Verdict: PLAUSIBLE.

Uwaga pomocnicza (nie defekt): tabela.md wiersz 3 mówi „zegar bitwy” bez rozróżnienia zwykłej bitwy i oblężenia; po poprawce 1 wiersz powinien to rozdzielić.

RUNDY: 2/10 (runda 2 tego ID; runda 1 zakończona przez Final Control do naprawy, punkt 1 dopisku, decyzja o marszu, jest zamknięty w tabela.md)

NASTĘPNY KROK: Operator, runda 3 na tym samym ID i gałęzi: naprawić ustalenie 1 (bramka oblężenia w tick_frame + test czerwony/zielony + wiersz w tabela.md), potem Evaluator i Final Control. Marsz i pozostałe wiersze tabeli bez zmian.

DEPLOY/PUSH: NIE WYKONANO
