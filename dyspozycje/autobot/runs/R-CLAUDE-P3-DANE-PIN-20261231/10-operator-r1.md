STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-P3-DANE-PIN-20261231
GOAL: Każdy plik danych JSON pinu 07d2fbd72 ma w porcie odpowiednik zgodny treścią albo udokumentowany powód, dlaczego go nie potrzeba (tabela 41 plików).
ZMIANY/COMMIT: Tylko ten raport (dyspozycje/autobot/runs/R-CLAUDE-P3-DANE-PIN-20261231/10-operator-r1.md). Zmian w rust-port/engine, rust-port/client, src-tauri i generatorach brak. Commit: patrz sekcja NASTĘPNY KROK. Status NIE jest końcowy: dispatch wymaga pełnej tabeli 41 plików przed statusem końcowym.
TESTY: Pomiar PRZED wykonany (poniżej). Pomiar PO nie dotyczy: brak zmian kodu/danych. cargo fmt, cargo test (engine, client, src-tauri) i generate.py --check NIE_ZMIERZONO w tej rundzie (nie było zmian, które by je wymagały). Pomiar wykonany `cmp` pliku z `git show 07d2fbd72:gra/data/<plik>` względem `rust-port/engine/data/<plik>` oraz porównaniem semantycznym (json sort_keys) dla 10 plików DIFF.
BLOKADY: Decyzje, których Operator nie podejmuje samodzielnie (patrz "Różnice do rozstrzygnięcia"): (1) pola `id` obecne w portcie, a nieobecne w pinie (resources, tech, society-params); (2) słownictwo "Podatek" (pin) vs "Handel" (port) w terrain-improvements i terrain-yields; (3) brak 12 plików w porcie (decyzja, czy port ich potrzebuje). Kopiowanie pinu nad portem nadpisałoby pola `id` czytane przez silnik (`engine/src/data/*.rs`, `#[serde(rename = "id")]`), więc nie wykonano go bez decyzji.
RUNDY: 1/10
NASTĘPNY KROK: Runda 2 (albo decyzja właściciela/orkiestratora na blokady): (a) uzupełnić 10 plików DIFF o brakujące klucze pinu (ai-params, combat-params, econ-params, ui-params) i zweryfikować, czy `id` w resources/tech/society-params to celowe rozszerzenie portu; (b) zdecydować o nazewnictwie Podatek/Handel; (c) dla 12 brakujących plików sprawdzić, które port realnie czyta (poniżej: referencje w kodzie); (d) counters.json pominięty zgodnie z dispatchem (D6 poz. 63, w toku).
DEPLOY/PUSH: NIE WYKONANO

## Pomiar PRZED (pin 07d2fbd72 vs rust-port/engine/data)

Liczba plików JSON w `gra/data/` pinu: 41 (zgodnie z dispatchem). Wynik:
- SAME (identyczny bajtowo): 19
- DIFF: 10
- MISSING (brak w porcie): 12
Razem 41. Zgodne z dispatchem (SAME 19, DIFF 10, brak 12).

Polecenie: `git show 07d2fbd72:gra/data/<plik> | cmp -s - rust-port/engine/data/<plik>`.

