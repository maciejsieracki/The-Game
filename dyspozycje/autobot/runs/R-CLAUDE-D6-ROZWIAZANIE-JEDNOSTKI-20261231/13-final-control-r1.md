STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ROZWIAZANIE-JEDNOSTKI-20261231 (pozycja 77 D6)
GOAL: Gracz rozwiązuje własną jednostkę komendą mostu; ludzie i 100% surowców werbunku wracają do puli państwa, bez zwrotu Pieniądza (web `disbandPlayerUnit`, gra/src/main.ts:7327-7392 @ 07d2fbd72).

ZMIANY/COMMIT: FC nie zmienia kodu. Mierzony stan e8ef8e5241c8978eaa27652b932b20a6eeede14c, worktree /tmp/claude-0/s/681008379446/scratchpad/fc-ZANIE-JEDNOSTKI-20261231-r1 (usunięty po raporcie). Merge-base z 1e338101cb = 1e338101cb3cf4db7485f31dfa80f4f684bed4e4. Zakres: 17 plików, 713+ / 13-.
Zgodność z allowlistą:
- rust-port/engine/src/bridge.rs: w allowliście.
- rust-port/engine/src/domain/unit_disband/mod.rs (nowy moduł): w allowliście.
- rust-port/engine/tests/p6_rozwiazanie_disband.rs: w allowliście.
- rust-port/engine/tests/suites/{README.md,g09-g12.rs}: wygenerowane generatorem, `generate.py --check` OK.
- src-tauri/frontend-v2/src/controller/bridgeTypes.ts oraz bridgeTypes.typetest.ts: w allowliście (nowa komenda).
- rust-port/engine/src/domain/mod.rs (+1 linia) i rust-port/engine/tests/bridge_contract.rs: POZA allowlistą litery; dopisek dopuszcza, ale to dział, nie orkiestrator.
- rust-port/engine/src/domain/playable.rs: POZA allowlistą litery („tylko wywołania”). Dodana jest logika: metoda `disband_unit`, guard `ensure_no_siege_battle` i test.
- gra/: brak zmian. Dispatch/runs: w allowliście.

TESTY (wszystkie na e8ef8e5241):
- `cargo +1.100.1 test --locked --no-fail-fast` w rust-port/engine: EXIT=0, 6031 passed, 0 failed. Testy tematu uruchomione: 7 z p6_rozwiazanie_disband (own_unit_is_removed..., foreign_unit_is_refused..., unknown_unit_is_refused..., disband_clears_selection..., disbanded_state_survives_a_save_and_load_round_trip, bridge_adapters_share_the_disband_contract, disband_command_wire_shape_is_snake_case), 3 z unit_disband::tests, 1 z playable siege_battle_exit_tests, bridge_contract w komplecie.
- `cargo +1.100.1 clippy --locked -p civ-engine --all-targets -- -D warnings`: EXIT=0.
- `cargo +1.100.1 fmt --all -- --check` (engine): rc=0.
- `git diff --check 1e338101cb..HEAD`: rc=0.
- `python3 tests/suites/generate.py --check`: OK.
- `tools/i18n/check-new-code-en.mjs --base 1e338101cb`: 0 błędów, 10 ostrzeżeń (patrz zarzut 4).
- src-tauri/frontend-v2: `npm ci` (własny worktree) i `npm run typecheck`: rc=0.
- NIE SPRAWDZONO w tej rundzie: testy klienta (rust-port/client, CI ok. 12 min) i `node tools/bramki-przed-push.mjs --base 1e338101cb`. Powód: maszyna współdzielona (load ok. 11 na 4 rdzeniach); sam pełny engine trwał około 1,5 godziny. Nie zgłaszam tego jako zielone.

BLOKADY: DO DECYZJI CZŁOWIEKA (zarzuty 1, 2, 5). Fałszywa teza w odpowiedzi na zarzut 1 (patrz niżej).

RUNDY: 1/10
NASTĘPNY KROK: runda 2, Operator (ta sama ID). Wymagane poprawki w punktach ustaleń poniżej; decyzje właściciela dla zarzutów 1, 2 i 5 przed zamknięciem tematu.
DEPLOY/PUSH: NIE WYKONANO

