# OPERATOR, runda 1/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SCENA-BITWA-JEDNOSTKI-20261225
GOAL: oddziały na planszy bitwy wyglądają w porcie tak jak w webie w spoczynku, w ruchu i w ataku, i pilnują tego stałe sceny web_compare.

Wynik: oddziały są zgodne z webem. Nie znalazłem żadnej różnicy portu, więc kod renderera się nie zmienił. Doszły cztery stałe sceny, porównanie danych każdego oddziału i negatywy.

## Najpierw (a): te same armie po obu stronach

Scena podaje tylko typ jednostki, kolor właściciela, ułamek HP i morale, liczbę pocisków i ewentualnie pole. Resztę każda strona liczy sama:

- web: konstruktor prawdziwej `BattleScene` z pinu, `_placeUnits` (battleScene.ts:5276) i `_placeSiegeDefenders` (4442). Morale i amunicję strona wpisuje w jednostkę, a rysują je `_updateMoraleBar` i `_updateAmmoBar`. Pole zmienia `_moveDeployUnit` (17031);
- port: rozstawienie, kategoria, zwrot, morale i amunicja z `civ-engine` (`engine_inputs`), potem te same funkcje renderera, których używa okno.

Losowania: obrazu dotyka tylko rzut na trafienie w `_singleBlow` (8960). Pada 150 ms po starcie ciosu, a sceny zatrzymują się wcześniej. Bitwa sama się nie uruchamia. Pozostałe `Math.random` w pliku to dźwięk. Kodu weba nie zmieniałem.

## Najpierw (b): ta sama chwila

Ruch i cios zaczynają się w pełnych klatkach po 16 ms. Strona weba dostaje klatki jedna po drugiej przez własny zegar klasy i woła `_doMove` (8685) oraz `_doMeleeAttack` (9096). Port gra te same klatki przez `BattlePlayback::play_until`. Obie strony kończą na tej samej wartości `now` (592 ms i 864 ms). Inny czas zegara w webie przerywa scenę błędem.

## Najpierw (c): elementy oddziału

| element | web (battleScene.ts) | port (rust-port/renderer/src/battle) | wynik |
|---|---|---|---|
| model | 5276-5553, `buildUnitModel` | units.rs:572 `spawn_unit` | równe |
| zwrot | 1927 `dirYaw`, 8334 `_updateFacing` | units.rs:164, dynamics.rs:503 | równe |
| ramka i trzy paski | 20621 `makeUnitBars` (wołane w 4514, 4682, 5422) | units.rs:328 | równe |
| HP, morale, amunicja | 9636, 9652, 9671 | units.rs:432, 450, 467 | równe |
| chorągiew, kolor strony | 20621 (maszt i flaga), 1074 `sideColor`, 12396 | units.rs:328, 175 | równe |
| obrót pasków do kamery | 9258, 9289 | dynamics.rs:1181 `billboard_all` | równe |
| oznaczenie wodza | brak znaku w scenie 3D; `isArmyCommander` działa tylko w logice i panelach HTML | brak | równe |
| przygaszenie | `_tickFades` (9344), ale nikt nie dopisuje do `fadingUnits` (2664, 9346), więc nigdy nie działa | dynamics.rs:572, tak samo martwe | odczyt kodu |
| ukrycie po śmierci | od razu: `_startFade` → `_removeUnitFromScene` (9927, 9910) | units.rs:638 `kill_unit` | odczyt kodu, bez sceny (poz. 72) |
| ruch | 8685 | dynamics.rs:322 `MoveAnim` | równe |
| cios | 9096 | dynamics.rs:404 `MeleeLunge` | równe |

Droga okna (`src-tauri/src/gpu3d/battle.rs`, tylko czytany): budowa sceny 165, odtwarzanie 107, obrót pasków 411, rysowanie 446. To te same funkcje co w scenach. Dane oddziałów okna składa `battle_setup` (rust-port/engine/src/domain/siege_battle_apply.rs:1424).

## ZMIANY/COMMIT

Commit af70559fa65adaec55f2a568c96871764efaabe1 (gałąź lokalna claude-wip/d1-scena-bitwa-jednostki), 8 plików, wszystkie z allowlisty:

- `rust-port/renderer/tests/gpu_web_compare.rs` i `tests/gpu_web_compare/battle.rs`: cztery sceny na końcu listy, dane oddziałów, ROI, negatywy;
- `rust-port/renderer/tools/web_compare/`: `battle_entry.ts`, `engine_inputs/src/main.rs`, `reference.mjs`, `run.sh`, `README.md` (nowy rozdział „Battle units”);
- `.github/workflows/rust-renderer.yml`: lista high i opis (65 scen).

## TESTY

Progi bez zmian. Pomiar PRZED to baza: 61 scen, żadnego oddziału bitwy, zapisane skróty 122 klatek portu. Renderer się nie zmienił, więc nowe sceny mają tylko jeden wynik.

1. Kryterium 1: `run.sh all` rc 0 w medium i w high, 65 scen. Cała klatka, MAE / BAD% / SSIM:

