# EVALUATOR r2: R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223 (pozycja 29 D6, część a)
GOAL: Ocena commita 622f83eef7542be479482390cca199b9c89fb58f (gałąź claude-wip/d6-produkcja-kolejka) względem dispatchu, kryteriów K1-K6, allowlisty, zarzutów 1-9 i poprawek po Final Control R1; pin web 07d2fbd72f758705f8e1d59cc4968027ffbafe75 (tylko git show / git archive).

ZMIANY/COMMIT:
- Baza ca6f9fad2 potwierdzona jako merge-base. Diff względem bazy: 13 plików, wszystkie w allowliście dispatchu. Kod: rust-port/engine/src/bridge.rs (+74), domain/mod.rs (+1), domain/playable.rs (ok. +190), domain/player_production.rs (nowy, 556 linii), tests/bridge_contract.rs (24 -> 28 komend), tests/p6_produkcja_kolejka.rs (nowy), tests/p6_produkcja_kolejka_vectors.rs (nowy), tests/p6_produkcja_kolejka_vectors/gen.mjs i vectors.json (nowe). Dokumentacja runu: 00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md, 14-operator-r2.md.
- Zmiana R2 (622f83ee) względem e5607a7e to wyłącznie dokumentacja: 3 pliki runu, 47+ / 5-. Kod jest identyczny z e5607a7e, który Final Control R1 zmierzył pełnym cargo test (4850 passed, 0 failed).
- Zero zmian w gra/, src-tauri/, rust-port/client. git diff --check OK.
- Evaluator nie zmieniał kodu i niczego nie commitował. Tymczasowy test sondujący (zapas) został usunięty, worktree evaluatora usunięty, katalog target usunięty.

TESTY (własny świeży worktree, detached na 622f83ee):
- cargo test --test p6_produkcja_kolejka: 13 passed, 0 failed.
- cargo test --test p6_produkcja_kolejka_vectors: 1 passed, 0 failed.
- cargo test --test bridge_contract: 34 passed, 0 failed.
- cargo clippy --all-targets -- -D warnings (toolchain 1.97.0): exit 0, 0 ostrzezen.
- rustfmt --edition 2021 --check (playable.rs, player_production.rs, bridge.rs, testy p6, bridge_contract.rs): exit 0.
- git diff --check ca6f9fad..622f83ee: OK.
- Wektory: gen.mjs (Node v22.24.0) uruchomiony na gra/src wyciągniętym z pinu przez git archive 07d2fbd72 z pełnym SHA pinu. Wynik bajt w bajt identyczny z vectors.json. 10 scenariuszy, 383 kroki.
- Test sondujący (usunięty): nowa gra, stolica, zapas 1000/1000/1000, technologia „Obróbka drewna”, enqueue stolarnia. Drewno 1000 -> 950, zgodnie z pinem (koszt_surowce drewno 25, FALA2 x2, mnożnik ery 1 = 50). remove_city_production(0) przywraca 1000. Pobór i zwrot surowców działają poprawnie.
- Nie uruchomiono ponownie: pełnego cargo test --no-fail-fast (kod identyczny z e5607a7e, pełny zestaw zielony w Final Control R1) oraz toolchainu 1.100.1 (clippy i testy CI). Final Control R1 zmierzył podzbiór na 1.100.1 jako zielony.

WERYFIKACJA KRYTERIÓW:
- K1 (tabela web): sprawdzone ok. 30 odwołań do pinu, wszystkie zgodne: main.ts 4022, 4176, 5123, 5168, 5185, 27298/27303, 30825, 44562; cities.ts 1334, 1348, 1369, 1386; production.ts 191, 1006, 1435, 1439, 1514, 1537, 1557, 1681, 1862, 1951, 2107; cityPanel.ts 6314, 6320, 6322, 6454, 6457, 6459, 6464, 6466, 6468, 6469, 8855, 8863, 9000-9007. Tabela jest poprawna co do odwołań.
- K2 (komendy mostu): 4 nowe warianty w bridge.rs (CivEngineAdapter i MockEngineAdapter), bridge_contract 34/34. Kształt pozostałych komend bez zmian (diff tylko dodaje).
- K3 (wektory): zgodne, odtwarzalne z pinu bajt w bajt. Replay wykonuje komendy silnika (nie wpis do city_prod) i porównuje kolejkę, postęp (to_bits), wstrzymanie, zbankowany postęp i akceptację.
- K4 (odmowy bez zmiany stanu): test refused_commands_leave_the_state_unchanged porównuje cały PlayableState przed i po odmowie. Lista dozwolonych wylicza silnik (player_available_items). Komenda nie przyjmuje kosztu.
- K5 (zwykła nowa gra): test new_game_queue_survives_save_load_and_advance_turn (PlayableGame::new + found_first_city(None)) zielony. Kod AI nieruszony.
- K6 (dane, których sesja nie ma): odnotowane w 10-operator-r1.md. Pkt 1-2 (activeResourceLabels, placedImprovements, hasKopalniaNaZlozuZelaza) potwierdzone w pinie jako parytet: building-resource-gate.ts:209-220 ignoruje _activeLabels; production.ts czyta placedImprovements i hasKopalniaNaZlozuZelaza tylko w deklaracjach (496, 503). Jedyny cichy default to fallback „Wojownik” (patrz uwaga 1).

