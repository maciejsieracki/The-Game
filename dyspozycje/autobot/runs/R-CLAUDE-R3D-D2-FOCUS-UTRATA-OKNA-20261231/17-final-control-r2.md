# 17 Final Control, runda 2/10: R-CLAUDE-R3D-D2-FOCUS-UTRATA-OKNA-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-FOCUS-UTRATA-OKNA-20261231
GOAL: Okno map3d przy minimalizacji nie rysuje klatek i nie gra czasu (bitwa, oblężenie, kamera). Przy samym braku fokusu zachowanie jak widoczna karta web. Po powrocie brak skoku kamery i animacji ponad web. Marsz jednostki poza GOAL (decyzja właściciela, runda 2, odpowiedź A).
ZMIANY/COMMIT: stan badany 245eac8372 (gałąź claude-wip/d2-utrata-okna). Baza merge-base 5173292df8 = baza IZOLACJI. Zakres: src-tauri/src/gpu3d/{battle_camera.rs, map_click.rs, mod.rs, runtime.rs, siege_lead.rs, siege_window_tests.rs (nowy)} oraz dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-FOCUS-UTRATA-OKNA-20261231/{tabela.md, 00-dispatch.md, 10-operator-r1.md, 14-operator-r2.md}. Poza allowlistą: brak. Nie dotknięto scene.rs, siege_tests.rs, testdata/city-attack.json, gra/, rust-port/, .github/, src-tauri/frontend-v2. Numstat: runtime.rs +18/-3, siege_lead.rs +3/-1; usunięte linie to kod produkcyjny (komentarz `update_allowed`, warunek `tick_camera`, wywołanie `siege.frame`, warunek `wall_acc`), żadna linia testu nie usunięta. Nie zmieniano kodu w tej rundzie, nie commitowano.
TESTY:
- `cargo fmt --check` (RUSTUP_TOOLCHAIN=1.100.1): rc 0.
- `cargo test --features gpu3d --lib` (flock, timeout 900): 402 passed, 0 failed, 14 ignored, rc 0.
- Mutacja (kopie runtime.rs i siege_lead.rs, przywrócone kopią, git status czysty po przywróceniu): usunięte bramki okna w tick_battle, tick_camera, tick_frame (wall_ms) i siege_lead (`wall_ms > 0.0`). Wynik: 3 z 3 testów czerwone: `a_minimised_window_does_not_step_the_siege_battle` (siege_window_tests.rs:230, left 80, right 20), `a_minimised_window_does_not_play_the_battle` (battle_camera.rs:1663, 1033.3 vs 33.3 ms), `a_minimised_window_does_not_pan_with_a_held_key` (map_click.rs:2706, x 1172.8 vs 224.6). Wartości mutacji zgodne z kolumną PRZED w tabela.md. Uwaga: mutacja była łączna (wszystkie bramki naraz), nie jednostkowa dla każdego testu.
- `cargo clippy --features gpu3d --lib --tests -- -D warnings`: rc 0.
- `cargo clippy --lib --tests -- -D warnings`: rc 0.
- `git diff --check` (baza..HEAD): rc 0.
- `node tools/i18n/check-new-code-en.mjs --base 5173292df8 --head HEAD`: 0 trafień, rc 0. Jedyna polska litera w nowym kodzie to literał gry w linii z `// i18n-allow: game unit types`.
- `node tools/bramki-przed-push.mjs` (z dowiązaniem node_modules do fe/node_modules, usunięte po badaniu): rc 0. Zielone: git-diff-check, i18n-kod-en, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy. Bez uruchomienia (długie lub tylko CI): gpu3d-lokalnie (wymaga --pelne), frontend-v2-testy-node, bridge-contract-cjs (lib.rs nie zmieniony, nie dotyczy), src-tauri-clippy, msrv (Rust 1.88), tauri-gpu3d, tauri-windows, tauri-windows-check. Te bramki NIE są zmierzone lokalnie.
- Web (pin 07d2fbd72, git show / git grep): `gra/src/main.ts:44052` renderLoop na rAF, `:44060` dt cap 0,1 s, `:44285` `camCtrl.update()`; `gra/src/battle/battleScene.ts:9247`, `:9293` rAF; `gra/src/render/camera.ts:212` `_onWindowBlur`, `:232` blur. `git grep visibilitychange|document.hidden` w gra/src: 0 trafień. Odwołania zgodne z tabela.md.

BLOKADY: Brak blokad tematu. Nie mierzono zdarzeń natywnego okna systemowego (Windows, NIE_ZMIERZONO, zgodnie z dispatchem). Nie uruchamiano aplikacji Tauri. Bramki CI wymienione wyżej nie były uruchamiane lokalnie.

RUNDY: 2/10. Ostatni werdykt: runda 1 (Evaluator, Operator) z zarzutami 1 i 2 (ten Final Control).

## Ocena zarzutów (bez wskazania autora; brak odpowiedzi, więc każdy zarzut liczony jak PRZYJMUJĘ)

