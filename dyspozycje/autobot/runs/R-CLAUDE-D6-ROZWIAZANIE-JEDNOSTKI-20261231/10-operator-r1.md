STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ROZWIAZANIE-JEDNOSTKI-20261231 (pozycja 77 D6)
GOAL: Gracz rozwiązuje własną jednostkę komendą mostu; ludzie wracają do puli imperium, Pieniądz nie wraca (web gra/src/main.ts:7327-7392, pin 07d2fbd72). Zwrot 100% surowców werbunku: patrz luka L1 (K1 dopuszcza jawną lukę).
ZMIANY/COMMIT: worktree /tmp/claude-0/s/681008379446/scratchpad/d6-rozwiazanie, gałąź claude-wip/d6-rozwiazanie, commit tematu (SHA w polu commit wyniku). Baza 1e338101cb, poprzedni HEAD f15622cce9.
  Pliki (allowlista tematu, git add konkretnych plików):
  - rust-port/engine/src/domain/unit_disband/mod.rs (NOWY moduł: disband_player_unit, zwrot manpower, usunięcie, koniec oblężenia, testy modułowe)
  - rust-port/engine/src/domain/mod.rs (+1 linia `pub mod unit_disband;`; PONAD allowlistę: rejestracja nowego modułu jest konieczna)
  - rust-port/engine/src/domain/playable.rs (+ metoda PlayableGame::disband_unit: ensure_no_siege_battle + wywołanie)
  - rust-port/engine/src/bridge.rs (wariant EngineCommand::DisbandUnit { unit_id } = wire "disband_unit"; ramiona w CivEngineAdapter i w mocku)
  - rust-port/engine/tests/p6_rozwiazanie_disband.rs (NOWY: 7 testów integracyjnych)
  - rust-port/engine/tests/suites/g09.rs, g10.rs, g11.rs, g12.rs, README.md (wyłącznie generate.py; test w grupie g09; Cargo.toml bez zmian)
  - rust-port/engine/tests/bridge_contract.rs (PONAD allowlistę: COMMAND_KINDS 39->40, command_index, every_command; bez tego kontrakt nie kompiluje się po dodaniu wariantu)
  - src-tauri/frontend-v2/src/controller/bridgeTypes.ts (+ wariant { kind: 'disband_unit'; unit_id })
  - src-tauri/frontend-v2/src/controller/bridgeTypes.typetest.ts (RUST_COMMAND_KINDS +disband_unit, licznik 26->27, próbka COMMAND_FIXTURES)
  - dyspozycje/autobot/runs/R-CLAUDE-D6-ROZWIAZANIE-JEDNOSTKI-20261231/10-operator-r1.md (ten raport)
  Brak zmian w gra/, WERSJE.md, client/src, mapgen, renderer.

POMIAR PRZED / PO:
  PRZED (HEAD f15622cce9): EngineCommand = 39 wariantów (COMMAND_KINDS [39]), brak komendy rozwiązania jednostki, port nie ma `disband` (grep: 0 trafień). Pełny bieg testów engine przed zmianą NIE był wykonany osobno (koszt ~30 min na współdzielonej maszynie); pomiar jest statyczny.
  PO: EngineCommand = 40 wariantów; disband_unit w kontrakcie i w TS. Dodane testy: 7 integracyjnych + 3 modułowe.