---------------------------------------------------------------
K1–K4 (pomiar na e8ef8e5241)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: tabela skutków webu, każdy skutek odwzorowany albo jawna luka | Odczyt main.ts:7327-7392 @ 07d2fbd72 i porównanie z doc-komentarzem unit_disband/mod.rs. Odwzorowane: sprawdzenie właściciela (UnitNotOwned), zwrot ludzi refundManpowerToEmpire (main.ts:7330-7336), splice jednostki, czyszczenie marszu i zaznaczenia, koniec oblężenia z sąsiadem (main.ts:7352-7359). Jawne luki w kodzie: zwrot surowców stockPaid (main.ts:7339-7344), garnizon syncGarnizonForCity (main.ts:7361), fallback siegeBesiegerByCity (main.ts:7356), UI (main.ts:7366-7380). Luka surowców ma WPIS W REJESTRZE błędny (patrz zarzut 1). | spełnione (luki jawne w kodzie); rejestracja luki niespełniona |
| K2: most, zmiana stanu jak web; cudza lub nieistniejąca = odmowa z kodem, stan bez zmian | `cargo test` 6031 passed. Nieistniejąca jednostka: bridge_adapters_share_the_disband_contract (civ i mock, UnitNotFound, komunikat „unit 999999 does not exist”, stan bez zmian). Zmiana stanu: own_unit_is_removed_and_the_rest_of_the_state_is_kept, disband_returns_the_unit_manpower_cost_capped_by_city_room. Cudza jednostka: testowana WYŁĄCZNIE przez czystą funkcję `disband_player_unit` (foreign_unit_is_refused_and_the_state_is_unchanged), NIE przez komendę mostu. Odmowa w bitwie oblężenia (guard, poza webem): rozwiazanie_w_trakcie_bitwy... przechodzi. | częściowo spełnione (brak testu cudzej jednostki przez most); guard rozbieżny od webu |
| K3: zapis i odczyt po rozwiązaniu daje ten sam stan | disbanded_state_survives_a_save_and_load_round_trip: ok, assert_eq!(restored, saved). | spełnione |
| K4: bridge_contract i typy frontu zgodne | `cargo test --test bridge_contract` przechodzi (COMMAND_KINDS 40, w tym disband_unit). bridgeTypes.ts: 27 rodzajów w unii, typecheck rc=0. Dla nowej komendy zgodne. Dla całości: 13 komend Rust nie ma w unii TS (build_improvement, clear_selection, dequeue_research_target, enqueue_city_production, enqueue_research_target, get_human_research, get_new_game_catalog, promote_city_production, remove_city_production, reorder_research_plan, set_city_production_paused, set_research_target, undo_improvement). Stan sprzed tematu: 26 w TS, 39 w Rust. | spełnione dla komendy tematu; niespełnione w całości (braki sprzed tematu) |

Kryteria nie dające się zmierzyć w tej rundzie: zgodność z bramką klienta i `bramki-przed-push` (patrz TESTY, NIE SPRAWDZONO).

---------------------------------------------------------------
ZARZUTY (numer = numer zarzutu)

1. DO DECYZJI CZŁOWIEKA (+ NAPRAW wpisu rejestru).
   Port nie zapisuje `stockPaid` ani przy werbunku gracza, ani przy zakupie AI (ai_turn_purchase.rs:26, unit_disband/mod.rs:15-17). Web zapisuje stockPaid przy werbunku (main.ts:8127, 18262, 39855) i zwraca 100% przez disbandStockRefundCredit (main.ts:7344). Zasada „WEB ROZSTRZYGA” wymaga zwrotu jak w webie. Dopisek dział-owy zawęził GOAL do „częściowego”; to nie jest decyzja właściciela. Sam fix wymaga kodu rekrutacji gracza (zależy od otwartego D6-29) i wykracza poza allowlistę.
   FAŁSZYWA TEZA: odpowiedź twierdzi „przeniesiona do rejestru D6 jako poz. 107”. W claude-wip/d6-rozwiazanie:dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md poz. 107 to „BRAMKI-OPISY-NIEAKTUALNE”. W repo nie ma żadnego wpisu o stockPaid ani zwrocie surowców. Wpis „D6-107 ROZWIAZANIE-ZWROT-SUROWCOW” istnieje tylko w liście zadań sesji, poza repo, więc nie może być dowodem.

