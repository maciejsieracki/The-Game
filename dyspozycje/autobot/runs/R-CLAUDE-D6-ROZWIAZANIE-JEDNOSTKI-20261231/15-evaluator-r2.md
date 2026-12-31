STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ROZWIAZANIE-JEDNOSTKI-20261231 (pozycja 77 D6)
GOAL: Ocena commita 7775d456c61a6f54607a3fc79b23bab55d0d68b6 (gałąź claude-wip/d6-rozwiazanie, baza 1e338101cb), runda 2, względem dispatchu, kryteriów K1-K4 i dopisków rundy 1. Pin web 07d2fbd72. GOAL tematu (rozwiązanie jednostki, ludzie wracają do puli, Pieniądz nie wraca) jest spełniony CZĘŚCIOWO: zwrot 100% surowców werbunku nie jest zaimplementowany (ustalenie 1). Tematu nie wolno zamknąć jako pełnego bez decyzji właściciela.
ZMIANY/COMMIT: Ocena bez zmian w kodzie i bez commitów. Zakres diffu 1e338101cb..7775d456c6: 18 plików, 876 dodanych / 13 usuniętych linii. Allowlista: rust-port/engine/src/bridge.rs, domain/mod.rs (+1), domain/playable.rs (metoda disband_unit + wywołanie guardu), domain/unit_disband/mod.rs (nowy), tests/p6_rozwiazanie_disband.rs (nowy), tests/bridge_contract.rs (COMMAND_KINDS 39->40), tests/suites/{README.md,g09-g12.rs} (przesunięcia generatora), src-tauri/frontend-v2/src/controller/bridgeTypes.ts i bridgeTypes.typetest.ts, dyspozycje/.../runs/** . Poza literą allowlisty: domain/mod.rs i tests/bridge_contract.rs (zgłoszone i przyjęte przez Operatora), domain/playable.rs zawiera logikę (guard), a allowlista mówi „tylko wywołania”. Brak zmian w gra/, WERSJE.md, client/src, mapgen, renderer, render_frame, DTO klatki.
TESTY (mierzone przeze mnie w świeżym worktree --detach 7775d456c6, CARGO_TARGET_DIR prywatny, cargo +1.100.1, CARGO_INCREMENTAL=0, CARGO_PROFILE_*_DEBUG=0, CARGO_BUILD_JOBS=2; worktree i target usunięte po bramkach):
  - cargo test --locked --test p6_rozwiazanie_disband (oraz suite_g09 z filtrem disband): 43 passed, 0 failed (w tym 11 testów tematu).
  - cargo test --locked --test suite_g09 (pełna grupa): 447 passed, 0 failed.
  - cargo test --locked --lib unit_disband: 4 passed, 0 failed.
  - cargo test --locked --test bridge_contract: 66 passed, 0 failed.
  - cargo clippy --locked --all-targets -- -D warnings (rust-port/engine): EXIT 0.
  - cargo fmt --check (rust-port/engine): rc=0.
  - git diff --check 1e338101cb HEAD: rc=0.
  - python3 -I rust-port/engine/tests/suites/generate.py --check: OK.
  - node tools/i18n/check-new-code-en.mjs --base 1e338101cb: 0 blokujących trafień, 6 ostrzeżeń (pełne ID tematu „JEDNOSTK” w komentarzach), exit 0.
  - NIE SPRAWDZONO przeze mnie: pełny cargo test engine (Operator raportuje 6032 passed), cargo test rust-port/client (Operator raportuje 293 passed), npm ci i typecheck frontu (Operator raportuje rc=0 na 616cb96337, nie powtarzałem), node tools/bramki-przed-push.mjs (wariant bez --pelne, Operator raportuje EXIT 0), testy node frontu --pelne.
BLOKADY: brak blokad technicznych. Dwie rozstrzygnięcia właściciela (punkty 1 i 2) pozostają otwarte i blokują READY_FOR_DEPLOY, ale nie są błędami kodu.
RUNDY: 2/10
NASTĘPNY KROK: Operator (runda 3) usuwa nits 3-5 poniżej i aktualizuje raport 14 (wpisuje wynik decyzji właściciela dla punktów 1 i 2 albo zawęża GOAL i status); potem Evaluator i Final Control. Decyzje właściciela (punkty 1 i 2) i decyzje orkiestratora (allowlista, rejestr luk) przed integracją.
DEPLOY/PUSH: NIE WYKONANO

ZWERYFIKOWANE POPRAWKI Z RUNDY 1:
  - R1 ustalenie 1 (zakres GOAL, zwrot surowców): NIE ZAMKNIĘTE. Raport 14 nadal wpisuje zakres częściowy jako „otwartą decyzję właściciela”. Patrz punkt 1.
  - R1 ustalenie 2 (guard bitwy oblężenia): udokumentowany w nagłówku unit_disband/mod.rs jako odchylenie od webu, z testem odmowy. Decyzja właściciela nadal otwarta. Patrz punkt 2.
  - R1 ustalenie 3 (typetest, nazwa _TwentySixKinds): ZAMKNIĘTE. Nazwa zmieniona na _TwentySevenKinds, liczba 27. Rozbieżność unii TS (27) z enum Rust (40) jest znana, przekazana orkiestratorowi (13 brakujących rodzajów sprzed tematu), nie jest regresją.
  - R1 ustalenie 4 (i18n, nazwy testów i literały): ZAMKNIĘTE dla blokującej części (0 trafień). Pozostałe 6 ostrzeżeń to pełne ID tematu, świadomie zostawione.
  - R1 ustalenie 5 (allowlista): przyjęte jako odchylenie do akceptacji orkiestratora, bez zmian kodu.
  - R1 ustalenie 6 (pusty wiersz w 00-dispatch.md): ZAMKNIĘTE, git diff --check rc=0.

ZGODNOŚĆ Z KRYTERIAMI (mój pomiar):
  - K1 (tabela webu z liniami, każdy skutek odwzorowany albo jawna luka): spełnione z jawnymi lukami w nagłówku unit_disband/mod.rs (stockPaid, garnizon, besiegerByCity, UI, guard bitwy). Zastrzeżenie: luka stockPaid zmienia wynik GOAL (punkt 1). Numery linii webu w nagłówku mają drobną nieścisłość (punkt 5).
  - K2 (test przez komendę mostu; cudza lub nieistniejąca jednostka = odmowa z kodem, stan bez zmian): spełnione. Testy bridge_adapters_refuse_a_foreign_unit_and_keep_the_state (stan bez zmian na obu adapterach) i bridge_adapters_share_the_disband_contract (kody błędów zgodne). Zastrzeżenie: guard bitwy oblężenia (punkt 2) i słaby test stanu dla nieistniejącej jednostki (punkt 4).
  - K3 (zapis i odczyt po rozwiązaniu daje ten sam stan): spełnione, test disbanded_state_survives_a_save_and_load_round_trip (zielony).
  - K4 (bridge_contract i typy frontu zgodne): bridge_contract zielony (66). Typetest zgodny z liczbą 27, ale nie porównuje się mechanicznie z Rust (40 wariantów, luka sprzed tematu). Typecheck frontu nie był uruchomiony przeze mnie.

ZNALEZIONE USTALENIA (plik:linia, oczekiwana poprawka):

1. [GOAL, defenseNeeded] rust-port/engine/src/domain/unit_disband/mod.rs:1-20 (nagłówek, pozycja „stock refund”) oraz 14-operator-r2.md (pole GOAL): web disbandPlayerUnit zwraca 100% surowców zużytych przy werbunku (disbandStockRefundCredit, gra/src/main.ts ok. 7341-7346 @ 07d2fbd72). Port tego nie robi, bo nie zapisuje stockPaid przy werbunku (ai_turn_purchase.rs:25-26 „not ported”). Zwrot = 0. GOAL tematu zawiera 100% surowców, więc GOAL nie jest spełniony. Raport r2 pisze to jako „otwartą decyzję właściciela”, ale nadal ma status PASS-WITH-NOTES bez wyraźnego ograniczenia zakresu. Oczekiwana poprawka: przed Final Control właściciel rozstrzyga jedno z dwóch: (a) rozszerzyć temat o zapis stockPaid przy werbunku (wymaga zmian poza allowlistą, w D6-29), albo (b) jawnie zawęzić GOAL i status tematu do częściowego, z pozycją w rejestrze orkiestratora. Do tego czasu raport nie może pisać „GOAL spełniony”.

2. [zgodność z webem, defenseNeeded] rust-port/engine/src/domain/playable.rs:2307-2312 (metoda PlayableGame::disband_unit wywołuje refuse_during_siege_battle): web disbandPlayerUnit (main.ts:7327-7388 @ 07d2fbd72) nie ma takiego warunku, więc w porcie rozwiązanie w trakcie bitwy oblężenia zwraca SiegeBattleInProgress, a web wykonuje skutki. Odchylenie jest udokumentowane w nagłówku unit_disband/mod.rs i ma test (disband_refused_during_siege_battle_leaves_state_unchanged), więc nie jest ukryte. Brakuje decyzji właściciela. Oczekiwana poprawka: właściciel wybiera (a) utrzymać guard jako świadome odchylenie (dopisać do rejestru odchyleń), albo (b) usunąć guard i obsłużyć stan bitwy (ActiveSiegeBattle) przy usuwaniu jednostki. Wybór zapisać w raporcie 14.

3. [code-language, nit] rust-port/engine/src/domain/unit_disband/mod.rs:124, 127, 134 oraz rust-port/engine/src/domain/unit_disband/mod.rs:263, 264 (w module testów): nowe identyfikatory `epoka` to polskie słowo bez diakrytyków. Dispatch wymaga angielskich identyfikatorów w nowych liniach. Checker i18n-kod-en tego nie wykrywa, bo szuka tylko polskich liter. Oczekiwana poprawka: zmienić na `epoch` (lub `era`), bez zmiany działania. Dodatkowo linia 264 `unit_manpower_cost_for_type(Some("Wojownik"), ...)` ma dane gry bez dopisku `i18n-allow`, podczas gdy inne fixtury go mają. Oczekiwana poprawka: dopisać `// i18n-allow: fixture data from the game catalogue` albo użyć stałej.

4. [test-coverage, nit] rust-port/engine/tests/p6_rozwiazanie_disband.rs (funkcja bridge_adapters_share_the_disband_contract, ok. linie 183-184 w pliku): `let civ_before = civ.state().clone(); assert_eq!(civ.state(), &civ_before);` jest tautologiczne, bo migawka powstaje PO nieudanym execute. Asercja nie sprawdza, że stan nieistniejącej jednostki nie zmienił się na CivEngineAdapter. Oczekiwana poprawka: wykonać migawkę przed `civ.execute(unknown...)` i porównać po wywołaniu. Stan bez zmian dla cudzej jednostki na obu adapterach pokrywa już test bridge_adapters_refuse_a_foreign_unit_and_keep_the_state, więc luka dotyczy tylko nieistniejącej jednostki na poziomie mostu.

5. [dokumentacja, nit] rust-port/engine/src/domain/unit_disband/mod.rs:1-2, rust-port/engine/src/domain/playable.rs:2305 i rust-port/engine/tests/p6_rozwiazanie_disband.rs:2-3: zakres funkcji webu podano jako `main.ts:7327-7392`. Funkcja `disbandPlayerUnit` kończy się na linii 7388 (przy pinie 07d2fbd72). Oczekiwana poprawka: zmienić zakres na 7327-7388 we wszystkich trzech miejscach.

Uwagi nieblokujące (bez poprawki w tym temacie):
  - Allowlista: domain/mod.rs (+1 linia) i tests/bridge_contract.rs (COMMAND_KINDS 39->40) są poza literą allowlisty. Operator to zgłosił, a Evaluator r1 uznał to za konieczne do kompilacji. Decyzja orkiestratora przy integracji (akceptacja albo poszerzenie allowlisty).
  - Rejestr: wpis luki stockPaid (zależność od D6-29) i rozbieżności unii TS sprzed tematu zapisuje orkiestrator, bo pliki są poza allowlistą tematu.
  - Commit 7775d456c6 zawiera tylko raport 14 (51 linii), kod i dispatch pochodzą z 616cb96337 i są w tej samej gałęzi.