TESTY:
  - cargo +1.100.1 fmt -- --check (engine): czysto.
  - python3 tests/suites/generate.py --check: OK (grupy i Cargo.toml zgodne).
  - cargo +1.100.1 test --locked --test suite_g09 p6_rozwiazanie_disband:: : 42 passed, 0 failed (zawiera 7 testów tematu i testy bridge włączone przez #[path]).
  - cargo +1.100.1 test --locked --lib unit_disband: 3 passed (zwrot manpower = unit_manpower_cost_for_type ograniczony capem miasta; koniec oblężenia gdy brak sąsiada; oblężenie trwa gdy sąsiad obleganego jest przy mieście).
  - cargo +1.100.1 test --locked --no-fail-fast (engine, pełny bieg): EXIT 0, 6030 testów "ok", 0 FAILED (log: /tmp/claude-0/s/681008379446/scratchpad/d6-rozwiazanie-fulltest2.log).
  - cargo +1.100.1 clippy --locked --all-targets -- -D warnings (engine): EXIT 0.
  - cargo +1.100.1 test --locked --no-fail-fast w rust-port/client: EXIT 0, lib 69 passed, 0 failed.
  - git diff --check: czysto.
  - tools/i18n/check-new-code-en.mjs --base 1e338101cb (na commitach tematu): 0 blokujących trafień; 516 dodanych linii w 12 plikach; 6 ostrzeżeń nieblokujących: token "JEDNOSTK" w pełnym ID tematu R-CLAUDE-D6-ROZWIAZANIE-JEDNOSTKI-20261231 w komentarzach (ID zostawiono, bo pełne ID jest wymagane przez proces).
  - NIE SPRAWDZONO: typecheck frontu (tsc) i harness frontu (bramki-przed-push --pelne): node_modules w src-tauri/frontend-v2 nie są zainstalowane (npm ci nie uruchomiono). Typetest był już nieaktualny przed zmianą (lista RUST_COMMAND_KINDS 26 pozycji vs 40 wariantów Rust; union TS 30 pozycji), więc jego zielony wynik nie był osiągalny bez osobnego remontu.
  - NIE SPRAWDZONO: pełny bramki-przed-push --base 1e338101cb (wymaga npm ci i pinów; uruchomić przed push).

BLOKADY / LUKI (K1, każda jawna):
  L1 Zwrot surowców (web disbandStockRefundCredit, main.ts:7341-7346, building-stock-cost.ts:460): NIE ODWZOROWANY. Port nie zapisuje stockPaid per jednostka (ai_turn_purchase.rs: "stockPaid ... is not ported"); PlayableUnit i PlayableReplaceUnit nie mają pola. Bez śladu zwrot = 0, co jest też wynikiem webu dla jednostki bez stockPaid. Pełne 100% surowców wymaga zapisu stockPaid przy werbunku (D6-29 PRODUKCJA-REKRUTACJA-GRACZA, w toku) i pola w playable.rs, poza tą allowlistą.
  L2 Garnizon (web syncGarnizonForCity, main.ts:7359): brak modelu garnizonu w stanie portu; nie odwzorowane.
  L3 Koniec oblężenia: web czyta także siegeBesiegerByCity (surowe war.opaque); port czyta tylko PlayableCitySiege.oblegajacy_owner_id. Gdy pole jest puste, port kończy oblężenie, web mógłby je utrzymać. Luka wąska, dotyczy oblężeń bez zapisanego właściciela.
  L4 Komunikaty UI (showHintMessage, refreshD1bHud, forceVisibleUnitId, syncUnitsRender, refreshFog) są poza silnikiem; nie dotyczą mostu. Status silnika nie jest ustawiany.
  L5 Dispatch wskazuje allowlistę "playable.rs (tylko wywołania)" i brak domain/mod.rs oraz bridge_contract.rs. Oba pliki zmieniono minimalnie (patrz ZMIANY); wymagają akceptacji orkiestratora przy integracji.
  Decyzja wymagana przez właściciela? Nie. Punkt L1 zależy od tematu D6-29 i jest opisany jako luka, nie jako decyzja.

RUNDY: 1/10
ODPOWIEDZI K1-K4:
  K1: tabela wyżej (ZMIANY i L1-L4): każdy skutek odwzorowany albo jawna luka. Spełnione.
  K2: komenda mostu zmienia stan jak web (usunięcie, manpower, plan i zaznaczenie, oblężenie); cudza jednostka = UnitNotOwned, nieistniejąca = UnitNotFound, stan bez zmian (testy foreign_unit_*, unknown_unit_*, bridge_adapters_share_the_disband_contract). Spełnione.
  K3: zapis i odczyt po rozwiązaniu daje ten sam stan (disbanded_state_survives_a_save_and_load_round_trip). Spełnione.
  K4: bridge_contract (40 wariantów, próbka every_command, wire shape) i typy TS (bridgeTypes.ts) zgodne; typecheck TS NIE SPRAWDZONO (patrz TESTY).
NASTĘPNY KROK: Evaluator (test i diff na commicie), potem Final Control. Przed integracją: typecheck frontu po npm ci, bramki-przed-push --base 1e338101cb. Decyzja o zakresie L1 po zakończeniu D6-29.
DEPLOY/PUSH: NIE WYKONANO
