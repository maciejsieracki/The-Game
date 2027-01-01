STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ZAKLADANIE-MIAST-20261231 (D6-115)
GOAL: Obrona rundy 3 wobec zarzutow Evaluatora (19-evaluator-r3.md): zarzut 1 (krag startu przed pierwszym miastem w found_city, web validateFirstPlayerCityPlacement), zarzut 2 (asercja kotwicy w found_city_keeps_exploration), zarzut 3 (pomiar kolejek rywali po found_first_city). Cel: poprawki z dowodem, bramki zielone, bez zmian poza allowlista.
ZMIANY/COMMIT: commit c5e6a5b0c6d665461476dbe96547e997be9a4d43 na claude-wip/d6-zakladanie (baza 8b36474c35). Pliki (git add konkretnych plikow):
  - rust-port/engine/src/domain/playable/found_city.rs (kolejnosc canFound -> validateFirstPlayerCityPlacement; kod first_city_start_reveal_denied; naglowek: luka found_first_city; komentarz o kolejkach z odwolaniem do testu)
  - rust-port/engine/tests/d6_zaklad_found_city.rs (asercja kotwicy po zepsuciu; 2 nowe testy; poprawka found_city_refuses_before_first_city)
  Raporty 18/19 i ten raport sa w worktree, nie w commicie (jak przy 10-14). Poza allowlista nic nie zmieniono (gra/, mapgen, render_frame, bridge.rs, bridgeTypes*, Cargo.toml bez zmian).

ODPOWIEDZI NA ZARZUTY:
1. PRZYJMUJE - zarzut trafny. Web main.ts:12928-12940: canFoundCity (base) -> validateFirstPlayerCityPlacement (first-player-city.ts:36-48: najpierw !baseOk zwraca powod bazy, potem awaiting && !inStartReveal -> FIRST_CITY_START_REVEAL_DENIED). Port poprzednio sprawdzal awaiting przed baza i zwracal first_city_missing. Poprawka w found_city.rs: blok "let awaiting = ...": base z check_can_found_player_city, potem StartRevealContext::can_found_player_city_at (src/domain/start_reveal.rs, ta sama funkcja co render_frame.rs:1377); odmowa kodem first_city_start_reveal_denied (tekst "Nie można założyć: poza oświetlonym obszarem startu"); dopiero potem `if awaiting` -> first_city_missing (port-specyficzne: pierwsze miasto idzie przez found_first_city). Naglowek found_city.rs (linie 10-22) opisuje to i zgłasza nowa luke: found_first_city (first_city.rs, funkcja found_first_city) NIE sprawdza kregu startu (grep "reveal|REVEAL" w first_city.rs: brak trafien), a web sprawdza go w tryFoundPlayerCityAt przez canFoundPlayerCityAt (main.ts:16452). FoundFirstCity zostaje jak dotad (poza zakresem K2); wpisane jako luka, nie naprawiane.
   Dowod testow: found_city_before_first_city_checks_start_reveal (PASS): heksy ladu poza kregiem (promien z fog_session().start_reveal_radius) daja first_city_start_reveal_denied z tekstem webowym; heks startu daje first_city_missing; stan bez zmian przy kazdej odmowie. found_city_refuses_before_first_city (PASS): heks startu -> first_city_missing, (5,5) -> sea (powod bazy wygrywa, jak web).
