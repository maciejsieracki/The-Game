# FC-R4: R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223 (pozycja 29 D6, część a)
GOAL: niezależna ocena stanu 094ad57cf59404ba382dd31d3ba0f8abc2b496c0 (gałąź claude-wip/d6-produkcja-kolejka, baza ca6f9fad2, pin web 07d2fbd72): ponowny pomiar K1-K6 z dispatchu i rozstrzygnięcie zarzutów 1-3 rundy 4 wraz z odpowiedziami.

ZMIANY/COMMIT:
- Brak zmian kodu i brak commitów przez Final Control. Worktree tymczasowy (detached 094ad57cf) usunięty; katalog target usunięty.
- Zakres ca6f9fad2..094ad57cf (merge-base zgodny z dispatchem): 18 plików, wszystkie w allowliście: rust-port/engine/src/bridge.rs, domain/mod.rs, domain/playable.rs, domain/player_production.rs, tests/bridge_contract.rs, tests/p6_produkcja_kolejka.rs, tests/p6_produkcja_kolejka_vectors.rs, tests/p6_produkcja_kolejka_vectors/{gen.mjs, vectors.json}, katalog runu.
- Poza zakresem: brak zmian w gra/, src-tauri/, rust-port/client/, w plikach ai_*.
- Zmiany rundy 4 (e9d22a4f0 względem d8bb503ab oraz dc08ad103 względem e9d22a4f0): diff nie zawiera żadnej linii niekomentarzowej w rust-port/.

TESTY (FC, toolchain i polecenia podane):
- cargo +1.97.0 test --test bridge_contract (CARGO_TARGET_DIR poza repo, CARGO_INCREMENTAL=0, debug wyłączone): 34 passed, 0 failed.
- cargo +1.97.0 test --test p6_produkcja_kolejka: 13 passed, 0 failed (w tym queue_commands_change_the_queue_in_web_order, removing_a_front_with_progress_banks_it_and_readding_restores_it, refused_commands_leave_the_state_unchanged, client_cost_field_is_ignored_and_refused_items_stay_refused, bridge_adapters_share_the_queue_contract, scenario_banked_progress_survives_save_load_and_advance_turn, new_game_queue_survives_save_load_and_advance_turn).
- cargo +1.97.0 test --test p6_produkcja_kolejka_vectors: 1 passed, 0 failed.
- cargo +1.100.1 clippy --all-targets -- -D warnings: exit 0, 0 ostrzeżeń w logu.
- cargo +1.100.1 fmt --check: exit 0. (1.97.0 nie ma komponentu rustfmt w tym środowisku; użyto toolchainu z CI.)
- git diff --check ca6f9fad2 HEAD: OK.
- node gen.mjs <WEB_ROOT z git archive 07d2fbd72 gra/src> 07d2fbd72f758705f8e1d59cc4968027ffbafe75, cmp z vectors.json: identyczne (także z blobem w 094ad57cf).
- Pełny cargo test --no-fail-fast (engine) NIE uruchomiony przez FC (koszt czasowy; w operatorze R4 zapisany wynik 4850 passed, 0 failed, 605 binarek). Zmiany R4 są wyłącznie komentarzami (diff), więc wynik ten pozostaje wiarygodny.

BLOKADY:
- DO DECYZJI CZŁOWIEKA (przed READY_FOR_DEPLOY): bramka ensure_no_siege_battle w enqueue/remove/promote/pause (playable.rs:2157, 2172, 2182, 2193). Web tych akcji przy oblężeniu nie blokuje (cityPanel.ts: addItem 6454-6474, cancelQueueItem 6314-6323, promote 8855-8866, setPaused 9000-9007 bez sprawdzenia oblężenia), a nakładka BattleScene blokuje UI przy wszystkich bitwach (nie tylko oblężniczych). Właściciel decyduje: zawęzić/rozszerzyć bramkę albo zaakceptować odstępstwo.
- Brak blokad technicznych. Zależność D6-17 (liczba tur do końca produkcji) i D6-18 (technologie gracza) poza tematem, zgodnie z dispatchem.

RUNDY: 4/5. Ostatni werdykt: PASS-WITH-NOTES (ten raport). Decyzja wymagana: właściciel, bramka oblężnicza (zarzut 2).

NASTĘPNY KROK: (a) decyzja właściciela w sprawie bramki oblężniczej; (b) uwagi tekstowe 1-4 (poniżej) uwzględnić przy integracji lub w poprawce tekstowej bez zmiany kodu; (c) integracja orkiestratora dopiero po (a). Final Control nie integruje ani nie wypycha.

