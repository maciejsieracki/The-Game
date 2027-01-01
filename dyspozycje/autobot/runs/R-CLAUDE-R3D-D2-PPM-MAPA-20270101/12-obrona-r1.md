STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-PPM-MAPA-20270101
GOAL: Prawy klik na mapie swiata dziala w porcie jak w web, w obu oknach, ktore pokazuja mape (D2-13).
ZMIANY/COMMIT: Gałąź claude-wip/d2-ppm: scalenie wip (91cbd33) usunięte z historii gałęzi (`git reset --keep 38bc216f8d`). Kod tematu bez zmian: b006c22679 (gpu3d/map_click.rs, gpu3d/runtime.rs). Zachowany commit 38bc216f8d (tylko runs: 00-dispatch.md, 10-operator-r1.md). Ten commit obrony: tabela.md (przepisana wg zarzutów 4-6) + 12-obrona-r1.md. Zakres: `git diff --name-only d0306b2472 HEAD` = gpu3d/map_click.rs, gpu3d/runtime.rs, runs/R-CLAUDE-R3D-D2-PPM-MAPA-20270101/{00-dispatch.md, 10-operator-r1.md, tabela.md, 12-obrona-r1.md}. Nie zmieniono gra/, rust-port/, .github/, frontend-v2. 11-evaluator-r1.md pozostaje nieśledzony (nie jest plikiem obrony).
TESTY:
- Przed zmianami (log operatora, baza d0306b24 + kod): map_click 41 ok, 2 FAILED.
- Po usunieciu wip, commit kodu b006c22 (HEAD 38bc216 + obrona):
  - `cargo test --features gpu3d --lib map_click`: 43 passed, 0 failed.
  - `cargo test --features gpu3d --lib`: 458 passed, 0 failed, 14 ignored.
  - `cargo fmt --check`: exit 0.
  - `cargo clippy --features gpu3d --lib`: exit 0, 0 ostrzezen.
  - `cargo clippy --lib`: exit 0, 0 ostrzezen.
  - `node tools/i18n/check-new-code-en.mjs --base d0306b2472 --head HEAD`: 0 trafien, exit 0.
  - `git diff --check d0306b2472 HEAD`: czysto.
  - `node tools/bramki-przed-push.mjs` (exit 1, WYNIK CZERWONA): zielone git-diff-check, i18n-kod-en, ignorowane-testy, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy. Czerwone: frontend-v2-testy-node: 1 fail w `src-tauri/frontend-v2/src/i18n/perf-report-pl-en.test.mjs` ("PL: header, pl-PL date and build stamp"; asercja daty `/Data: \d{2}\.\d{2}\.\d{4}/`, linia 72). Plik i caly src-tauri/frontend-v2 sa identyczne jak w bazie d0306b24 (`git diff --quiet d0306b2472 HEAD -- src-tauri/frontend-v2` = 0), wiec blad jest przed tematem. Poprawka tego testu (`\d{1,2}`) byla w scaleniu wip, ktore swiadomie usunieto z gałęzi (zarzut 7). Tej bramki nie naprawiam w tym temacie (poza allowlista).
  - Bramka `node tools/bramki-przed-push.mjs` wymagala node_modules: symlink src-tauri/frontend-v2/node_modules -> scratchpad/fe/node_modules (ignorowany przez git).
  - Nie uruchamiano (CI-only lub wymagaja Chromium): gpu3d-lokalnie, bridge-contract, frontend-v2.yml harnessy.
- Czerwony przed zmiana: a_right_release_drops_the_selection (wg logu operatora); nie powtarzane.
BLOKADY:
1. Pre-push gate czerwona przez `perf-report-pl-en.test.mjs` (blad przed tematem, znany; poprawka w wip). Decyzja Final Control: czy integracja dołoży poprawke z wip, czy temat przechodzi z tym wynikiem jako znany.
2. GOAL "w obu oknach" NIE spelniony: okno `main` nie obsluguje PPM (BRAK, patrz tabela.md, wiersz "Prawy klik w oknie main"). Decyzja Final Control: zamknac temat jako czesciowy (okno 3D) albo przydzielic kolejna runde na obsluge w oknie main.
3. Bramka contextmenu (main.ts:32220-32221) nieodtworzona w oknie 3D (RÓŻNICA w tabela.md); hideHexContextPanel i exitBuildMode: BRAK (poz. D2-9 i brak panelu heksa).
4. Zmiana asercji w `a_left_release_beside_a_held_button_is_one_click` (map_click.rs:1270-1271): zamierzona, decyzja o akceptacji po stronie Final Control.
5. Prawy klik na minimapie i w bitwie: NIE_ZMIERZONO w tej rundzie.
RUNDY: 1/10 (runda obrony po Evaluatorze R1; bez ponownego Operatora).
NASTEPNY KROK: Final Control: ocena czterech decyzji z BLOKAD (pkt 1, 2, 4); przy decyzji "temat czesciowy" integracja bez scalenia wip.
DEPLOY/PUSH: NIE WYKONANO

