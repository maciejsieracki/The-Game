# R-CLAUDE-P3-DANE-PIN-20261231 — dispatch

DOMAIN: GAME · P3 (P3.5–P3.7 dane, P3.13 bramka). Właściciel 2026-12-31: domknąć P3 na 100%.
BAZA: a1175ba4c. Źródło danych: wyłącznie `git show 07d2fbd72:gra/...` (pin); nie czytaj gra/ z drzewa.

## GOAL
Każdy plik danych JSON pinu 07d2fbd72 ma w porcie odpowiednik zgodny treścią albo udokumentowany, sprawdzony powód, dlaczego go nie potrzeba.

## Stan z przeliczenia (zweryfikuj sam)
41 plików JSON pinu; identycznych z rust-port/engine/data: 19. Różne: ai-params, combat-params, counters, econ-params, resources, society-params, tech, terrain-improvements, terrain-yields, ui-params. 12 brakuje (m.in. war-rules, siege-engine, diplomacy-*, civ-music).

## Zakres
- W zakresie: D6 poz. 51, 62, 64, 65, 66, 67 (opisy w dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md), resources, society-params, terrain-yields i brakujące 12.
- POZA zakresem: counters.json (D6 poz. 63, w toku) — nie ruszaj pliku ani derived dla counters.
- Dane pochodne i wektory tylko z generatorów (DEC-10). Gdy generator nie odtwarza formatu — opisz, nie pisz ręcznie.
- Brakujący plik kopiuj tylko, gdy port go potrzebuje lub wymaga tego kryterium P3; sprawdź, czy wartości nie są wpisane w kod (wtedy wypisz różnice wartości).

## Kryteria końca
Tabela 41 plików: status zgodny/pominięty z powodem, z poleceniem porównującym; cargo fmt czysto; cargo test --no-fail-fast w rust-port/engine, rust-port/client, src-tauri bez nowych czerwonych (zmiana oczekiwań testów tylko gdy wynika z wartości pinu, z odnośnikiem); zestawy testów z generate.py (+ --check).
CARGO_INCREMENTAL=0 CARGO_PROFILE_DEV_DEBUG=0 CARGO_PROFILE_TEST_DEBUG=0, CARGO_TARGET_DIR w scratch tematu.
Duży zakres wolno domykać porcjami w kolejnych rundach; status końcowy tylko przy pełnej tabeli.

## Allowlista
rust-port/engine/**, rust-port/client/** i src-tauri/** (tylko testy/DTO wynikające z danych), generatory w rust-port/tools lub tools (tylko do danych), ten katalog runu. Bez gra/, bez push/merge/deploy.

## Dopisek działu D6 (temat przejęty od orkiestratora 2026-12-31)

Po r2 operatora brak Evaluatora i FC. Wip scalony do gałęzi (commit 94fa12b48b; counters.json z D6-63 jest już na wip — tabela 41 plików ma go liczyć jako zgodny, jeśli jest zgodny).
Rozstrzygnięcia według webu (pin), bez pytania właściciela:
1. lodzie_rybackie 2/3/3 -> 6/6/6 wraz z wektorami ekonomii (regeneracja z pinu).
2. 5 wierszy tech.json z pinu wraz z wektorami p6_1b i p6_tura_ai_c (regeneracja z pinu).
Potem domknij tabelę 41 plików (ostatnie przeliczenie: 9 różnych, 12 brakujących — zweryfikuj). ui-params/ai-params/combat-params/econ-params (D6 poz. 51, 64-67) są w zakresie tego tematu zgodnie z dispatchem.

## Dopisek D6 po rundzie 4 (decyzja działu, rozstrzyga web — bez pytania właściciela)
a) Brąz według epoki: przenieść do portu jak web (poz. 67 rejestru: budynek_huta_braz_epoka2/3_przepustowosc, converters.ts:89-102;
   turn_economy_resources.rs), usunąć ai_rush_jednostka_rezerwa_zlota i ai_rush_jednostka_max_na_ture, potem zregenerować
   wektory q3/q5/q6/empirefood/repin z pinu i storage-caps.json (dopisek przy poz. 67). Test produkcji brązu w epoce 2 i 3.
b) Zbadać 12 BRAK i domknąć ROZNI (ai-params, combat-params, ui-params) wg opisów poz. 51, 62, 64-67. Brakujące logiki nie
   wymyślać; gdy to duży osobny port, opisać z plikiem i linią weba jako "pominięty z powodem + pozycja do rejestru".
c) 42 testy gpu3d to brak sterownika Vulkan: uruchamiać z VK_ICD_FILENAMES=/opt/lavapipe/lvp_icd.json.