DEPLOY/PUSH: NIE WYKONANO

---

## Pomiar kryteriów końca (K1-K6)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 Tabela web dla czterech akcji (plus wiersz „dodaj jednostkę") z liniami i skutkami ubocznymi | Sprawdzono 28 numerów linii z tabeli w 10-operator-r1.md na pinie 07d2fbd72 (git archive gra/src): production.ts 1006, 1435, 1439, 1514, 1537, 1681, 1862, 1951, 2107; cityPanel.ts 6314, 6320, 6322, 6454, 6457, 6459, 6464, 6466, 6468, 8855, 8863, 9000-9007; main.ts 5123, 5185, 30825, 44562. Wszystkie zgodne z treścią tabeli. Skutki uboczne sprawdzono wybiórczo, nie punkt po punkcie. | spełnione |
| K2 Komendy mostu (dodanie, usunięcie, przeniesienie na początek, wstrzymanie, wznowienie); kształt JSON pozostałych bez zmian; bridge_contract zielony | cargo +1.97.0 test --test bridge_contract: 34 passed, 0 failed. git diff ca6f9fad2 094ad57cf -- bridge.rs: 0 usuniętych linii; dodane 4 warianty EngineCommand, ramiona w obu adapterach; COMMAND_KINDS 24 do 28. | spełnione |
| K3 Wektory z generatora .mjs z kodu pinu, bit w bit, stan po każdej akcji i po ciągach | node gen.mjs na WEB_ROOT z pinu, cmp z vectors.json: identyczne. Liczby: 10 scenariuszy, 383 kroki (enqueue 125, remove 83, promote 69, pause 40, front_progress 66). cargo +1.97.0 test --test p6_produkcja_kolejka_vectors: 1 passed. Replay w Rust woła game.enqueue_city_production / remove / promote / set_city_production_paused, nie wpisuje city_prod. | spełnione (front_progress to setter scenariusza testowego, nie akcja webu, zadeklarowane) |
| K4 Odmowy bez zmiany stanu (obce miasto, nieistniejące miasto, indeks poza kolejką, pozycja niedozwolona w webie, jednostka) | p6_produkcja_kolejka: refused_commands_leave_the_state_unchanged ok; client_cost_field_is_ignored_and_refused_items_stay_refused ok. Pokryte: obce i nieistniejące miasto, jednostka, indeks poza kolejką (remove i promote), duplikat, nieznana technologia, już zbudowany, brak surowców. | spełnione dla pokrytych przypadków |
| K5 Nowa gra (PlayableGame::new, found_first_city(None)): komendy, zapis, odczyt, identyczna kolejka; advance_turn nie zmienia kolejki gracza; kolejki AI bez zmian | p6_produkcja_kolejka: new_game_queue_survives_save_load_and_advance_turn ok; scenario_banked_progress_survives_save_load_and_advance_turn ok. Diff: brak zmian w plikach ai_*. Pełny zestaw nie powtórzony przez FC (patrz niżej). | spełnione (AI: częściowo, przez brak zmian plików; pełny zestaw w operatorze R4) |
| K6 Dane, których sesja nie ma, wypisane wprost, bez cichych domyślnych | Cytaty pinu sprawdzone: main.ts:4092 (odczyt ownerResearchedTechs), playerState.ts:143 (zbadane puste), main.ts:45295 (reset), building-resource-gate.ts:209-211 (_activeLabels nieużywane). Zgodne. Pkt 8 (cichy default "Wojownik"): w kodzie już base_type_id(u.kind) (player_production.rs:346, od commita e2586af33); wpis w raporcie nieaktualny (uwaga 4). | spełnione |

Kryteria i elementy niemierzalne lub mierzone częściowo, wymienione osobno:
- Pełny cargo test --no-fail-fast (engine, 605 binarek): nie uruchomiono przez FC z powodu czasu (pomiar operatora ok. 2 h). Podstawa: wynik operatora R4 (4850 passed, 0 failed) i diff pokazujący, że zmiany R4 są komentarzami.
- Odmowa w trakcie bitwy oblężniczej (K4 rozszerzenie): brak testu, bo pole siege_battle jest prywatne. Zachowania nie zmierzono w przeglądarce ani testem.
- Liczba tur do końca produkcji: zależność D6-17, nie mierzalna w tym temacie (zgodnie z dispatchem).
- Ścieżka klawiaturowa wejścia do kolejki: nie sprawdzona.

