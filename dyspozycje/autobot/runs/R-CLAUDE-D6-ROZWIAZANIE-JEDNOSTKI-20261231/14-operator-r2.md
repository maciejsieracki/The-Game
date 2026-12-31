STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ROZWIAZANIE-JEDNOSTKI-20261231 (pozycja 77 D6)
GOAL: Gracz rozwiązuje własną jednostkę komendą mostu; ludzie wracają do puli państwa, Pieniądz nie wraca (web `disbandPlayerUnit`, gra/src/main.ts:7327-7392 @ 07d2fbd72). Runda 2: naprawa ustaleń 1, 3, 4, 5, 7 i 8 z 13-final-control-r1.md; ustalenia 2 i 6 nie są zmienione w kodzie (decyzja właściciela / orkiestratora). Zakres zwrotu surowców (100% stockPaid) pozostaje otwartą decyzją właściciela (ustalenie 1).
ZMIANY/COMMIT: commit kodu i dispatchu 616cb96337 (gałąź claude-wip/d6-rozwiazanie, baza e8ef8e5241). Raport 14 jest w osobnym commicie na końcu gałęzi (HEAD). Pliki (git add konkretnych plików, bez git add -A):
  - dyspozycje/autobot/runs/R-CLAUDE-D6-ROZWIAZANIE-JEDNOSTKI-20261231/00-dispatch.md: usunięte fałszywe odwołanie „poz. 107”. Zapis luki stockPaid: w repo nie ma wpisu (ZADANIA-DZIALOW.md poz. 107 to BRAMKI-OPISY-NIEAKTUALNE). Wpis (zależność od D6-29) zapisuje orkiestrator, bo plik jest poza allowlistą.
  - rust-port/engine/src/domain/unit_disband/mod.rs: guard bitwy oblężenia przeniesiony do `refuse_during_siege_battle(Option<&ActiveSiegeBattle>)`; test `disband_refused_during_siege_battle_leaves_state_unchanged` przeniesiony tu z playable.rs wraz z fixturą (`storm_game`, `add_unit`, `CITY`), nazwa i komunikaty po angielsku; dopisek `i18n-allow` przy danych gry (nazwy frakcji, miasta, typ jednostki).
  - rust-port/engine/src/domain/playable.rs: `PlayableGame::disband_unit` wywołuje `refuse_during_siege_battle(self.siege_battle.as_ref())` i `disband_player_unit`; usunięty test (przeniesiony). Reszta pliku bez zmian.
  - rust-port/engine/src/bridge.rs: `MockEngineAdapter::from_game(PlayableGame)` (odpowiednik `CivEngineAdapter::from_game`, potrzebny do testu na mocku z cudzą jednostką).
  - rust-port/engine/tests/p6_rozwiazanie_disband.rs: nowy test `bridge_adapters_refuse_a_foreign_unit_and_keep_the_state`: EngineCommand::DisbandUnit { unit_id: 9001 } (cudza jednostka) na CivEngineAdapter i MockEngineAdapter; oba zwracają ten sam błąd `unit 9001 is not owned by the human player` (UnitNotOwned), stan bez zmian.
  Poza allowlistą tej rundy nic nie zmieniono: gra/, WERSJE.md, client/src, mapgen, renderer, render_frame, workflow/ZADANIA-DZIALOW.md nietknięte. Niezacommitowane pliki w worktree (dispatch.md, zad.md, rs-kinds.txt, ts-kinds.txt, tt-kinds.txt, 13-final-control-r1.md) to wejście FC lub robocze pliki poprzednich etapów; nie są częścią tego commita.

POMIAR PRZED / PO (ustalenia FC):
  - ustalenie 1 (fałszywe „poz. 107”): PRZED dopisek twierdził, że luka jest w rejestrze jako poz. 107; PO odwołanie usunięte, opisana rzeczywista sytuacja i właściciel wpisu (orkiestrator).
  - ustalenie 2 (guard bitwy oblężenia): kod bez zmian zachowania; test i dokumentacja odchylenia przeniesione do unit_disband. Decyzja właściciela: utrzymać guard albo obsłużyć stan bitwy. NIE ROZSTRZYGNIĘTO.
  - ustalenie 3 (allowlista, guard i test w playable.rs): PRZED guard i test w playable.rs; PO guard i test w domain/unit_disband/mod.rs, playable.rs ma wywołania i jedno wywołanie guardu. Dwa elementy nadal poza literą allowlisty: domain/mod.rs (+1 linia `pub mod unit_disband;`) i tests/bridge_contract.rs (COMMAND_KINDS 39->40). Bez nich kontrakt i moduł się nie kompilują; decyzja orkiestratora (akceptacja odchylenia albo poszerzenie allowlisty).
  - ustalenie 4 (i18n): PRZED nazwa testu i literały w playable.rs:5158-5165 po polsku, gate 0 błędów / 10 ostrzeżeń; PO nazwa i komunikaty po angielsku, gate 0 trafień / 6 ostrzeżeń. Te 6 to token ID tematu „JEDNOSTK” w komentarzach (pełne ID wymagane przez proces, zostawione świadomie).
  - ustalenie 5 (test cudzej jednostki przez komendę mostu): PRZED tylko czysta funkcja disband_player_unit; PO test przez EngineCommand::DisbandUnit na obu adapterach.
  - ustalenie 6 (rozbieżność unii TS 27 vs Rust 40): ODDANE do rejestru orkiestratora, nie zmieniano. Brakujące rodzaje po stronie TS (13, istniały przed tematem): build_improvement, clear_selection, dequeue_research_target, enqueue_city_production, enqueue_research_target, get_human_research, get_new_game_catalog, promote_city_production, remove_city_production, reorder_research_plan, set_city_production_paused, set_research_target, undo_improvement. Nazwa `_TwentySevenKinds` zgodna z liczbą; `RUST_COMMAND_KINDS` nadal ręczna lista, nie porównywana mechanicznie z Rust (nit, nie ruszano).
  - ustalenie 7 (pusty wiersz w 00-dispatch.md): nie dotyczy (zweryfikowane w rundzie 1 i nadal czysto: `git diff --check` rc=0).
  - ustalenie 8 (bramki po poprawkach): wszystkie wykonane w tej rundzie, wyniki poniżej.