| Plik | Status | Uwagi (zmierzone) |
|---|---|---|
| auto-battle-params.json | SAME | |
| buildings.json | SAME | |
| citizen-resource-upkeep.json | SAME | |
| city-names-pools.json | SAME | |
| civ-ai.json | SAME | |
| civ-matrix.json | SAME | |
| civ-params.json | SAME | |
| civs.json | SAME | |
| diplomacy-acceptance-points.json | SAME | |
| diplomacy.json | SAME | |
| e-start-params.json | SAME | |
| epoka-ludnosc-manpower.json | SAME | |
| map-gen-params.json | SAME | |
| miasto-params.json | SAME | |
| power-params.json | SAME | |
| terrain-combat.json | SAME | |
| terrain-movement.json | SAME | |
| units.json | SAME | |
| wonders.json | SAME | |
| ai-params.json | DIFF | Pin ma klucze `ai_wojna_armia_*` (np. `ai_wojna_armia_szuka_armii_prog_sil`, `..._promien_skupiska`, `..._ruch_domyslny`), których brak w porcie. Port 28414 B, pin 50958 B. |
| combat-params.json | DIFF | Pin ma klucze milicji (`militia_pop_fraction`, `militia_morale_fraction`, `militia_morale_min_margin_over_flee`, `militia_regen_turns`, `militia_roster`, opisy `_militia_*`), brak w porcie. |
| counters.json | DIFF (POZA ZAKRESEM) | Pin ma dodatkowy wiersz (Falangite vs Spearman, Bonus +30%, status "potwierdzone"). Plik świadomie nieruszany (D6 poz. 63, w toku). |
| econ-params.json | DIFF | Pin ma `budynek_huta_braz_epoka2_przepustowosc` (50) i `budynek_huta_braz_epoka3_przepustowosc` (75), brak w porcie. |
| resources.json | DIFF | Port ma pola `"id"` (food, wood, stone, clay, ore, iron_ore), brak ich w pinie. |
| society-params.json | DIFF | Port ma pola `"id"` (np. olympian_polytheism, roman_state_cult); tekst opisu w pierwszych zmierzonych wierszach bez różnicy poza polem `id`. Pełna weryfikacja wierszy NIE wykonana. |
| tech.json | DIFF | Port ma pola `"id"` (woodworking, masonry, agriculture, hunting). Ponadto "Odblokowuje budynek" dla jednego wiersza: pin "Warsztat kamieniarski; Mury kamienne; Stela / Pomnik", port "Warsztat kamieniarski; Stela / Pomnik" (brak "Mury kamienne"). |
| terrain-improvements.json | DIFF | Pin: "Podatek (plon heksa)" i "Podatek +2/+3/tur", port: "Handel (plon heksa)" i "Handel +2/+3/tur". Różnica nazewnicza (do rozstrzygnięcia). |
| terrain-yields.json | DIFF | Pin: "+podatek (+2)" w polu Uwagi, port: "+handel (+2)". Ta sama różnica nazewnicza. |
| ui-params.json | DIFF | Pin: etykieta "Wojna epoki", port: "Wojna epoki z udziałem gracza". Pin ma dodatkowy blok z `opts` ("Włączone"/"Wyłączone") i `descs`, którego brak w porcie. |
| army-consolidation-params.json | MISSING | Referencje w kodzie: 1. |
| building-cards-top5.json | MISSING | Referencje w kodzie: 0. |
| city-administrator-params.json | MISSING | Referencje w kodzie: 0. |
| civ-music.json | MISSING | Referencje w kodzie: 0. |
| diplomacy-aggressor-params.json | MISSING | Referencje w kodzie: 2 (w tym `rust-port/engine/tests/derived_values.rs`? NIE_ZMIERZONO, tylko liczba). |
| diplomacy-tick-params.json | MISSING | Referencje w kodzie: 3. |
| diplomacy-war-peace-params.json | MISSING | Referencje w kodzie: 8. |
| siege-engine-params.json | MISSING | Referencje w kodzie: 1. |
| tech-cards-top5.json | MISSING | Referencje w kodzie: 0. |
| war-allin-params.json | MISSING | Referencje w kodzie: 2. |
| war-rules-params.json | MISSING | Referencje w kodzie: 8. |
| war-weariness-params.json | MISSING | Referencje w kodzie: 4. |

Uwaga do "Referencje w kodzie": liczono `grep -rl <nazwa>` po `*.rs, *.ts, *.mjs, *.py` w `rust-port/` (bez node_modules). Liczba zawiera także dokumentację w komentarzach i testy, więc NIE jest dowodem, że port czyta plik. Potrzebne sprawdzenie w porcie przed decyzją o kopiowaniu.

## Różnice do rozstrzygnięcia (nie rozstrzygane przez Operatora)

1. Pola `"id"` w portcie (resources, tech, society-params i inne): engine deserializuje je opcjonalnie (`engine/src/data/buildings_tech.rs:395`, `civilizations.rs:58`, `economy_society.rs:594,889`, `units_combat.rs:55`). Kopiowanie pinu usunęłoby je. Wymaga decyzji: czy `id` to celowe rozszerzenie portu (wtedy zostawić i opisać w tabeli), czy pozostałość.
2. "Podatek" (pin) vs "Handel" (port) w terrain-improvements i terrain-yields. Nie wiadomo z pinu, czy zmiana nazwy jest celowa w porcie. Wymaga decyzji zgodnie z zasadą web najpierw: kanonem jest pin `07d2fbd72`, więc domyślnie należałoby przyjąć pin, ale port może mieć świadomą zmianę terminologii. Nie rozstrzygane tutaj.
3. Tech: wiersz "Odblokowuje budynek" bez "Mury kamienne" w portcie. Sprawdzić, czy to świadome odstępstwo.

## Zakres niewykonany w tej rundzie

- Zmiany danych (ai-params, combat-params, econ-params, ui-params, tech, resources, society-params, terrain-*) i brakujące 12 plików: NIE_ZMIERZONO w zakresie wartości, bo nie było pełnej weryfikacji wierszy. Brak zmian danych w tej rundzie.
- Derived / generate.py / `--check`: NIE_ZMIERZONO.
- cargo fmt, cargo test: NIE_ZMIERZONO (brak zmian kodu).
- Dispatch wymaga porównania wartości "w kodzie" (sprawdzić, czy wartości nie są wpisane w kod). NIE_ZMIERZONO.

## Środowisko

- Dysk `/`: 29 GB wolne (60% użycia) przed rundą.
- Worktree: `/tmp/claude-0/s/652261097068/wt-p3`, gałąź `claude-wip/p3-dane`, baza `a1175ba4c`.
- Uwaga: `00-dispatch.md` nie jest dostępny w `/home/user/The-Game` pod ścieżką z dispatchu (repo główne nie ma tego katalogu w bieżącym HEAD). Odczytano go z worktree tematu, gdzie jest zacommitowany (`59a5bc3da R-CLAUDE-P3-DANE-PIN: dispatch`).
