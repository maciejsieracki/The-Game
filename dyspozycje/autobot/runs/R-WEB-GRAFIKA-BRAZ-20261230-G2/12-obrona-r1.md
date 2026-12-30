STATUS: PASS
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-G2
GOAL: modele jednostek epoki brązu (Łucznik nubijski, Konnica, Taran okuty) w jakości co najmniej 5-6/10, w klockowym stylu F1041. Ocenę jakości wystawia właściciel.

ZMIANY/COMMIT: ee97ea912ae4281cd43d02a84b88d260ad109db5 (kod, harness, pomiary, zrzuty, raport Evaluatora; ten raport w następnym commicie). Gałąź claude-wip/braz-G2, baza rundy 23475936d5228f3ec2add55dc1ced8e7f5a85612.
- gra/src/render/braz-konnica-opus5.ts: nowa funkcja maneComb (linia 98) i grzywa w liniach 141-145.
- gra/src/render/braz-taran-opus5.ts: ściegi szczytów w liniach 232-234.
- Katalog runu: harness/entry.ts i harness/run.mjs (widoki zbliżeń, opcja close), nowy harness/sprawdz.mjs, zrzuty/{konnica,taran}-zblizenie.png, odświeżone zrzuty i pomiary.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ. Kępki wisiały nad grzywą (potwierdzone na zbliżeniu przed poprawką). Dziewięć brył tuft zastąpił jeden ząbkowany grzebień: 13 zębów w jednym wielokącie, nasada na 0,2 i doliny na 0,75 lokalnej półgrubości pasa (z jego taperem), więc leżą wewnątrz pasa (braz-konnica-opus5.ts:92-118 i 141-145). Dowód liczbowy (harness/sprawdz.mjs, 401 promieni od osi pasa na zewnątrz): PRZED (8fbc130b3) 121 promieni z przerwą, największa 0,0836 j.a.; PO 0 promieni z przerwą. Dowód obrazowy: zrzuty/konnica-zblizenie.png (bok lewy, bok prawy, 3/4), bez nieba pod zębami.
2. PRZYJMUJĘ. Płyta szczytu sięga 0,0295 od z (0,035/2 + bevel 0,012), ścieg 0,006, więc był w całości w środku. Teraz zSew = z + Math.sign(z) * 0.032 (braz-taran-opus5.ts:232-234). Dowód (sprawdz.mjs, promień z zewnątrz na środek ściegu): PRZED widocznych 0 z 12, PO 12 z 12. Zrzut zrzuty/taran-zblizenie.png pokazuje po 6 ściegów z tyłu i z przodu. Trójkąty tarana bez zmian: 29968.

## TESTY (stan po poprawce)
- npx tsc --noEmit -p . (w gra): rc=0.
- memory-unit-static-merge-test: 9/0, S2 draw calle 3582.
- memory-static-geometry-pool-test (na kopii gra, --gra): 18/0.
- memory-static-material-pool-pixel-test: 7/0. memory-static-model-pool-pixel-test: 6/0.
- unit-renderer-overlay-sync-test: 17/0. rydwan-konnica-x2-test: PASS, 548 asercji.
- unit-card-3d-preview-coverage-test (na kopii z dodanym loaderem .webp/.png/.jpg): 18/0. W drzewie nie był zmieniany.
- map-models-scale-2x-test: nie uruchamiany w tej rundzie (dotyczy złóż i ulepszeń, nie tych modeli).
- git diff --check: rc=0.
- npm run build / npm run dev w gra/: nie uruchamiane. node_modules po testach usunięte.

## POMIARY (pomiary/stats.json, crowd.json)
- Konnica: trójkąty 27678 -> 27602; przy LOD d=12 22146 -> 22430 (jeden duży grzebień nie jest chowany z oddali jak małe kępki). Draw calle 4.
- Taran: 29968 bez zmian. Łucznik nubijski: 25692 bez zmian. Wszystkie w budżecie 30000.
- crowd.json odświeżony (czasy klatki SwiftShader są z tego przebiegu i różnią się od liczb w raporcie Operatora; wnioski te same).

## Uwagi
- Uwagi Evaluatora "bez wymogu poprawki" (wzrost trójkątów, epoka Konnicy w units.json, ucięty grot na karcie, maszt ponad pasek HP, brak załogi) zostają do oceny właściciela; nic tu nie zmieniałem.

BLOKADY: brak.
RUNDY: 1/10.
NASTĘPNY KROK: Final Control, potem ocena wyglądu przez właściciela. Bez merge i bez deployu.
DEPLOY/PUSH: NIE WYKONANO