ODPOWIEDZI NA ZARZUTY EVALUATORA R1:
1. PRZYJMUJĘ. Scalenie wip (91cbd33) usunięte: `git reset --keep 38bc216f8d`; `git log --oneline -3` = 38bc216f8d, b006c22679, ec6435aa99. `git diff --name-only d0306b2472 HEAD` zawiera tylko pliki z pkt ZMIANY/COMMIT. Kod tematu to b006c22679 (przodek HEAD, bez zmian). Zachowano 38bc216f8d, bo to commit runs-only z raportem Operatora (10-operator-r1.md) i dopiskiem dispatchu; nie zawiera kodu innych tematow (`git show --stat 38bc216f8d`: 2 pliki, oba runs).
2. PRZYJMUJĘ. Po usunieciu wip pliki innych tematow nie sa w diffie tematu: board_order.rs nie istnieje w HEAD (`git cat-file -e HEAD:src-tauri/src/gpu3d/board_order.rs` = brak); gpu3d/mod.rs, frontend-v2/src/main.ts, controller/gameEnd.ts, ui/cityPanel/k04c-*, tools/dom-harness/* nie wystepuja w `git diff --name-only d0306b2472 HEAD`.
3. PRZYJMUJĘ. `git diff --check d0306b2472 HEAD` = exit 0 (brak trailing whitespace); plik 22-operator-r4.md (R-CLAUDE-D5-TEKSTY-K04CD) nie jest w diffie tematu.
4. PRZYJMUJĘ. Wiersz "Prawy klik w oknie main" zmieniony na BRAK (tabela.md). Dowod: `git grep -i "contextmenu\|button === 2\|button == 2\|button !== 2" -- src-tauri/frontend-v2/src src-tauri/src` bez plikow testowych = 0 trafien; `event.button !== 0` tylko w ui/bottomBarHud.ts:308. Web: gra/src/main.ts:32218 i :32352-32356 (obsluga w kanwie mapy). Klasyfikacja BRAK wg kryterium 1 dispatchu; nie wybrano implementacji w tej rundzie. Konsekwencja dla GOAL (obie okna) opisana w BLOKADACH pkt 2.
5. PRZYJMUJĘ. Wiersz rozbity na dwa: (a) bramka contextmenu gra/src/main.ts:32218-32221 -> RÓŻNICA (runtime.rs:763 Dismiss przed sprawdzeniem ruchu runtime.rs:783, bez bramki galerii/podsumowania; skutek dla jednostki zgodny, bo web mouseup :32354-32356 odznacza bez bramki); (b) mouseup button 2 bez bramki main.ts:32354-32356 -> ZROBIONE (map_click.rs:112 Dismiss; runtime.rs:763 clear_selection). Status CZESCIOWO usuniety.
6. PRZYJMUJĘ jako zmiane zamierzona. Asercja w `a_left_release_beside_a_held_button_is_one_click` (map_click.rs:1270-1271) zmieniona z "0 zdarzen" na `selected()==None` i "1 zdarzenie", bo web odznacza jednostke przy PPM (gra/src/main.ts:32354-32356). Zmiana opisana w tabela.md (sekcja "Zmiana asercji w testach") i w komentarzu testu (map_click.rs:1267). Reszta testu (lewy klik = 1 zdarzenie, kamera bez zmian, anulowane wcisniecie) bez zmian. Akceptacja zmiany: Final Control (BLOKADY pkt 4).
7. PRZYJMUJĘ. Poza zakresem tematu. `perf-report-pl-en.test.mjs` nie jest w diffie tematu po usunieciu wip (`git diff --name-only d0306b2472 HEAD` nie zawiera go); zgłoszone do Final Control i integracji (BLOKADY pkt 1).
8. PRZYJMUJĘ. Powtorzono bramki na commicie obrony (wyniki w TESTY): map_click 43 passed, lib 458 passed 0 failed 14 ignored, fmt 0, clippy z cecha i bez 0 ostrzezen, i18n-kod-en 0 trafien. Bramka pre-push: czerwona tylko przez pkt 7 (perf-report, przed tematem).

Commit obrony: tabela.md + 12-obrona-r1.md, wiadomosc po polsku, stopka Co-Authored-By i Claude-Session wg dyrektyw sesji.