| scena | co pokazuje | medium | high | najsłabszy ROI oddziału (medium) |
|---|---|---|---|---|
| battle_units | 12 typów, obie strony, paski od 5% do pełnych, łucznik bez amunicji, wódz | 0.34 / 0.11 / 0.9924 | 0.21 / 0.10 / 0.9936 | bars@16 4.63 / 9.97 / 0.9477 |
| battle_units_siege | obrońcy na murze i za nim, taran, łucznik i miecznik przed murem | 0.28 / 0.06 / 0.9942 | 0.13 / 0.05 / 0.9960 | bars@13 4.37 / 8.47 / 0.9584 |
| battle_units_move | wzgórza, kroki po 32-160 ms, w górę, po wzgórzach i po płaskim | 0.26 / 0.06 / 0.9941 | 0.14 / 0.06 / 0.9957 | bars@22 3.68 / 5.28 / 0.9240 |
| battle_units_attack | ciosy po 48, 112 i 144 ms, gracz się broni | 0.27 / 0.04 / 0.9935 | 0.12 / 0.04 / 0.9957 | bars@22 3.77 / 4.69 / 0.9327 |

2. Kryterium 2: strona porównuje dane przed obrazem. Dla każdego oddziału: pole, położenie, zwrot, skala, macierze modelu i pasków, szerokość, położenie, widoczność i kolor pasków, kolor strony. Największa różnica 7e-18 przy progu 1e-6, także w ruchu i w ataku. Od 11 041 do 12 614 rysowanych obiektów na scenę jest równych. Porównanie obiektów, także w czterech starych scenach bitwy, obejmuje teraz dodatkowo skrót wierzchołków, metaliczność, szorstkość, emisję, stronę ścianek i flagi materiału.
3. Kryterium 3: ROI `unit@id`, `bars@id`, `flag@id` dla każdego oddziału, którego dana część mieści się w kadrze (91 prostokątów). Negatywy czerwienieją w obu jakościach, liczba czerwonych ROI taka sama w medium i high:

| negatyw | battle_units | siege | move | attack |
|---|---|---|---|---|
| brak oddziału | SSIM 0.40 i 0.62 | 0.44 i 0.53 | | |
| zła strona | 25 ROI | 11 | 14 | 14 |
| zły zwrot | 26 | 12 | 16 | 15 |
| paski nieobrócone do kamery | 32 | 14 | 17 | 15 |
| klatka 48 ms wcześniej | | | 16 | 12 |
| złe HP (o 0.4 paska) | 11 (SSIM od 0.83) | 4 | | |
| złe morale (o 0.4 paska) | 11 (SSIM od 0.80) | | | |
| zła amunicja (odwrócony pasek) | 6 (SSIM od 0.83) | | | |

   Obraz łapie słabo dwie rzeczy, więc wskazuję test danych (sprawdzone, rc 1):
   - kolor właściciela na modelu: czerwienieje jeden ROI, o włos (0.8882 przy progu 0.90). Łapie to porównanie obiektów;
   - mały błąd paska. Amunicja przesunięta o 0.4 też czerwieniała o włos, więc ten negatyw odwraca pasek. Mniejsze błędy łapie porównanie szerokości do 1e-6.
   Tryb danych sprawdziłem w medium dla dziesięciu negatywów: strona, HP, morale, amunicja, właściciel, zwrot, brak oddziału, paski płaskie oraz inna chwila w ruchu i w ataku.
4. Kryterium 4: różnic brak, droga okna wskazana wyżej.
5. Kryterium 5: 61 dotychczasowych scen w medium i high, 122 klatki portu identyczne z bazą (sha256). Klatki weba: strona czterech starych scen bitwy się zmieniła, więc wyrenderowałem je też stroną z bazy, 8 z 8 identycznych bajtowo. Pozostałe 57 scen używa `bundle.js` o tym samym skrócie co w bazie; ich klatek weba osobno nie porównywałem.

Klatki obu stron obejrzałem dla wszystkich czterech scen. Różnic nie widzę. Scenę spoczynku oglądałem przy kamerze minimalnie bliższej niż końcowa.

Bramki: renderer cargo test 854/0, z gpu 997/0 (--test-threads=1, 0 pominięć); clippy 1.100.1 bez cech i z gpu czysto; fmt czysto; engine_inputs clippy, fmt i +1.88 czysto; renderer +1.88 check z gpu rc 0; src-tauri gpu3d clippy --all-targets rc 0 i test --lib 310/0 (10 pominiętych); client 293/0; reference.test.mjs rc 0; actionlint czysto; szybkie bramki bramki-przed-push wszystkie zielone (długie i tylko-CI nie uruchomione tym skryptem); git diff --check czysto. Po ostatniej poprawce formatowania powtórzyłem cztery nowe sceny w obu jakościach: te same skróty klatek.

## UWAGI

1. Najwęższy margines to paski w battle_units: BAD% 9.97 przy limicie 12. Pasek ma około 2,5 piksela wysokości i skośne krawędzie. Próbowałem klatki dwa razy większej: negatywy pasków słabły, a dla amunicji znikały, więc zostało 1920 × 1200.
2. Sceny dostają kroki i ciosy złożone w teście, ze zwrotem policzonym funkcjami silnika. Tego, czy silnik w prawdziwej bitwie wysyła te same akcje co web, ten temat nie sprawdza.
3. Śmierć, obrażenia, pociski, machiny w ruchu, rozkazy i zaznaczenie nie są tu pokazane (poz. 65-72).
4. Mur z cegły i rozdzielczość bufora okna z raportu D1-41 pozostają otwarte; oddziałów nie dotyczą.
5. Pierwsza próba tej rundy została przerwana bez commita. Przejąłem jej zmiany po przeglądzie. Część negatywów w medium pochodzi z niej: kod ich dotyczący się nie zmienił, a negatyw amunicji powtórzyłem po zmianie.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