WERYFIKACJA POPRAWEK PO FINAL CONTROL R1 (14-operator-r2.md):
- Pkt 1 (usunięte fałszywe zdanie o porządku id): potwierdzone. W 10-operator-r1.md K6 pkt 7 zapisany warunek równości ciągów id i otwarty rozjazd 0-/1-based.
- Pkt 2 (wonderGateOk = main.ts:4176; WONDER_PROD_PREFIX = main.ts:4022): potwierdzone w pinie.
- Pkt 3 (zarzut 3 jako DO DECYZJI CZŁOWIEKA): zgodne z kodem. ensure_no_siege_battle w playable.rs:2156, 2171, 2181, 2192 (cztery komendy). Web panelu nie ma warunku bitwy. Decyzja pozostaje po stronie właściciela.
- Pkt 4 (nit „Wojownik”): opisany w K6 pkt 8.
- Dodatkowe odwołania: foundCity 1334/1348, foundCityAt 1369/1386, cloneCityForTest 27303, player_production.rs:369, playable.rs:2231 (HUMAN_OWNER_ID.unsigned_abs()), playable.rs:2268 (setter), building_costs.rs:1093-1102, 762, 809, first_city.rs:159-169 (max+1). Wszystkie zgodne z kodem.
- Obrona R1, odpowiedź 4 (zawężenie GOAL do kolejek bez cudów i bez legacy jednostek): potwierdzone. sanitizeBuildQueue (production.ts:1557) zwraca kopię, gdy brak jednostek. gra/data/buildings.json i rust-port/engine/data/buildings.json mają 0 trafień __wonder__.

UWAGI NIEBLOKUJĄCE:
1. player_production.rs:300: fallback `unwrap_or_else(|| "Wojownik")` dla wpisu economy.units bez type_id. Dziś wynik jest identyczny z base_type_id, bo jedyny PlayableUnitKind to Warrior (playable.rs:681-685), a wynik trafia tylko do reguły super_jednostka (production_units.rs:2673). Przy drugim rodzaju jednostki będzie błędny. Docelowo base_type_id(kind) albo pominięcie wpisu, zgodnie z planem z K6 pkt 8.
2. Pokrycie testów zapasu: p6_produkcja_kolejka.rs nie asercjonuje economy.city_stock po enqueue ani po remove. Jedyna asercja zapasu to odmowa przy zerze (ok. linia 217). Wektory też nie porównują zapasu. Sondą sprawdzono poprawność dla stolarni, ale nie ma testu regresji. Zalecane: dodać asercje zapasu przed i po enqueue oraz remove w p6_produkcja_kolejka.rs.
3. Zgodność z dispatchem („w plikach wspólnych tylko krótkie wywołania”): playable.rs dostał ok. 190 linii, w tym cztery settery scenariusza z logiką (walidacja i tworzenie wpisu city_prod w set_city_production_front_progress_for_scenario, playable.rs:2229-2246), sześć wariantów PlayableError z Display oraz strukturę PlayableBankedBuildingProgress. Settery są publiczne, ale bridge.rs nie ma do nich EngineCommand, więc klient ich nie wywoła. Nit: przenieść logikę do player_production.rs albo oznaczyć jako cfg(test).
4. Rozjazd 0-/1-based id miast (otwarty, zależność D6-12, udokumentowany): web cities.ts:1348/1386 nadaje 'city' + cities.length (0-based), Rust first_city.rs:159-169 max+1 (1-based). Wpływa na tie-break rozkładu zapasu przy poborze i zwrocie (building_costs.rs:762, 809 vs building-stock-cost.ts:266-270). Stan kolejki nie jest tym dotknięty. Nie wolno twierdzić zgodności rozkładu zapasu wielomiastowego przed D6-12.
5. Zarzut 3 (parytet blokady bitwy oblężniczej): nieblokujący, czeka na decyzję człowieka, jak w 14-operator-r2.md.

NASTĘPNY KROK: Final Control r2 (sprawdzenie, że 622f83ee ma kod e5607a7e i poprawki dokumentacji), następnie integracja orkiestratora. Evaluator nie integruje.
RUNDY: 2/5. Ostatni werdykt: Final Control R1 PASS-WITH-NOTES z poprawkami tekstu 1-4, wykonanymi w 622f83ee i zweryfikowanymi. Decyzja wymagana: brak nowej decyzji; zarzut 3 pozostaje DO DECYZJI CZŁOWIEKA (nieblokujące).
BLOKADY: brak blokad dla integracji. Zależności: D6-12 (id miast, zapas wielomiastowy), D6-17 (postęp i liczba tur do końca budowy).
DEPLOY/PUSH: NIE WYKONANO