## Zarzuty i odpowiedzi

Zarzut 1 (zakres odczytu researched_techs_by_owner w player_production.rs): NAPRAW (częściowo, uwaga).
- Odczyt jest w liniach 308-313: `let techs` 308, `.researched_techs_by_owner` 310, `.unwrap_or_default()` 313. Komentarz dokumentacyjny player_available_items: 284-291, definicja w 292.
- Nagłówek (linia 55) podaje „ok. 307-312", o jeden wiersz za mało. Odpowiedź 1 (obrona R4) podaje 309 i 312 oraz dowód „grep daje 309". Grep daje 310. To nieprawdziwy dowód, ale wada jest na poziomie numeru linii (wg dispatchu: uwaga, nie blokada).
- Poprawka tekstowa: „ok. 308-313".

Zarzut 2 (sprawdzenie ścieżek UI w czasie bitwy oblężniczej): NAPRAW (częściowo) oraz DO DECYZJI CZŁOWIEKA.
- Potwierdzone statycznie: nakładka BattleScene (battleScene.ts, overlay) ma position fixed, inset 0, zIndex 9999, bez pointer-events none.
- Warstwy pod nią: HUD pasek 310 (lub 404), lista miast sideListHud.css.ts:32 z 311, panel zdarzeń sidePanelHud.ts:185 z 305, panel miasta .civ-cs z 400 (cityPanel.ts:2112), wonders picker 9500 (main.ts:5484).
- Elementy z z-index > 9999 w web są nieinteraktywne (hudTitleTooltip, turnTransitionOverlay: pointer-events none) albo wewnątrz nakładki bitwy, albo nie dotyczą produkcji (buildStampToggle: znacznik wersji).
- Ścieżki z zarzutu: onSelectCity (main.ts:26533-26537) za listą miast; linki zdarzeń (main.ts:17253, 27074) za panelem zdarzeń; wywołania openCityPanelForPlayer (19011, 27083, 30149, 30387, 32630, 45732) to obsługa zdarzeń, karta jednostki na mapie, haki testowe Playwright i start scenariusza. Wszystkie pod nakładką albo poza bitwą.
- isWorldMapUnitMode (main.ts:6733, 6742) steruje kamerą i trybem jednostek mapy, nie HUD. Zgodne z nagłówkiem.
- Wywołania addItem, cancelQueueItem, promoteToFront, setPaused nie sprawdzają oblężenia. Siege w cityPanel.ts dotyczy tylko recruitUnit (8609-8610).
- Do uzupełnienia w nagłówku: BattleScene jest konstruowany też przy zwykłych bitwach (main.ts:33573, 34304), więc nakładka nie jest specyficzna dla oblężenia. Bramka portu jest specyficzna. To decyzja właściciela (blokada powyżej).
- Ograniczenia zadeklarowane w obronie: sprawdzenie statyczne, klawiatura nieobjęta.

Zarzut 3 (komentarz set_human_researched_techs_for_scenario, playable.rs:2224-2225): NAPRAW (wykonane, zweryfikowane).
- Pin 07d2fbd72 buildings.json: dokładnie trzy budynki z epokaWejscia 1 i techUnlock '-': palac (lokalizacja stolica), dom_starszyzny i garnizon (lokalizacja region). Obie tezy zgodne.
- Nowy komentarz (playable.rs 2223-2227) jest precyzyjny. Test p6_produkcja_kolejka.rs:464-477 (asercja buildable == ["palac"]) zgodny.

Odpowiedzi obrony R4: 1 PRZYJMUJĘ (poprawna treść, błędne liczby, uwaga 1); 2 PRZYJMUJĘ (sprawdzenie zgodne z kodem, nagłówek do uzupełnienia, uwaga 2); 3 PRZYJMUJĘ (poprawne).

## Uwagi (bez kolejnej rundy)
1. Nagłówek player_production.rs: 308-313 (zarzut 1).
2. Nagłówek player_production.rs: dopisać, że nakładka dotyczy wszystkich bitw (zarzut 2).
3. 22-operator-r4.md, sekcja K6: playable.rs:2226 do poprawy na 2228.
4. 10-operator-r1.md, K6 pkt 8: zaktualizować, bo literał "Wojownik" usunięto w R2.
5. Odmowa w bitwie oblężniczej: bez testu (zadeklarowane).
6. Klawiatura: nie sprawdzona (zadeklarowane).

Raport nie został zapisany do pliku (zasada systemowa: bez plików raportu .md); pełna treść znajduje się w polu report.
