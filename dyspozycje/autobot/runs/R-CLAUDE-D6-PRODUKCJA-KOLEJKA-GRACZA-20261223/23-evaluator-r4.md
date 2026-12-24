# 23 — EVALUATOR, runda 4/5: R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223 (pozycja 29 D6, część a)
GOAL: Ocena commita e9d22a4f06c7021844e34243c80a39fed96754ab (gałąź claude-wip/d6-produkcja-kolejka) względem K1-K6 z dispatchu, allowlisty i granic; pin web 07d2fbd72f758705f8e1d59cc4968027ffbafe75 czytany wyłącznie przez git show / git archive.
ZMIANY/COMMIT: Brak zmian przez Evaluatora (bez commitu, bez pusha). Oceniany commit e9d22a4f0, baza ca6f9fad2 (merge-base zgodny), 17 plików w diffie względem bazy, wszystkie w allowliście: rust-port/engine/src/bridge.rs, domain/mod.rs, domain/playable.rs, domain/player_production.rs (nowy), tests/bridge_contract.rs, tests/p6_produkcja_kolejka.rs, tests/p6_produkcja_kolejka_vectors.rs + p6_produkcja_kolejka_vectors/{gen.mjs,vectors.json}, dyspozycje/autobot/runs/R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223/**. Brak zmian w gra/, WERSJE.md, rust-port/client, src-tauri, production_queue.rs, production_units.rs, city_capture_apply.rs, save_load.rs. Zmiana R4 względem R3 (d8bb503ab): 5 plików, wszystkie zmienione linie kodu/testów to komentarze lub dokumentacja (zweryfikowane diffem bez linii komentarza). Commit nie dodaje gen-err.txt ani .target/.
TESTY (mierzone przez Evaluatora w świeżym worktree --detach e9d22a4f0, CARGO_BUILD_JOBS=2, osobny CARGO_TARGET_DIR, CARGO_INCREMENTAL=0, debug info wyłączone):
- Regeneracja wektorów z pinu: `node gen.mjs <WEB_ROOT> 07d2fbd72f758705f8e1d59cc4968027ffbafe75` (WEB_ROOT = git archive pin gra/src) -> `cmp` z vectors.json: BYTE_IDENTICAL.
- `cargo test --test p6_produkcja_kolejka --test p6_produkcja_kolejka_vectors --test bridge_contract` (1.97.0): bridge_contract 34 passed, 0 failed; p6_produkcja_kolejka 13 passed, 0 failed (7 testów integracyjnych + 6 testów modułu bridge przez #[path]); p6_produkcja_kolejka_vectors 1 passed, 0 failed.
- `cargo test --no-fail-fast` (engine, pełny, 1.97.0): EXIT 0; 605 plików testowych; 4850 passed, 0 failed, 2 ignored (zgodnie z R3 i R4).
- `cargo clippy --all-targets -- -D warnings`: 1.97.0 EXIT 0; 1.100.1 (CI) EXIT 0.
- `cargo fmt --check`: 1.97.0 EXIT 0; 1.100.1 EXIT 0.
- `git diff --check ca6f9fad2..e9d22a4f0`: EXIT 0. Brak bloków ``` w nowych komentarzach dokumentacyjnych (brak nowych doctestów).
- Bramka client: nie uruchomiona, client nie dotknięty; w rust-port/client i src-tauri nie ma wyczerpującego match po EngineCommand (jedyne matche po EngineCommand: dwa adaptery w bridge.rs, zaktualizowane).
- Natywna aplikacja Tauri: nie uruchamiana.
BLOKADY: Brak blokad technicznych i bramek czerwonych. Decyzje właściciela nadal otwarte (sekcja „Decyzje” niżej), w tym zarzut R2-5 (bramka oblężnicza) — przed READY_FOR_DEPLOY.
RUNDY: 4/5 (Evaluator R4; zostaje 1 runda)
NASTĘPNY KROK: Obrona runda 5/5, wyłącznie dokumentacyjna, dla ustaleń 1-3 poniżej (bez zmian kodu wykonawczego, bez dotykania gra/); potem krótki re-check FC tylko diffu dokumentacji; decyzja właściciela w sprawie bramki oblężniczej (R2-5) i kolejności względem D6-18 przed READY_FOR_DEPLOY.
DEPLOY/PUSH: NIE WYKONANO

## 0. Metoda

- Worktree Evaluatora: /tmp/claude-0/s/681008379446/scratchpad/eval--KOLEJKA-GRACZA-20261223-r4 (detached, e9d22a4f0), usunięty po ocenie wraz z katalogiem target.
- Kryteria K1-K6 z 00-dispatch.md (gałąź claude-wip/d6-produkcja-kolejka, plik bez dopisków rund). Raporty rund (10-22) i wcześniejsze ustalenia FC R3 (21-final-control-r3.md) przeczytane po zmierzeniu, jako lista punktów do sprawdzenia.
- Kod: przeczytany w całości: player_production.rs (659 linii), diff playable.rs, mod.rs, bridge.rs, bridge_contract.rs, p6_produkcja_kolejka.rs (542 linie), p6_produkcja_kolejka_vectors.rs, gen.mjs.
- Web: git archive 07d2fbd72 gra/src (poza repo), cytaty sprawdzane pod numerami linii.
- Uwaga procesowa: pierwszy log targeted został nadpisany przez równoległą sesję (wspólny scratchpad); gate powtórzono do unikalnego pliku. Wyniki w tym raporcie pochodzą wyłącznie z powtórzonych przebiegów.

## 1. Kryteria końca

| Kryterium | Pomiar | Wynik |
|---|---|---|
| K1 tabela web (cztery akcje, linie, skutki uboczne) | Sprawdzone pod web pin: production.ts enqueue 1435, bankRemovedBuildingProgress 1514, withdrawBankedBuildingProgress 1537, dequeue 1681, promoteToFront 1862, setPaused 2107, availableProduction 1006; cityPanel.ts cancelQueueItem 6314-6323, addItem 6454-6474 (buildingTypeQueued 6457, canAffordBuildingStock ok. 6464, deduct ok. 6466), przycisk Wstrzymaj 9001, moveQueueItem 765; main.ts setProduction 44562, setCityProduction 5185, sanitizeProductionQueue 5123 (wonderGateOk poza zakresem, zapisane w tabeli). Odchyleń linii rzędu 1-3 wierszy: brak wpływu. | Spełnione |
| K2 komendy mostu, kształt JSON, bridge_contract | Dodane 4 warianty (EnqueueCityProduction, RemoveCityProduction, PromoteCityProduction, SetCityProductionPaused) w obu adapterach; serde tag snake_case; pole `koszt` w JSON pomijane (test); wznowienie = paused:false; COMMAND_KINDS 24 -> 28; bridge_contract 34 passed. | Spełnione |
| K3 wektory z generatora wykonującego kod pinu | gen.mjs regenerowany z pinu: BYTE_IDENTICAL z vectors.json (pełny SHA w _pin). Pokrycie: 10 scenariuszy, 383 kroki, 30 odrzuceń (indeks poza kolejką), 10 usunięć pozycji czołowej z postępem z zapisem w zbankowanych, 13 ponownych dodań budynku konsumujących zbankowany postęp. Porównanie co do bitu w vectors.rs. Jedyny setter poza komendami: set_city_production_front_progress_for_scenario (jawnie dozwolony przez K3). | Spełnione |
| K4 odmowy bez zmiany stanu, lista dozwolonych liczona przez silnik | refused_commands_leave_the_state_unchanged porównuje cały PlayableState przed i po (cudze miasto, nieistniejące miasto, jednostka, indeks poza kolejką w remove i promote, duplikat, brak technologii, już zbudowany, brak surowca). Lista dozwolonych: available_production z kontekstem ze stanu. Klient nie podaje kosztu. Dodatkowa odmowa ensure_no_siege_battle (playable.rs:2028): udokumentowana, patrz ustalenie 2 i decyzja R2-5. | Spełnione z uwagą (dokumentacja) |
| K5 zwykła nowa gra, zapis, odczyt, advance_turn | new_game_queue_survives_save_load_and_advance_turn: palac, zapis/odczyt, advance_turn, pauza z zapisem i advance_turn, usunięcie palac, zapis/odczyt pustej kolejki. Kolejki AI nietknięte (brak zmian ai_turn_*). | Spełnione |
| K6 luka danych reguły wypisana (bez cichej wartości domyślnej) | Luka ownerResearchedTechs wypisana w nagłówku modułu (player_production.rs:44-50), przy player_available_items (280-282) i w raporcie R4. Sprawdzone w webie: availableProduction czyta empireActiveResourceLabels (ignorowane przez buildingResourceGateMet, parametr `_activeLabels`), empireBuiltIds, stock, civBonusy, buildingCostPace, aliveUnitTypeNames, difficulty, isCapital; NIE czyta placedImprovements ani hasKopalniaNaZlozuZelaza, więc pominięcie w porcie jest poprawne. Epoka, pace, trudność wypisane. | Spełnione (wartość domyślna jest jawnie opisana, nie jest cicha) |

Bramki i granice: allowlista OK (17 plików, wszystkie w allowliście); gra/ i WERSJE.md nietknięte w diffie, więc zakaz npm build/dev w gra/ nie został naruszony (nie uruchamiano niczego w gra/); commit nie zawiera plików nieśledzonych z worktree (gen-err.txt, .target).

Weryfikacja wybranych tez zmierzona na pinie (potwierdzone):
- Web addItem dla budynku: buildingTypeQueued -> built (poza upgrade) -> canAffordBuildingStock -> deductBuildingStockCostAcrossCities -> enqueue. Port: available_production (duplikat i zbudowany w liście) -> cena zapasu -> enqueue. Zgodne.
- Web cancelQueueItem: refund kosztu przed dequeue, dequeue bankuje postęp przez bankRemovedBuildingProgress. Port: ta sama kolejność. Zgodne.
- Web promoteToFront: zamiana z frontem dla index >= 1, index < 1 to kopia. Port: zgodne (index 0 -> brak zmiany, index >= len -> odmowa, świadoma różnica względem webu dla K4).
- Web enqueue z pustą kolejką dodaje zbankowany postęp do postep frontu. Zgodne z wektorami.
- Pozycje tylko-epoka-1 bez technologii w nowej grze: palac (lokalizacja stolica). dom_starszyzny i garnizon mają techUnlock '-', epokaWejscia 1, ale lokalizacja region, więc w stolicy odpadają. Test ["palac"] zgodny z pinem.

## 2. Ustalenia (wszystkie w sferze dokumentacji; kod wykonawczy bez wad)

1. rust-port/engine/src/domain/player_production.rs:47 — odwołanie „odczyt przez `unwrap_or_default` (`player_production.rs` ok. 279-284)” jest nieaktualne. Odczyt `researched_techs_by_owner` i `unwrap_or_default` są w ok. 299-304 (279-284 to komentarz dokumentacyjny player_available_items). Poprawka: zmienić zakres na ok. 299-304.
2. rust-port/engine/src/domain/player_production.rs:36-43 — uzasadnienie bramki bitwy oblężniczej mówi, że gracz nie wysyła tych akcji z UI w czasie bitwy, bo nakładka blokuje wejście do mapy (`isBattleSceneOpen`, main.ts:6742). Ta blokada dotyczy wejścia do mapy. Panel miasta otwierają też inne ścieżki: HUD onSelectCity (main.ts:26537) oraz linki zdarzeń (main.ts:17253, main.ts:27074). Dokument nie pokazuje, że są zablokowane w czasie bitwy. Poprawka: sprawdzić te ścieżki i zapisać wynik, albo zdanie osłabić do „do potwierdzenia” i zostawić jako decyzję właściciela (zarzut R2-5).
3. rust-port/engine/src/domain/playable.rs:2224-2225 — komentarz „(budynki epoki 1 maja wymagania technologii)” jest nieprecyzyjny. dom_starszyzny i garnizon (epokaWejscia 1, techUnlock '-') nie wymagają technologii; odpadają w stolicy z powodu lokalizacji (region), nie technologii. Poprawka: doprecyzować zdanie (np. „poza budynkami regionalnymi bez technologii, budynki epoki 1 wymagają technologii”).

## 3. Decyzje dla właściciela (nie blokują oceny, blokują READY_FOR_DEPLOY)

A. Zarzut R2-5, bramka oblężnicza (ensure_no_siege_battle w enqueue, remove, promote, pause): port odrzuca komendy podczas bitwy oblężniczej, web addItem/cancelQueueItem/promoteToFront/setPaused tego nie sprawdzają. Decyzja: zaakceptować rozbieżność (z udokumentowanym uzasadnieniem po poprawce z ustalenia 2) czy usunąć bramkę.
B. Luka ownerResearchedTechs (K6, decyzja A z FC R3): w sesji produkcyjnej gracz dodaje tylko budynki bez technologii. Pytanie: czy temat wchodzi do integracji przed D6-18 (ZASADY-NAUKA-PARYTET).
C. Zależności, bez wpływu na ten commit: D6-12 (tie-break zapasu, rozjazd od 10 miast, owner_stock_rows), D6-36 (epoka człowieka statyczna), D6-21 (ulepszenia; port odrzuca ulepszenie zbudowanego budynku), D6-17 (liczba tur do końca; nie symulowana).
D. Ryzyko integracyjne (informacja dla orkiestratora): równoległe gałęzie claude-wip/d6-ulepszenia (bridge.rs +31, playable.rs +839), d6-wojna-gracza (bridge.rs, playable.rs, mod.rs) i d6-repin-jednostki (bridge.rs, playable.rs, mod.rs) zmieniają te same pliki wspólne co ten temat. Konflikty są prawdopodobne przy integracji.

## 4. Uwagi bez wpływu na werdykt

- Sanityzacja kolejki (main.ts:5123) nie ma portu wonderGateOk. Tabela K1 to zapisuje jako poza zakresem; zgodne z dispatchem.
- Zasięg ekstra-odmowy poza K4: ensure_no_siege_battle odmawia także w enqueue, remove, promote i pause. To rozbieżność z webem opisana w ustaleniu 2 i decyzji A.
- Opcjonalny test odmowy w czasie bitwy nie został dodany (zgodnie z R4).
- Rozjazd kolejności id miast (city0..city9 w webie, 1-based w porcie) wpływa tylko na tie-break zapasu (D6-12), nie na kolejkę.

## 5. Podsumowanie werdyktu

PASS-WITH-NOTES. Kod wykonawczy jest zgodny z pinem: wektory regenerują się bit w bit z pinu, wszystkie bramki są zielone (targeted, pełny engine 4850 passed, clippy 1.97.0 i 1.100.1, fmt 1.97.0 i 1.100.1, git diff --check), allowlista jest dotrzymana, a zmiany R4 są czysto dokumentacyjne. Trzy ustalenia (1-3) to drobne poprawki dokumentacji w obrębie tematu (defenseNeeded=true, bez zmian kodu). Decyzje A i B należą do właściciela przed READY_FOR_DEPLOY.

DEPLOY/PUSH: NIE WYKONANO
