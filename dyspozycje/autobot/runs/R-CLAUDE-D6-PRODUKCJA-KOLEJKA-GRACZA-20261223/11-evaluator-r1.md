STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223 (pozycja 29 D6, część a), runda 1/5, ewaluator
GOAL: gracz przez komendy silnika dodaje, usuwa, przenosi na początek, wstrzymuje i wznawia kolejkę budowy własnego miasta; pozycje dozwolone wg webu (pin 07d2fbd72); stan kolejki po każdej komendzie zgodny z webem i trwały przez zapis i odczyt.

ZMIANY/COMMIT: oceniany commit d5e9c3af (baza ca6f9fad). Ewaluator nic nie zmienił ani nie commitował. Diff 11 plików, wszystkie w allowliście: rust-port/engine/src/bridge.rs; domain/mod.rs; domain/playable.rs; domain/player_production.rs (nowy); tests/bridge_contract.rs; tests/p6_produkcja_kolejka.rs (nowy); tests/p6_produkcja_kolejka_vectors.rs (nowy); tests/p6_produkcja_kolejka_vectors/gen.mjs (nowy); vectors.json (nowy); runs/.../00-dispatch.md; runs/.../10-operator-r1.md. Nietknięte: gra/, gpu3d, DTO/render, mapgen, renderer, UI, rust-port/client, src-tauri, city_capture_apply.rs, production_queue.rs, production_units.rs, save_load.rs.

TESTY (wszystko zmierzone przez ewaluatora w świeżym worktree na d5e9c3af, worktree i katalog target usunięte):
- Regeneracja: git archive 07d2fbd72 gra/src, Node v22.24.0, gen.mjs. Wynik vectors.json identyczny bajt w bajt.
- Celowane: bridge_contract 34/34 OK; p6_produkcja_kolejka 12/12 OK; p6_produkcja_kolejka_vectors 1/1 OK (383 kroki).
- Pełny cargo test engine --no-fail-fast (1.97.0): 604 binarki. Pierwszy przebieg zatrzymał się po 327 binarkach, pozostałe 277 uruchomiono bezpośrednio z tych samych zbudowanych plików. Razem 4846 passed, 0 failed, 2 ignored, plus doctesty 3 passed. Łącznie 4849 passed, zgodnie z raportem operatora.
- cargo clippy --all-targets -- -D warnings: 1.97.0 exit 0; 1.100.1 exit 0.
- cargo fmt -- --check (crate engine): exit 0. git diff --check ca6f9fad..d5e9c3af: OK.
- Sonda tymczasowa (plik testowy usunięty): nowa gra, found_first_city(None), player_buildable_building_ids = ["palac"]; enqueue palac Ok; advance_turn zachowuje kolejkę ["palac"] i postep 0.0. Gra ze scenariuszem: advance_turn nie zmienia kolejki ani postępu 3.0.
- Pokrycie wektorów: 125 enqueue; remove 71 przyjęte + 12 odrzuconych; promote 51 przyjęte + 18 odrzuconych (30 indeksów poza kolejką razem); pause 40; front_progress 66. Usunięć frontu z postępem > 0: 10. Ponownych dodań konsumujących zbankowany postęp: 13.

WERYFIKACJA KRYTERIÓW:
- K1 (tabela web) PASS. Numery linii sprawdzone w pinie: addItem 6454; cancelQueueItem 6314; promoteToFront 8855/8863; setPaused 9005; enqueue 1435; dequeue 1681; promoteToFront 1862; setPaused 2107; withdraw/bank 1537/1514; setCityProduction 5185; sanitizeProductionQueue 5123; setProduction 30825/44562. Drobny dryf: stripLegacyUnitsFromPracaQueue jest w main.ts:5168, nie 5165.
- K2 (komendy mostu) PASS. Cztery komendy, kształt JSON innych bez zmian, koszt z JSON pomijany (test), bridge_contract zielony.
- K3 (wektory z kodu pinu) PASS z uwagą: patrz ustalenie 8.
- K4 (odmowy bez zmiany stanu) PASS z uwagami: patrz ustalenia 3 i 7.
- K5 (zwykła nowa gra) NIE SPEŁNIONE w teście, patrz ustalenie 1. Zachowanie w zwykłej grze jest poprawne (sonda).
- K6 (dane, których sesja nie ma) wypisane. Pozycje 1-2 wg ewaluatora nie są różnicą wobec pinu, patrz ustalenie 2. Pozycje 3, 4, 6 zaakceptowane bez dalszej weryfikacji. Pozycja 7 (tie-break), patrz ustalenie 5. Pozycja 5 (cuda), patrz ustalenie 4.

