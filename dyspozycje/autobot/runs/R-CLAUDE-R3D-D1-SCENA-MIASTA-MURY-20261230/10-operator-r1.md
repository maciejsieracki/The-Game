STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SCENA-MIASTA-MURY-20261230
GOAL: miasto z palisadą i z murem wygląda na mapie portu jak w webie w obu epokach modeli, pilnują tego stałe sceny.

ZMIANY/COMMIT: 72a5fb6a98e46f4bf3f9d6509e7886755b10af15 (worktree wt-mury, gałąź claude-wip/d1-scena-miasta-mury).
Kod renderera (rust-port/renderer/src) bez zmian: nie znalazłem różnic portu względem weba.
- rust-port/renderer/tests/city_walls_web_parity.rs (nowy) i tests/fixtures/city_walls/{gen.ts, walls.json, README.md}
- rust-port/renderer/tests/gpu_web_compare/walls.rs (nowy moduł); tests/gpu_web_compare.rs (podpięcie, sceny na końcu listy)
- rust-port/renderer/tools/web_compare/entry.ts (getCiv, ownerColorFn, getWallKind, hideStatChips ze scene.json), run.sh, README.md
- .github/workflows/rust-renderer.yml (sceny na końcu listy high, opis, liczba 66 -> 69)

(a) TABELA MODELI (pin 07d2fbd72)
Skąd web bierze dane: wallKind = cityFortificationKind(zbudowane budynki), 'mur' -> 'stone' (gra/src/main.ts:2961-2965, game/city-fortification.ts:29-35); era = empireEpochForOwner (main.ts:2949); civ = ikonaIdToBronzeCiv (main.ts:2955); level = populacja obcięta do 1..10 (main.ts:2956-2959); kolor = civColorFn (main.ts:2978).
Wybór modelu: web render/cities.ts:232-250; port src/models/cities/renderer.rs:292 (build_settlement_model_for_style), :269 (city_variant).

| era | cywilizacja | wallKind | web (plik:linia) | port (plik:linia) | różnica |
|---|---|---|---|---|---|
| 1 | dowolna | none | buildMiastoKamien, cities.ts:250 | renderer.rs:316 (mur: with_walls = false) | brak |
| 1 | dowolna | stone, palisada | jeden wal Biskupin, miasto-kamien.ts:624 (mur: withWalls) | renderer.rs:316, kamien.rs:1016 | brak |
| 2, 3+ | Grecja i każda poza Rzymem | none | buildMiastoBrazGrecja, miasto-braz.ts:818, :871 | braz.rs | brak |
| 2, 3+ | Grecja / inne | stone | murCyklopowy, miasto-braz.ts:830 | braz.rs:1282 | brak |
| 2, 3+ | Grecja / inne | palisada | buildPalisadaWal, miasto-braz.ts:831 | braz.rs:1285 | brak |
| 2, 3+ | Rzym | none | buildMiastoBrazRzym, miasto-braz.ts:842 | braz.rs | brak |
| 2, 3+ | Rzym | stone | walAgger, miasto-braz.ts:854 | braz.rs:1307 | brak |
| 2, 3+ | Rzym | palisada | buildPalisadaWal, miasto-braz.ts:855 | braz.rs:1310 | brak |

Poziom 1..10 to osobna kompozycja w każdym wariancie (fazy muru 1-3, 4-6, 7-10). Razem 8 wariantów x 10 poziomów; potwierdza to test web_wall_variants_are_eight na haszach z weba.

(b) Czy któraś różnica daje dziś czerwony test lub scenę: nie. Przed zmianą żadna z 66 scen nie miała miasta z murem ani palisadą. Modele z murem sprawdzał tylko cities_web_parity (fixture z edb8fb56; miasto-kamien.ts i miasto-braz.ts nie zmieniły się od edb8fb56 do pinu).

Uwaga poza allowlistą (nie dotyczy okna gry): src/session_map/objects.rs:241-245 synchronizuje miasta z domyślnymi opcjami (bez ery, muru i koloru właściciela). Okno gry idzie inną drogą (client MapScene -> view/frame.rs -> CityInputs::sync_with_revolt), która te pola przenosi.

