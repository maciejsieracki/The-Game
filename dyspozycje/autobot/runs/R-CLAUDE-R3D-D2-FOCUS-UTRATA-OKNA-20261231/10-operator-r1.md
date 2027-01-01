STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-FOCUS-UTRATA-OKNA-20261231 (dział D2 OKNO, pozycja D2-15)
GOAL: Okno map3d przy minimalizacji nie rysuje klatek, przy samym braku fokusu zachowuje się jak widoczna karta web, a po powrocie nie ma skoku kamery ani animacji ponad to, co robi web.

ZMIANY/COMMIT:
- Commit 15b2ea9230b74949e5b473f1e6edd812827169e5 (baza izolacji 5173292df87aea28f6a1c71d8fb8baa749488ed2), worktree /tmp/claude-0/s/463370339795/scratchpad/d2-15, gałąź claude-wip/d2-utrata-okna. Worktree nie usunięty.
- Pliki (allowlista): src-tauri/src/gpu3d/runtime.rs (tick_camera: bramka state.drawable(); tick_battle: wczesny powrót przy !state.drawable()), src-tauri/src/gpu3d/map_click.rs (+1 test), src-tauri/src/gpu3d/battle_camera.rs (+1 test), dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-FOCUS-UTRATA-OKNA-20261231/tabela.md.
- Nie dotknięto: gra/, scene.rs, siege_tests.rs, testdata/city-attack.json, rust-port/, .github/, src-tauri/frontend-v2, lib.rs (bridge_contract nie dotyczy).
- Nie zmieniono istniejących testów; test „minimised on the way: the glide goes on” (map_click.rs) pozostaje bez zmian.

POMIAR PRZED (kod z baza, testy nowe na czerwono):
- Okno zminimalizowane (0x0), klatki: plan = Idle w 100/100 iteracjach; zero klatek. ZGODNE z webem (rAF stoi w ukrytej karcie).
- Okno zminimalizowane, pan kamery trzymanym klawiszem „d” (dt 0,05 s, 100 iteracji = 5 s): x 224,6 -> 1172,8 (RÓŻNICA; web nie pan-uje w ukrytej karcie, main.ts:44052 + :44285).
- Okno zminimalizowane, zegar odtwarzania bitwy (60 klatek = 1 s): 33,3 -> 1033,3 ms (RÓŻNICA; web: battleScene.ts:9247, :9293 na rAF).
- Utrata fokusu przy oknie widocznym: Focus{false} -> CameraInput::Blur, klawisze trzymane (ZGODNE z camera.ts:212, :230-232; test camera.rs „web blur keeps the key held”).
- Dt po powrocie: kontroler kamery cap 0,1 s (rust-port/renderer/src/camera.rs:436-437; test camera_controller.rs:186); bitwa cap 100 ms (battle.rs:481, :591). ZGODNE z main.ts:44060.

ZMIANA:
- tick_camera: pan klawiszami tylko gdy state.drawable() (okno ma obszar). Web: camCtrl.update() wewnątrz rAF (main.ts:44285).
- tick_battle: zegar odtwarzania stoi, gdy !state.drawable(). Pierwsza klatka po powrocie liczy co najwyżej 100 ms (BattleClock, jak _scaledWallDelta).
- Bez zmian: rysowanie przy oknie widocznym, także bez fokusu i przy zasłoniętym oknie; obsługa Focus, release_pan_keys, ścieżka zasłoniętego okna (shown).

POMIAR PO:
- Test a_minimised_window_does_not_pan_with_a_held_key (map_click.rs): zielony. Kamera bez zmian przez 100 iteracji przy 0x0; plan = Idle.
- Test a_minimised_window_does_not_play_the_battle (battle_camera.rs): zielony. Zegar bitwy bez zmian przez 60 klatek przy 0x0; po przywróceniu przyrost 0 < x ≤ 100 ms.
- Pełna tabela stan okna -> web plik:linia -> port przed/po -> ZROBIONE/RÓŻNICA/BRAK: tabela.md w runs/R-CLAUDE-R3D-D2-FOCUS-UTRATA-OKNA-20261231/tabela.md (10 wierszy).

TESTY:
- cargo test --features gpu3d --lib (RUSTUP_TOOLCHAIN=1.100.1, flock + timeout 900 wewnątrz blokady): 401 passed, 0 failed, 14 ignored (w tym 2 nowe; przed zmianą: 1 nowy czerwony po stronie kamery, 1 nowy czerwony po stronie bitwy).
- cargo clippy --features gpu3d --lib --tests -- -D warnings: EXIT 0.
- cargo clippy --lib --tests -- -D warnings (bez cechy): EXIT 0.
- cargo fmt --check (rustfmt 1.100.1 na trzech zmienionych plikach): EXIT 0.
- git diff --check: EXIT 0.
- node tools/i18n/check-new-code-en.mjs --base 5173292df8 --head HEAD: 0 trafień, 92 linie w zakresie, kod 0. Brak polskich znaków w dodanym kodzie.
- node tools/bramki-przed-push.mjs (szybki zestaw): ZIELONE git-diff-check, i18n-kod-en, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy; EXIT 0.
- NIE URUCHOMIONO (długie / tylko CI wg skryptu, bez --pelne): gpu3d-lokalnie, frontend-v2-testy-node, bridge-contract-cjs, src-tauri-clippy, frontend-v2.yml, tauri-windows, msrv. Gałąź nie dotyka frontend-v2 ani locales, więc kroki frontu (tsc, harness i18n) nie są wymagane. Pełny zestaw: uruchomić przez --pelne lub CI.
- Cargo: .target usunięty po bramkach (dysk). Brak natywnego uruchomienia Tauri.

BLOKADY:
- DO DECYZJI WŁAŚCICIELA (RÓŻNICA ZOSTAWIONA): marsz jednostki (glide). Web prowadzi marsz w renderLoop (main.ts:44052 +), więc w ukrytej karcie stoi. Port prowadzi glide na zegarze, bez klatek. Istniejący test map_click.rs „minimised on the way: the glide goes on” wprost to wymaga (end_glide_without_frames). Zmiana wymaga przepisania tego testu, czyli jego osłabienia; nie wykonano bez decyzji. Skutek bez zmiany: po przywróceniu okna marsz jest już w punkcie końcowym (widoczny przeskok animacji), czyli część GOAL „bez skoku animacji” NIE jest spełniona dla marszu.
- Okno natywne, zdarzenia systemowe, Windows: NIE_ZMIERZONO (zgodnie z regułą przeciw samooszukiwaniu). Ocena zdarzeń okna (Focused, Occluded, Resized) tylko przez kod i testy pętli.
- Zasłonięte okno: bitwa dalej gra (zegar), kamera stoi (shown=false); zgodne z kodem, nie mierzono natywnie.
- Brak blokad środowiska; wszystkie cargo gates wykonane lokalnie.

RUNDY: 1/10 (runda 1 tego ID; limit 10 nie zużyty)

NASTĘPNY KROK: Decyzja właściciela w sprawie marszu (D2-15, pkt tabeli 6): (a) zostawić jak jest i zamknąć temat jako PASS-WITH-NOTES, albo (b) „jak web”: zamrozić tick_move przy !state.drawable() i przepisać test „minimised on the way” na wersję z zamrożonym marszem (świadome osłabienie istniejącego testu wymaga zgody). Po decyzji: Evaluator -> Final Control -> integracja orkiestratora. Commit 15b2ea9230 zawiera poprawkę kamery i bitwy, niezależną od decyzji o marszu.

DEPLOY/PUSH: NIE WYKONANO