BLOKADY: brak blokad, które wykluczają PASS. Ustalenie 1 wymaga poprawki przed Final Control. Zależność od D6-17 (liczba tur do końca budowy) pozostaje otwarta, zgodnie z dispatchem.

RUNDY: 1/5. Ostatni werdykt: PASS-WITH-NOTES, defenseNeeded=true. Decyzja właściciela: brak.

NASTĘPNY KROK: Obrona naprawia ustalenie 1 (test K5 na zwykłej nowej grze) i koryguje sekcję K6 oraz opis K5 w raporcie 10-operator-r1.md. Ustalenia 3-7 są do uwzględnienia w raporcie lub w kodzie wg uznania. Potem Final Control.

DEPLOY/PUSH: NIE WYKONANO.

USTALENIA (plik:linia, poprawka):
1. rust-port/engine/tests/p6_produkcja_kolejka.rs:313-351 (K5): test new_game_queue_survives_save_load_and_advance_turn zaczyna się od game_with_city() (linie 25-42: techniki i zapas przez settery scenariusza; linie 317-318: postęp frontu). Nie jest to test na zwykłej nowej grze. Poprawka: dodać test tylko z PlayableGame::new + found_first_city(None): enqueue "palac" (jedyna dozwolona pozycja, zmierzone), save/load z równością city_prod_by_city i postep_budynkow_usuniete_by_city, advance_turn bez zmiany kolejki i postępu. Poprawić opis K5 w raporcie.
2. Raport, sekcja K6 pkt 1-2: nie są lukami wobec webu. Web buildingResourceGateMet (gra/src/game/building-resource-gate.ts:209-220) ignoruje _activeLabels; Rust building_costs.rs:1093-1102 robi to samo. availableProduction (production.ts) nie czyta ctx.placedImprovements ani ctx.hasKopalniaNaZlozuZelaza (pola zadeklarowane tylko w production.ts:496 i :503). Poprawka: oznaczyć w raporcie jako nie różnicę wobec pinu. Kod bez zmian.
3. (nit) rust-port/engine/src/domain/playable.rs:2150-2192: cztery nowe komendy wywołują ensure_no_siege_battle() (SiegeBattleInProgress). Brak w tabeli K4 i w testach. Poprawka: dopisać do raportu i do K4 albo dodać test; sprawdzić wobec webu.
4. (nit) Sanityzacja: web setCityProduction (main.ts:5185) przepuszcza zapis przez sanitizeProductionQueue (main.ts:5123: sanitizeBuildQueue, filtr cudów wonderGateOk, zwrot Pracy). Komendy Rust tego nie robią. Dla kolejek budowanych tylko tymi komendami efekt jest pusty. Poprawka: zawęzić w raporcie zdanie o zgodności stanu do kolejek bez cudów i legacy jednostek.
5. (nit, ryzyko do D6-17/DATA-ID) player_production.rs:368 (id: c.id.get().to_string()) i building_costs.rs:762 (js_str_cmp) vs web building-stock-cost.ts:266-270 (sort po id tekstowym). Różnica tylko przy co najmniej dwóch miastach z równym zapasem. Poprawka: potwierdzić format id miasta w webie i opisać w raporcie.
6. (nit) rust-port/engine/src/domain/playable.rs:2228: researched_techs_by_owner.insert(1, set) na sztywno dla właściciela 1. Poprawka: użyć HUMAN_OWNER_ID (turn_war_inputs.rs:82).
7. (nit, pokrycie K4) rust-port/engine/tests/p6_produkcja_kolejka.rs:128-213: pełne porównanie stanu tylko przy odmowie zapasem (linie 207-211). Pozostałe odmowy sprawdzają tylko błąd. Kod zwraca błąd przed mutacją (player_production.rs:384-394, 437-452, 477-500), więc zachowanie jest poprawne. Poprawka: porównać cały stan po każdej odmowie.
8. (informacja) playable.rs:2265 i gen.mjs:113-115 (test :97, :317): postęp frontu wstrzykuje setter scenariusza set_city_production_front_progress_for_scenario. Bankowanie sprawdzone tylko przy wstrzykniętym postępie, zgodnie z zależnością od D6-17. Reszta operacji idzie przez komendy silnika. Bez poprawki w tym temacie.
9. (informacja, poza allowlistą) src-tauri/frontend-v2 bridgeTypes.ts nie zna czterech nowych rodzajów komend (grep bez trafień poza rust-port/engine). Osobny temat przed UI.

UWAGA PROCESOWA: zgodnie z regułą systemową nie zapisano pliku 11-evaluator-r1.md. Treść raportu jest w polu report.
Uwaga poza tematem: w tym samym czasie na maszynie działał cargo test należący do innej sesji (rustc civ_engine w d6-ulepszenia). Nie został ruszony.