TESTY
PRZED (baza 8ba21a0e1): run.sh all medium 66/66 PASS, high 66/66 PASS.
PO:
- run.sh all: medium 69/69 PASS (rc 0), high 69/69 PASS (rc 0); progi bez zmian.
- 66 dotychczasowych scen: rust.png identyczne bajtowo z bazą, medium 66/66 i high 66/66.
- city_walls_web_parity: 540/540 modeli równych webowi (struktura, transformacje lokalne i macierze świata, geometria, materiały i kolory), przez view::CityInputs z DTO; 2/2 testy zielone.
- Mutacje renderer.rs (cofnięte kopią pliku): palisada bez muru w erze 1 -> 60/540 czerwonych; palisada bez muru w brązie -> 120; mur zamiast palisady w brązie -> 120; zgubiony kolor właściciela w brązie -> 360.
- cargo test --locked: 856 passed, 0 failed, 2 ignored. --features gpu --test-threads=1: 1000 passed, 0 failed, 3 ignored.
- cargo +1.100.1 clippy -D warnings (oba warianty) i fmt --check: OK. Pierwszy przebieg wykazał formatowanie w dwóch nowych plikach i 2 lint-y w walls.rs; poprawione. Testy cargo i cargo +1.88 check (rc 0) biegły przed tą kosmetyczną poprawką; po niej powtórzone fmt, clippy gpu i sceny walls_* (rust.png i scene.json identyczne).
- actionlint rc 0; check-web-compare-high rc 0 (69/69); git diff --check OK; i18n-kod-en rc 0 (0 trafień, 5 ostrzeżeń na słowo "MIASTA" z ID tematu i na nazwy plików weba miasto-*.ts).
- bramki-przed-push (szybkie): czerwonych brak; nie sprawdzone: frontend-v2-szybkie i frontend-v2-newgame-rust-path (brak node_modules; frontendu nie zmieniałem), actionlint w skrypcie (uruchomiony osobno). src-tauri i rust-port/client nie uruchamiane, bo src bez zmian.

SCENY (po 6 miast; dwa rodzaje muru w trzech fazach rozmiaru; kolory cywilizacji inne niż domyślne)
- walls_stone_age (era 1), walls_greek (era 2, także "egipt" jako zestaw grecki), walls_rome (w tym jedno miasto ery 3).
- ROI: city@ (model), wall@#0..2 (lewy, przedni i prawy sektor muru), owner@ (części w kolorze właściciela); w high także shadow:city@.
- Sceny bez plakietek (hideStatChips): w bliskim rzędzie plakietka zasłaniała model własnego miasta. Plakietki porównują sceny cities*.
- Najgorsze ROI SSIM: medium 0.9262 (owner@9,8, walls_greek), high 0.9386 (owner@10,6, walls_rome).
- Obejrzałem klatki web i Rust obok siebie dla trzech scen: palisada, mur cyklopowy i agger widoczne i zgodne.

NEGATYWY (WEB_COMPARE_WALLS, tylko klatka Rust); ROI czerwone / wszystkie, medium i high:
| wartość | walls_stone_age | walls_greek | walls_rome |
|---|---|---|---|
| missing (brak muru) | 27/30, 32/36 | 26/30, 32/36 | 25/30, 32/36 |
| stone_for_palisade (mur zamiast palisady) | 0/30, 0/36 | 14/30, 17/36 | 13/30, 16/36 |
| era (zła era) | 30/30, 36/36 | 30/30, 35/36 | 30/30, 36/36 |
| colour (zły kolor) | 5/30, 5/36 | 6/30, 6/36 | 6/30, 5/36 |
- missing i era: czerwone wszystkie 6 miast w każdej scenie (przy missing wszystkie 18 ROI wall@).
- stone_for_palisade: czerwone wszystkie 3 miasta z palisadą (city@ i 9 wall@). W walls_stone_age zielony zgodnie z webem: era 1 ma jeden model dla obu rodzajów (cities.ts:250).

UWAGI
1. Kolor właściciela zajmuje w modelu kilka pikseli (flaga, kalenica). Dopełnienie koloru czerwieni każdą scenę w obu jakościach, ale nie każde miasto: walls_stone_age 4/6 miast, walls_greek 6/6, walls_rome medium 6/6 i high 5/6. Kolor każdego modelu sprawdza dodatkowo test danych.
2. Liczba scen w nazwie kroku high i w README zmieniona z 66 na 69 w istniejących wierszach; przy scalaniu z równoległymi tematami trzeba ją przeliczyć. Same nazwy scen są dopisane na końcu list.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
