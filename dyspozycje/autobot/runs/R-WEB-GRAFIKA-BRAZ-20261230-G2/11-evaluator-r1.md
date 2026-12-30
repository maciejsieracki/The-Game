STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-G2
GOAL: modele jednostek epoki brązu (łucznik nubijski, konnica, taran okuty) o jakości co najmniej 5-6/10, w klockowym stylu F1041.
ZMIANY/COMMIT: oceniany 23475936d5228f3ec2add55dc1ced8e7f5a85612 (kod 8fbc130b3), baza 1fb7d8a1a. Evaluator nie zmieniał kodu i nie commitował.
RUNDY: 1/10
DEPLOY/PUSH: NIE WYKONANO

## Zakres
- Diff 1fb7d8a1a..23475936d: 15 plików, tylko 3 pliki modeli w gra/src/render i katalog runu. Zgodne z allowlistą. units.ts, pliki wspólne i logika gry bez zmian. `git diff --check` bez uwag.
- Nazwy eksportów bez zmian, więc wpięcie w units.ts działa bez edycji. Stare modele nie miały animacji ani nazwanych części, więc scalenie siatek niczego nie psuje.

## TESTY (własny świeży worktree, stan PO, chyba że zaznaczono)
- `npx tsc --noEmit -p .`: rc=0. PRZED nie uruchamiałem.
- memory-unit-static-merge-test: 9/0, S2 draw calle 3582 przy limicie 4248.
- memory-static-geometry-pool-test (na kopii gra): 18/0.
- memory-static-material-pool-pixel-test: 7/0. memory-static-model-pool-pixel-test: 6/0.
- unit-renderer-overlay-sync-test: 17/0. rydwan-konnica-x2-test: PASS, 548 asercji.
- unit-card-3d-preview-coverage-test: rc=1 (brak loadera .webp w teście). Na kopii z dodanym loaderem .webp/.png/.jpg: rc=0, 18 PASS, 0 FAIL. Modele nie psują kart.
- map-models-scale-2x-test: 150 PASS / 135 FAIL. FAIL dotyczą złóż, wzgórz, gór i ulepszeń, żaden nie dotyczy tych trzech jednostek. Porównania z bazą sam nie zmierzyłem (moja próba padła, bo test wymaga repozytorium git).
- Pomiary harnessem Operatora, przebudowanym u mnie: draw calle 22/19/12 -> 4/4/4, trójkąty 1052/1572/1600 -> 25692/27678/29968, LOD d=12 16628/22146/22688. Identyczne z raportem. Draw calle i trójkąty tłumu też identyczne.
- Czas klatki tłumu (SwiftShader): u mnie 2,6-4,0 razy wolniej (155,6->588,5; 123->495,9; 116,3->461,5; 107,9->278,7 ms). Raport Operatora podaje 4-6 razy. Różnica to maszyna i szum. Czas GPU: NIE_ZMIERZONO.
- Zrzuty przed/po dla trzech jednostek są w katalogu runu. Obejrzałem je i własne rendery. Jakość jest wyraźnie wyższa niż przed, styl zgodny z F1041.
- Kolor gracza: działa dla 4 kolorów (szarfa i lotki; czaprak i opaska czapki; proporzec, płachta i opaski kłody).

## Ustalenia do naprawy (Obrona)
1. gra/src/render/braz-konnica-opus5.ts:113-120 (grzywa). Dziewięć kępek nie tworzy "grzywy-szczotki" z opisu (opisy-jednostek.md:32). Widać rząd osobnych listków nad grzywą, z niebem pomiędzy. Pierwsza i ostatnie 2-3 kępki wiszą w powietrzu, środkowe ledwie dotykają czubkiem. Analiza spójności siatek wykryła 2 oderwane elementy (szczeliny ok. 0,015 i 0,019 j.a.). Widać to też na zrzucie przód/bok. Przyczyna: przesunięcie (y+0,06, z-0,038) daje ok. 0,067 wzdłuż normalnej, czyli całą półgrubość grzywy (t=0,07), a na końcach taper zmniejsza ją do 0,55-0,75. Poprawka: zatopić nasady w grzywie zależnie od lokalnego taper (np. przesunięcie do ok. 0,7 lokalnej półgrubości) i zagęścić kępki lub dać ciągły postrzępiony grzebień. Po poprawce zrzut z boku z bliska bez prześwitów pod kępkami. Wartości nie testowałem.
2. gra/src/render/braz-taran-opus5.ts:232 (funkcja gable, wywołania 234-235). Kremowe ściegi są w całości ukryte wewnątrz płyty szczytu: ścieg ma głębokość z±0,006, płyta z±0,0295 (0,035 plus bevel 0,012), ten sam środek z. Wszystkie 12 ściegów jest niewidoczne, a opis (opisy-jednostek.md:48) zapowiada szwy. Poprawka: wysunąć je na zewnętrzne lico (tył z-0,032, przód z+0,032). Liczba trójkątów się nie zmieni; taran ma 29968 przy budżecie 30000.

## Uwagi bez wymogu poprawki (dla właściciela)
- Trójkąty rosną 16-24 razy względem starych modeli. To poziom jednostek F1041 (28196 / 23836 / rydwan 28770) i każda jednostka mieści się w 30000, a draw calle spadają o 67-82%. Uznaję, że przy wymaganym stylu F1041 nie jest to wada tego tematu, ale kryterium "bez rażącego wzrostu" właściciel powinien ocenić świadomie. Klatka tłumu 150 żetonów na programowym rendererze jest kilka razy wolniejsza.
- units.json: "Konnica" ma epokę "Żelazo". Potwierdzone, danych nie ruszano.
- Miniatura karty 80x80 ucina grot włóczni Konnicy. Stary model też był ucięty (to nie regres), a unitMiniPreview jest poza allowlistą.
- W bitwie czubek masztu tarana (0,750) wystaje minimalnie ponad HPBAR_Y=0,72 (battleScene.ts:1065). Pozostałe modele przekraczały tę wysokość już wcześniej. Drobiazg.
- Taran bez załogi, tak jak poprzednio.

## BLOKADY
Brak.

## NASTĘPNY KROK
Obrona (ten sam model co Operator) poprawia punkty 1 i 2, potem Final Control.