1. [important, PLAUSIBLE] runtime.rs tick_frame bez bramki na siege.frame: NAPRAW (już naprawione w 245eac8372, zweryfikowane).
   - Teza była prawdziwa dla stanu przed 245eac8372. W 245eac8372 `tick_frame` podaje `wall_ms = if state.drawable() { dt * 1000.0 } else { 0.0 }` (runtime.rs ok. 1462). `siege_lead.rs` ok. 268 robi krok tylko przy `wall_ms > 0.0`. Test `siege_window_tests::a_minimised_window_does_not_step_the_siege_battle` jest czerwony bez bramek (80 zamiast 20) i zielony z nimi. Komentarz `tick_battle` (runtime.rs ok. 1148) jest doprecyzowany. Zakres: bez scene.rs i siege_tests.rs.

2. [nit] tabela.md wiersz 3 „zegar bitwy” bez rozróżnienia zwykłej bitwy i oblężenia: NAPRAW (zrobione).
   - tabela.md ma osobne wiersze 3 (zwykła bitwa) i 3b (oblężenie), z pomiarami PRZED/PO i testami.

## Kryteria końca (K1), pomiar na 245eac8372

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1.1 tabela.md: stan okna → web plik:linia → port przed i po → ZROBIONE / RÓŻNICA / BRAK | Odczyt tabela.md: 10 wierszy + 3b, kolumny Stan / Web plik:linia / Port PRZED / Port PO / Status. Statusy używają ZGODNE zamiast BRAK (znaczenie to samo). Web-odwołania sprawdzone przez git show na 07d2fbd72 | spełnione (nit: słownictwo ZGODNE zamiast BRAK) |
| K1.2 Test przez prawdziwą pętlę okna czerwieni po cofnięciu bramek; zielony z nimi | Mutacja łączna: 3 z 3 testów czerwone (siege_window_tests.rs:230, battle_camera.rs:1663, map_click.rs:2706). `cargo test --features gpu3d --lib`: 402 passed, 0 failed | spełnione |
| K1.3 Istniejące testy nie usunięte ani nie osłabione | `git diff --numstat` baza..HEAD: w test-modułach tylko dodane linie (battle_camera +44, map_click +35, siege_window_tests +243 nowy plik). Usunięte linie (3 w runtime.rs, 1 w siege_lead.rs) to kod produkcyjny. Test „minimised on the way: the glide goes on” obecny (grep: 1 trafienie, jak w bazie) | spełnione |
| K1.4 Bramki zielone | fmt rc 0; test lib 402/0; clippy z cechą i bez: rc 0; git diff --check rc 0; i18n rc 0; bramki-przed-push rc 0 (szybkie) | spełnione dla bramek zmierzonych lokalnie |
| K1.5 Dopisek rundy 2: marsz idzie dalej, test bez zmian, wpis w tabela.md jako świadoma różnica | `git diff` nie dotyka tick_move ani testu glide. tabela.md wiersz 6: RÓŻNICA ŚWIADOMA, decyzja właściciela | spełnione |
| K1.6 Pomiar PRZED z dispatchu (zegar, kamera, klatki) | Wartości PRZED z tabela.md odtworzone w mutacji: 80 vs 20 kroków, 1033,3 vs 33,3 ms, x 1172,8 vs 224,6 | spełnione |

Nie da się zmierzyć lokalnie (z powodem):
- Zdarzenia natywnego okna systemowego i Windows: NIE_ZMIERZONO (dispatch, reguła przeciw samooszukiwaniu).
- MSRV 1.88, tauri-windows, tauri-windows-check, tauri-gpu3d (Mesa lavapipe), frontend-v2-testy-node, bridge-contract-cjs, gpu3d-lokalnie z --pelne: wymagają CI lub innego toolchaina albo nie były uruchamiane w tej rundzie. Bridge-contract nie dotyczy, bo lib.rs nie jest zmieniony.

## Ustalenia

1. Nie ma ustaleń wymagających poprawki przed integracją. Kod nie był zmieniany.
2. Notatka: pomiary PRZED w tabela.md nie są ponownie zmierzone na commicie 245eac8372 bez mutacji. Odtworzono je przez mutację (pkt K1.6).
3. Notatka: tabela.md używa ZGODNE tam, gdzie dispatch przewiduje BRAK (nit, bez wpływu na wynik).
4. Notatka: bramki długie i tylko-CI (msrv, tauri-gpu3d, Windows, gpu3d-lokalnie --pelne) nie są zmierzone lokalnie. Integracja powinna opierać się na CI albo na osobnym `--pelne`.

## Werdykt

PASS-WITH-NOTES. defenseNeeded=false. Oba zarzuty są naprawione w 245eac8372 i zweryfikowane. Uwagi 2 i 4 nie wymagają poprawki przed integracją.

NASTĘPNY KROK: integracja orkiestratora (push na rust-port-wip/claude-d2-utrata-okna-fc i READY_FOR_DEPLOY po Final Control) wykonywana przez orkiestratora, nie przez Final Control.
DEPLOY/PUSH: NIE WYKONANO