2. DO DECYZJI CZŁOWIEKA.
   Guard `ensure_no_siege_battle` w PlayableGame::disband_unit odrzuca rozwiązanie w trakcie bitwy oblężenia (playable.rs:2312-2316). Web nie ma takiego guardu (main.ts:7327-7392). Zasada „WEB ROZSTRZYGA” nie pozwala na taką rozbieżność bez decyzji. Udokumentowane i przetestowane, ale to świadome odstępstwo od webu. Właściciel wybiera: utrzymać odstępstwo albo obsłużyć stan bitwy (anchor_unit_id, rostery) przy usuwaniu jednostki.

3. ODDAL (dla tematu; braki sprzed tematu zapisać w rejestrze).
   Potwierdzone: unia TS ma 27 rodzajów, Rust 40 (base: 26 vs 39). Nowa komenda zsynchronizowana, alias przemianowany, typecheck rc=0. 13 braków istniało przed tematem i nie jest w allowliście do ich usunięcia. Uwaga: nazwa `_KindsMatchRust` sugeruje mechaniczne porównanie z Rust, a lista RUST_COMMAND_KINDS jest wpisana ręcznie (nit).

4. NAPRAW.
   Gate i18n: 0 błędów, 10 ostrzeżeń. Ostrzeżenia z pełnego ID są dopuszczone. Nie są dopuszczone: nazwa testu `rozwiazanie_w_trakcie_bitwy_oblezenia_odmowa_bez_zmiany_stanu` (playable.rs:5158), polskie literały „bitwa aktywna” i „rozwiazanie w bitwie jest odrzucone” (playable.rs:5161, 5165). Zamienić na angielskie identyfikatory i komunikaty albo dodać `i18n-allow: <powód>`. Zmiana nie zmienia działania.

5. DO DECYZJI CZŁOWIEKA (orkiestrator).
   Poza literą allowlisty: domain/mod.rs (+1 linia), tests/bridge_contract.rs, playable.rs z logiką (metoda, guard, test) przy zapisie „tylko wywołania”. Dział sam dopisał pozycje do allowlisty w dopisku. Rozszerzenie allowlisty wymaga orkiestratora. Alternatywa: przenieść guard i test do domain/unit_disband/mod.rs, zostawiając w playable.rs jedno wywołanie.

6. NAPRAW (usunięte, zweryfikowane).
   Nie ma podwójnego pustego wiersza ani pustego wiersza tabeli w 00-dispatch.md. Pozostałe puste wiersze to separatory sekcji.

NOWE USTALENIE FC
7. NAPRAW (poziom: nit). Test cudzej jednostki musi iść przez komendę mostu (reguła dispatchu: „Test musi iść przez komendę mostu”). Dodać w p6_rozwiazanie_disband.rs test `EngineCommand::DisbandUnit` z cudzą jednostką na CivEngineAdapter i MockEngineAdapter: odmowa UnitNotOwned, stan bez zmian.

---------------------------------------------------------------
UZASADNIENIE WERDYKTU
FAIL, ponieważ odpowiedź na zarzut 1 zawiera fałszywą tezę (poz. 107 rejestru nie dotyczy luki). Kod tematu przechodzi testy, clippy, fmt, typecheck i generator. K1-K3 spełnione z zastrzeżeniem rejestracji luki, K4 dla nowej komendy spełnione.

findings dla runy 2 (Operator, ta sama ID):
1. Usunąć fałszywe odwołanie „poz. 107” albo dopisać prawdziwy wpis do ZADANIA-DZIALOW.md z opisem luki stockPaid (w tym zależność od D6-29). Decyzja właściciela o zakresie zwrotu surowców (zarzut 1).
2. Decyzja właściciela: utrzymać guard bitwy oblężenia (odstępstwo od webu) czy obsłużyć stan bitwy (zarzut 2).
3. Przenieść logikę guardu i jego test z playable.rs do domain/unit_disband/mod.rs albo dostać zgodę orkiestratora na allowlistę (zarzut 5).
4. Przetłumaczyć polską nazwę testu i literały w playable.rs:5158-5165 na angielski albo dodać i18n-allow (zarzut 4).
5. Dodać test cudzej jednostki przez komendę mostu, dla obu adapterów (K2).
6. Po poprawkach powtórzyć: cargo test engine, clippy -D warnings, fmt, generate --check, typecheck, testy klienta i bramki-przed-push (NIE SPRAWDZONO w tej rundzie).
