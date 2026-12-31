# DISPATCH R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224 (dział D3 SILNIK-DTO, pozycja 38 KATALOG-STATYCZNY-DTO, z PANELE-DANE-SILNIK)
RUNDA: 1/5. DATA: 2026-12-24. DOMAIN: GAME. ŚCIEŻKA: A (Workflow). MODEL: HAIKU/high na wszystkich etapach.
WYZWALACZ: kolejność uzgodniona z orkiestratorem 2026-12-24; zwolnił się slot po D3-36/37.
BAZA: 138211cabce918aac6c84750cfeb135677fa20c5 = świeży wip + kod D3-46/47 74472a6b3 (jeszcze w Final Control, ten sam bridge.rs). Zmian D3-46/47 nie poprawiaj.

## KONTEKST (wstępny odczyt, do potwierdzenia)
- Front: src-tauri/frontend-v2/src/viewmodel/types.ts:213-255 (StaticCatalogDto), controller/staticCatalog.ts, controller/mockCatalog.ts, controller/newGameCatalog.ts, main.ts ok. 158 (jedyne wywołanie installStaticCatalog; dokleja tylko fogExploredBrightness).
- Silnik: rust-port/engine/src/bridge.rs NewGameCatalogDto i NewGameCatalogConstantsDto, komenda GetNewGameCatalog; rust-port/engine/src/data/loader.rs (terrainImprovements ok. :218).
- W produkcji brakuje 12 kluczy, czyta je 29 wierszy linii weba: constants.handelSurowceKeys, constants.researchQueueMax, constants.mapGenPhaseLabels; labels (powerHudLabelPl), terrainImprovements, terrainImprovementWorkCost, techTerrainUnlockLabels, units, counters, tech, buildings, wonders. Lista z plik:linia: gałąź rust-port-wip/claude-d5-linie-web-fc, dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-LINIE-WEB-186-20261224/18-operator-r3.md, sekcje 0 i 3 (czytaj przez git show po git fetch).
- Web pin 07d2fbd72: dane w gra/src/data/*.json i importy w panelach; terrainUnlockLabelsForTech (game/improvement-tech.ts:129), scaleTerrainImprovementWorkCost (game/terrain-improvements.ts:108), categoryOf (units/setup.ts).

## NAJPIERW
1. Tabela: każde pole StaticCatalogDto (wszystkie, nie tylko 12) → który panel je czyta (plik:linia) → linia weba → źródło w silniku (plik danych albo funkcja) → PODAJE DZIŚ / DODAJĘ / LUKA.
2. Dla każdego pliku danych: czy dane silnika są równe danym weba na pinie (porównanie wartości, nie nazw). Rozbieżność opisz i zgłoś, danych nie zmieniaj.
3. Rozmiar odpowiedzi w bajtach i czas zbudowania; ile razy front o nią pyta.

## GOAL
Front dostaje z silnika pełny katalog statyczny, którego wartości są równe danym i regułom weba na pinie; żadne pole czytane przez panele nie jest w produkcji undefined ani zaślepką, a czego silnik nie zna, jest nazwane.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Tabela i porównanie danych z „NAJPIERW” w raporcie.
2. Wszystkie 12 kluczy dostarcza silnik, w kształcie, którego używa front (nazwy pól rekordów jak w danych weba). Klucz, którego dostarczyć się nie da, jest luką z dowodem.
3. Osobna komenda odczytu albo addytywne rozszerzenie istniejącej: wybór uzasadniony pomiarem z pkt 3. Kreator nowej gry nie może pobierać danych, których nie używa, jeśli to mierzalnie go spowalnia. Komenda nie wymaga sesji i nie zmienia stanu.
4. Wartości wyliczane (terrainImprovementWorkCost, techTerrainUnlockLabels, kategorie jednostek, powerHudLabelPl) z istniejących funkcji silnika; brakującą regułę weba, która jest czystym odczytem, wolno przenieść 1:1. terrainImprovementWorkCost zależy od epoki: ustal z weba, która epoka obowiązuje na karcie, i zapisz linię.
5. Wektory z kodu weba na pinie (generator w repo, gra/ tylko przez git show): każdy z 12 kluczy, wszystkie rekordy.
6. main.ts instaluje katalog z silnika; dekoder sprawdza kształt; błąd odczytu jest widoczny (jak dla dzisiejszego katalogu), nigdy cicha zaślepka. mockCatalog.ts zostaje tylko dla testów i trybu MOCK.
7. Nietknięte: wartości dzisiejszych sekcji kreatora; istniejące testy kontraktu zielone bez zmiany asercji.
8. Mutacje: usunięty klucz, pominięty rekord, zła epoka kosztu, zaślepka zamiast błędu; każda czerwieni test.

## ALLOWLISTA
rust-port/view-model/src/ (nowy plik static_catalog.rs, eksport w lib.rs) i testy w view-model/tests/; rust-port/engine/src/domain/ (nowy plik static_catalog_view.rs i wpis w mod.rs); rust-port/engine/src/bridge.rs (addytywnie); rust-port/engine/tests/ (nowe pliki static_catalog_*; bridge_contract.rs tylko dopisanie); rust-port/engine/tests/suites/* i Cargo.toml wyłącznie jako wynik generatora; src-tauri/frontend-v2/src/controller/ (bridgeTypes.ts, bridgeTypes.typetest.ts, commands.ts, staticCatalog.ts, nowy dekoder i jego test); src-tauri/frontend-v2/src/main.ts tylko instalacja katalogu; viewmodel/types.ts tylko zawężenie typów StaticCatalogDto; dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224/.
Wymuszone przez kompilator gałęzie match poza listą: minimalnie, wymienione w raporcie.
NIE: pliki danych (*.json z danymi gry), playable.rs, state.rs (reguły: D6), render_frame.rs, city_view.rs (D3-36), src-tauri/src/** poza wymuszoną gałęzią (D3-24, D2), pre_battle_* (D3-46), ui/**, gra/, WERSJE.md, playbook.json.

## BRAMKI
engine: nowe testy w ich grupie, bridge_contract, suite_guard, --lib; view-model cargo test; client cargo check --all-targets; src-tauri cargo check --lib; clippy --all-targets -D warnings i cargo fmt --check w engine i view-model; cargo +1.88.0 check --locked w engine i view-model; front: tsc --noEmit, npm run check, node --test wszystkich *.test.mjs z src i tools; git diff --check. Wynik obok stanu PRZED.
PLIKI POMOCNICZE: tylko nazwy katalog-* w scratchDir; mutacje cofaj z kopii pliku, nie przez git checkout. CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR, usunięty po bramkach.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz „silnik tego nie ma” bez wyniku przeszukania i zakaz twierdzenia o webie bez linii z pinu. Zakaz uznania klucza za dostarczony na podstawie samej obecności pola: porównaj wartości wszystkich rekordów z webem. Raport etapu zapisz do pliku w runDir.

## PROCEDURA PRZY FAIL
Konkretny defekt i poprawka, to samo ID i ta sama gałąź; po 5 rundach LIMIT-5-EXCEEDED.
## GRANICE
R-PROC-AUTOBOT.md §9. Bez pushu, merge, PR i deployu; bez uruchamiania natywnej aplikacji.

# Stałe zapisy do każdego nowego dispatchu / operatorBrief
- WEB ROZSTRZYGA (dyspozycja właściciela 2026-12-24): zanim zadasz pytanie, sprawdź web na pinie 07d2fbd72 (git show / git grep gra/src). Jeśli web rozstrzyga, rób dokładnie jak web, bez pytania, i zapisz w raporcie plik:linia. DECISION_REQUIRED / „DO DECYZJI CZŁOWIEKA" tylko, gdy web sprawy nie rozstrzyga albo dotyczy rzeczy spoza gry. Pytanie „czy zrobić jak w webie" jest zakazane. Obowiązuje też Final Control.
- Nowy plik w engine/tests: python3 tests/suites/generate.py + suite_guard. Testy w grupie: cargo test --test suite_gNN.
- MSRV: cargo +1.88.0 check --locked.
- Przed końcem: git fetch, merge-tree z origin/rust-port-wip/civ3-claude-20261220, node tools/bramki-przed-push.mjs (1 = czerwone, 2 = niesprawdzone).
- Nowy krok/ścieżka CI: tools/bramki-przed-push.map.json. Nowy tools/dom-harness/run-*.mjs: do CI albo tools/dom-harness-ci-exceptions.json z powodem.
- Zakaz pkill/killall po wzorcu. Stopka: Co-Authored-By: Claude <noreply@anthropic.com>, bez modelu, rozstrzygnięte.
- Nowe literały MeshBatch: pole sort_point; HexDynDto: zloze_ukryte.
- Brzmienie ostateczne zasady WEB ROZSTRZYGA (zasada 13, CLAUDE.md na claude/rust-sivvrn 5dcd158c2): najpierw sprawdź kod gry webowej na pinie; jeśli jest tam konkretny sposób działania, przyjmij go bez pytania. Pytanie tylko przy konflikcie, nierozwiązanym problemie albo gdy web tego nie przedstawia.