2. PRZYJMUJE - zarzut trafny. Stara asercja porownywala kotwice z ta sama wartoscia sprzed zalozenia, wiec nie dowodziła refresh. Poprawka w tests/d6_zaklad_found_city.rs: przed found_city kotwica jest celowo przesunieta (anchor.0 + 1000) z asercja assert_ne; po zalozeniu asercja wymaga przywrocenia do stanu po mutacji (refresh_start_anchor -> start_anchor_of = stolica), komunikat "kotwica odswiezona do stolicy po zalozeniu (refresh_start_anchor)". Wynik: found_city_keeps_exploration PASS (49/49 w suite_g10 d6_zaklad_found_city). Uwaga: nie wykonano mutacji (usuniecie refresh_start_anchor) jako osobnego dowodu; wniosek opiera sie na tym, ze wartosc startowa jest celowo zepsuta, wiec bez odswiezenia asercja padnie.
3. PRZYJMUJE - zarzut trafny (nit), zmierzone. Nowy test found_first_city_drains_rival_queues (PASS): po found_first_city (helper game_with_capital(3)) start_plan.spawn_cities pusty, pending_same_type_rivals == 0, pending_same_type_rival_owner_ids pusty; found_city dodaje dokladnie jedno miasto (cities.len() + 1) i nie zmienia kolejek. Komentarz w found_city.rs (ok. linia 202-205) odwoluje sie do tego testu. Zakres pomiaru: domyslna gra (StartGameParams::default()) z jednym poziomem trudnosci; inne trudnosci/plany klastrow nie byly mierzone.

TESTY:
  - cargo clippy --locked -j 2 --lib --tests -- -D warnings: EXIT 0.
  - cargo test --locked --test suite_g10 d6_zaklad_found_city: 49 passed, 0 failed. Po pierwszym przebiegu byly 2 FAILED, naprawione w tescie: found_city_refuses_before_first_city (5,5) to morze, wiec oczekiwanie zmienione na sea; found_first_city_drains_rival_queues nie mial puli Pracy (uzyto helpera game_with_capital). Trzeci przebieg: reveal-test z filtrem lądu (wczesniej pierwsze heksy poza kregiem byly morzem) - PASS.
  - cargo test --locked --test bridge_contract: 70 passed, 0 failed.
  - cargo test --locked --test suite_g06 found_city_can: 1 passed, 0 failed (can_found_city_matches_web_at_pin_07d2fbd72).
  - cargo test --locked --test suite_g04 found_city: 3 passed, 0 failed.
  - cargo test --locked -j 2 --all-targets --no-fail-fast (pelny, CARGO_INCREMENTAL=0, CARGO_PROFILE_*_DEBUG=0): EXIT 0, passed 6059, failed 0, ignored 10 (runda 3 Evaluatora mierzyla 6057; +2 nowe testy).
  - git diff --check: czysto.
  - cargo fmt --check: roznice w found_city.rs (linie ~224, 236, 269, 276) i w tests/suites/../d6_zaklad_found_city.rs (linia ~179) - czesciowo w kodzie z poprzedniej rundy (nietkniete), czesciowo w nowych liniach; nie formatowano calosci, by nie mieszac diffu. Do decyzji Final Control, czy wymagane jest cargo fmt calego pliku.
  - Usuniety prywatny .target po bramkach. Worktree tematu nie usuniety.

BLOKADY:
  - Brak blokad technicznych.
  - Luka (jawna, nie naprawiana w tej rundzie): found_first_city nie sprawdza kregu startu (web tryFoundPlayerCityAt -> canFoundPlayerCityAt, main.ts:16452 i 12934-12940). Poza zakresem K2 (FoundFirstCity dziala jak dotad). Do decyzji orkiestratora, czy przeniesc do osobnego tematu.
  - Pozostale luki z naglowka found_city.rs bez zmian: foundedByOwner miast przejetych (cities.ts:1122-1124), sklad wezlow foundingTerritoryOpts (main.ts:12906-12920, nie bundlowany), ensureCitySaveDefaults (main.ts:16484), reconcileAllWorkedTiles (main.ts:16489), seedCityOwnerDefaults (main.ts:16491), applyLiveSafeRationForCity (main.ts:16495), remis miasta-zrodla (city-founding.ts:74).

RUNDY: 3/10. Poprzedni werdykt: Evaluator runda 3 = PASS-WITH-NOTES, zarzut 1 wymaga obrony (zarzuty 2 i 3 nie blokuja).
NASTĘPNY KROK: Evaluator runda 4 weryfikuje commit c5e6a5b0c6d665461476dbe96547e997be9a4d43 (zarzuty 1-3 i luka found_first_city); potem Final Control.
DEPLOY/PUSH: NIE WYKONANO
