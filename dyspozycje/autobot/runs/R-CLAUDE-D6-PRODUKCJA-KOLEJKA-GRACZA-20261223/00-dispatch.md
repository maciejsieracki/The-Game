# DISPATCH R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223
TEMAT: R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223 (pozycja 29 D6, część a z trzech)
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: GAME
ŚCIEŻKA: A (Workflow, zgoda właściciela w sesji D6)
MODEL + EFFORT: wszystkie role haiku/high

## WYZWALACZ
Priorytet orkiestratora 2026-12-23: na kolejkę produkcji gracza czeka D3-31 (produkcja na plakietkach miast). Dziś stan ma city_prod, ale gracz nie ma żadnej komendy, która go zmienia (EngineCommand bez wariantów kolejki).

## GOAL
Gracz przez komendy silnika dodaje do kolejki własnego miasta budynek dozwolony w webie, usuwa pozycję, przenosi ją na początek i wstrzymuje albo wznawia produkcję; stan kolejki po każdej komendzie jest taki sam jak w webie (pin 07d2fbd72) i przetrwa zapis oraz odczyt.

## ZAKRES
W zakresie: komendy kolejki budowy. Poza zakresem: postęp i ukończenie (faza Production, praca z ekonomii: D6-17 i część c), zakup i rekrutacja jednostek (część b), przyspieszenie za złoto onRushBuy, auto-budowa i administrator, cuda. Nie symuluj postępu ani pracy zastępczą liczbą; brak liczby tur do końca zapisz w raporcie jako zależność od D6-17.

## NAJPIERW
Kolejka budowy w webie przyjmuje tylko budynki: setCityProduction (main.ts ok. 5184) woła sanitizeProductionQueue, a stripLegacyUnitsFromPracaQueue (ok. 5165) usuwa jednostki i zwraca ich Pracę do puli. Potwierdź to w kodzie; komenda dodania jednostki do tej kolejki ma być odmową.
Tabela z webu z numerami linii: akcja gracza → funkcja w ui/cityPanel.ts → setProduction w gra/src/main.ts (ok. 30825 i 44562) → funkcja w game/production.ts → skutki uboczne. Obejmij: enqueue 1435 i bankowanie postępu budynku przy usuwaniu (ok. 1503-1530), dequeue 1681, promoteToFront 1862, wstrzymana 191, sanityzację kolejki (main.ts ok. 5160-5189), bramki availableProduction oraz duplikat budynku.
Rust: domain/production_queue.rs (enqueue 152, dequeue 251, promote_to_front 330), production_units.rs (CityProduction ok. 373), city_capture_apply.rs (PlayableCityProduction 956 i konwersje), playable.rs (pole city_prod ok. 788), ai_turn_exec.rs exec_build ok. 397 (działające wejście AI), bridge.rs. Numery linii Rust pochodzą z audytu i mogą być przesunięte.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
K1. Tabela web kompletna dla czterech akcji, z liniami i skutkami ubocznymi.
K2. Komendy mostu: dodanie, usunięcie, przeniesienie na początek, wstrzymanie i wznowienie; kształt JSON pozostałych komend bez zmian; bridge_contract zielony.
K3. Wektory wygenerowane skryptem .mjs z kodu pinu (generator w rust-port/engine/tests/p6_produkcja_kolejka_vectors/, bez ręcznej edycji wyników): stan kolejki po każdej akcji i po ciągach akcji, w tym usunięcie pozycji czołowej z postępem i ponowne dodanie, równy co do bitu.
K4. Odmowy bez zmiany stanu: cudze miasto, nieistniejące miasto, indeks poza kolejką, pozycja niedozwolona w webie (brak technologii, już zbudowana, już w kolejce, jeśli web tego zakazuje; jednostka). Listę dozwolonych pozycji silnik wylicza sam z reguł webu; klient podaje tylko rodzaj i id, nigdy koszt.
K5. Test na zwykłej nowej grze (PlayableGame::new i found_first_city(None)): komendy, zapis, odczyt, identyczna kolejka; advance_turn nie gubi ani nie zmienia kolejki gracza. Kolejki AI bez zmian.
K6. Jeśli reguła dozwolonych pozycji potrzebuje danych, których sesja jeszcze nie ma, wypisz je dokładnie (pole webu, brak w stanie) zamiast przyjmować wartość domyślną po cichu.