TESTY (na 616cb96337, CARGO_TARGET_DIR prywatny, CARGO_INCREMENTAL=0, CARGO_PROFILE_*_DEBUG=0, cargo +1.100.1):
  - `cargo test --locked --test suite_g09 p6_rozwiazanie_disband::`: 43 passed, 0 failed (w tym nowy test mostu z cudzą jednostką).
  - `cargo test --locked --lib unit_disband`: 4 passed, 0 failed (w tym przeniesiony test bitwy oblężenia).
  - `cargo test --locked --test bridge_contract`: 66 passed, 0 failed.
  - `cargo test --locked --no-fail-fast` (rust-port/engine, pełny bieg): EXIT 0, 6032 passed, 0 failed (suma 53 wyników `test result`).
  - `cargo clippy --locked -p civ-engine --all-targets -- -D warnings`: EXIT 0.
  - `cargo fmt --all -- --check` (engine): rc=0.
  - `python3 rust-port/engine/tests/suites/generate.py --check`: OK, rc=0.
  - `npm ci` w src-tauri/frontend-v2 (worktree tematu) i `npm run typecheck`: rc=0. Typecheck był w rundzie 1 nieuruchomiony; teraz zielony.
  - `cargo test --locked --no-fail-fast` w rust-port/client: EXIT 0, 293 passed, 0 failed (testy klienta; w rundzie 1 nie sprawdzone).
  - `node tools/i18n/check-new-code-en.mjs --base 1e338101cb`: 0 trafień, 6 ostrzeżeń (token ID), exit 0.
  - `git diff --check 1e338101cb HEAD`: rc=0.
  - `node tools/bramki-przed-push.mjs --base 1e338101cb` (wariant bez --pelne): EXIT 0. Zielone: git-diff-check, i18n-kod-en, bridge-contract-engine, bridge-contract-listy-komend, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, engine-inputs-clippy. Testy node frontu tylko z --pelne (nie uruchamiano: zmiany nie dotyczą frontu w tej rundzie, poza typetestem sprawdzonym typecheckiem).
  - Uwaga: pełne `bramki-przed-push --pelne` nie uruchomiono; `cargo test` klienta i engine to odpowiedniki z punktów powyżej.
  - Po bramkach usunięto katalog CARGO_TARGET_DIR (.target). Pozostały 1.6 GB to node_modules frontendu w worktree tematu (zainstalowane npm ci).
  - Nie zaliczono jako zielone: nic poza powyższym.

BLOKADY / LUKI (K1, każda jawna):
  L1 Zwrot surowców (web disbandStockRefundCredit, main.ts:7341-7346): NIE ODWZOROWANY, zwrot = 0. Port nie zapisuje stockPaid per jednostka (ai_turn_purchase.rs:26 „not ported”). Pełne 100% wymaga zapisu stockPaid przy werbunku (D6-29) i pola w playable.rs. DECYZJA WŁAŚCICIELA: zakres GOAL (rozszerzyć temat o stockPaid, czy jawnie zawęzić GOAL do częściowego). Wpis w rejestrze: orkiestrator.
  L2 Garnizon (syncGarnizonForCity, main.ts:7361): brak modelu garnizonu w stanie portu.
  L3 Koniec oblężenia: web czyta też siegeBesiegerByCity; port czyta tylko oblegajacy_owner_id.
  L4 Komunikaty i odświeżenia UI (showHintMessage, refreshD1bHud, syncUnitsRender, refreshFog): poza silnikiem.
  L5 Guard bitwy oblężenia (`refuse_during_siege_battle`): odchylenie od webu (SiegeBattleInProgress). DECYZJA WŁAŚCICIELA: utrzymać odstępstwo albo obsłużyć stan bitwy przy usuwaniu jednostki.
  L6 Poza literą allowlisty (orkiestrator): domain/mod.rs (+1 linia), tests/bridge_contract.rs (COMMAND_KINDS 39->40). Dodatkowo bridge.rs: MockEngineAdapter::from_game (w allowliście, bo bridge.rs jest na liście).
  L7 Rejestr (orkiestrator): wpis luki stockPaid (zależność od D6-29) i wpis rozbieżności unii TS (13 braków sprzed tematu), oba poza allowlistą tego tematu.

RUNDY: 2/10
NASTĘPNY KROK: Evaluator (ocena commita 616cb96337 i raportu 14), potem Final Control. Przed integracją: decyzje właściciela dla L1 (zakres stockPaid) i L5 (guard bitwy); decyzja orkiestratora dla L6 i L7.
DEPLOY/PUSH: NIE WYKONANO