## ALLOWLISTA
rust-port/engine/src/bridge.rs, rust-port/engine/src/domain/production_queue.rs, production_units.rs, playable.rs i nowy moduł domain/player_production.rs (z rejestracją w mod.rs), city_capture_apply.rs (tylko konwersje PlayableCityProduction), save_load.rs (tylko jeśli potrzebne kolejce), rust-port/engine/tests/p6_produkcja_kolejka*.rs i p6_produkcja_kolejka_vectors/**, bridge_contract tylko dla nowych komend; rust-port/client/src/** wyłącznie jeśli wyczerpujący match wymaga nowych wariantów; dyspozycje/autobot/runs/R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223/**.
Zakaz: gra/, src-tauri/src/gpu3d (D2), DTO i render (D3), mapgen (D4), renderer (D1), UI.
Równolegle trwają tematy zmieniające bridge.rs i playable.rs (ULEPSZENIA-BUDOWA, WOJNA-HAMULEC): logikę trzymaj w nowym module, w plikach wspólnych dodawaj tylko krótkie wywołania.

## IZOLACJA
Worktree /tmp/claude-0/s/681008379446/scratchpad/d6-prod, gałąź claude-wip/d6-produkcja-kolejka, baza ca6f9fad2b288587bd24e13ab0dce5d711013239.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Test ma wydawać komendy silnika; wpis wprost do city_prod niczego nie dowodzi. Nie twierdź, że produkcja działa w turze: ta część tego nie robi.

## CO JEST WADĄ
Blokuje: niezgodność z webem, test omijający komendy, przyjęta po cichu wartość domyślna, naruszenie allowlisty, czerwona bramka. Styl i numer linii przesunięty o kilka wierszy to uwagi.

## PROCEDURA NAPRAWCZA PRZY FAIL
Poprawka wskazanych punktów na tym samym ID i gałęzi. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9; bez zmian gra/, bez merge do wip, PR, parity-v2, deployu.

## BRAMKI
Pełny cargo test engine (--no-fail-fast) RAZ po zmianie w każdym etapie, CARGO_BUILD_JOBS=2; bridge_contract; client, jeśli dotknięty; clippy --all-targets -D warnings, fmt --check, git diff --check. Toolchainy: 1.97.0 (domyślny) i 1.100.1 (z CI).

## DOPISEK, RUNDA 5/5 (2026-12-24, dział D6): dołączenie wip
Final Control r4: PASS-WITH-NOTES na 094ad57cf, bez poprawek kodu. Rozstrzygnięcie działu w sprawie ensure_no_siege_battle: blokada zostaje. W webie nakładka BattleScene zasłania interfejs podczas każdej bitwy, więc gracz też nie może wtedy zmienić kolejki; skutek dla gracza jest ten sam. Bramki nie zawężać ani nie rozszerzać.
Do zrobienia, wyłącznie:
1. Dołącz świeży wip: git merge b241c8c39830068819a72ed6a8617c6b5db6b9e8 (commit jest w klonie). Konflikt: tests/bridge_contract.rs. Zachowaj obie strony; żadna zmiana ani test z wip nie może zniknąć ani osłabnąć.
2. Potem w rust-port/engine: python3 tests/suites/generate.py i zatwierdź wynik (tests/suites/** i blok w engine/Cargo.toml należą do allowlisty). Konfliktów w tests/suites nie rozwiązuj ręcznie.
3. MSRV: biblioteka silnika oraz test bridge_contract, src-tauri, client, view-model i i18n kompilują się na Rust 1.88.0 (cargo +1.88.0 check; czego nie da się zbudować w kontenerze, opisz z powodem).
4. Uwagi tekstowe FC r4: nagłówek player_production.rs linia 55 („ok. 308-313”) oraz zdanie o BattleScene (powstaje też przy zwykłych bitwach, main.ts:33573, 34304). Raportów z poprzednich rund nie zmieniaj; sprostowania wpisz do nowego raportu.
5. Pełne bramki na stanie po scaleniu (sekcja BRAMKI). Czerwony test sprawdź na samym wip: czerwony także tam = błąd zastany, opisz i nie naprawiaj.
6. Raport etapu zapisz w katalogu runs tego tematu i zatwierdź w commicie. Pliku gen-err.txt nie commituj.
