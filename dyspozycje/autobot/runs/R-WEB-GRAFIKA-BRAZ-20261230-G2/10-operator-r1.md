STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-G2
GOAL: modele jednostek epoki brązu (Łucznik nubijski, Konnica, Taran okuty) w jakości co najmniej 5–6/10, w tym samym klockowym stylu co jednostki epoki kamienia z F1041. Ocenę jakości wystawia właściciel.

ZMIANY/COMMIT: 8fbc130b342ada65d6b99182e497ce4c858fcade (kod, opisy, harness, pomiary, zrzuty; ten raport w następnym commicie). Gałąź claude-wip/braz-G2, baza 1fb7d8a1a.
- gra/src/render/braz-lucznik-nubijski-opus5.ts: przebudowany. Ciemna skóra, kręcone włosy, pióro w opasce, długi łuk prosty w naciągu, grot z brązu, kołczan, tarcza skórzana na plecach, przepaska z frędzlami, boso. Kolor gracza: szarfa na biodrach i lotki.
- gra/src/render/braz-konnica-opus5.ts: przebudowana. Mały koń bułany w kroku, rząd z wędzidłem, bez siodła i strzemion, jeździec w tunice i filcowej czapce z włócznią i sztyletem. Kolor gracza: czaprak i opaska na czapce.
- gra/src/render/braz-taran-opus5.ts: przebudowany. Cztery pełne koła z desek, kozły, dach ze skór z łatami, kłoda na linach i skórzanych kołyskach, głowica i okucia z brązu, dyszel, drągi do pchania. Kolor gracza: proporzec, płachta na burcie +X, dwa oploty na kłodzie (te same miejsca co przedtem).
- Nazwy eksportów, units.ts, pliki wspólne z epoką kamienia i logika gry bez zmian. Trzy modele importują kamien-ksztalty-g3.ts (zestaw brył z F1041).
- Nowych plików w gra/ i gra/tools nie ma.
- Katalog runu: opisy-jednostek.md (napisany przed kodem, potem poprawione trzy zapisy: dwa kolory Nubijczyka i strona płachty tarana), harness/, pomiary/, zrzuty/.

TESTY (PRZED = 1fb7d8a1a, PO = ten commit):
- npx tsc --noEmit -p . (w gra): PRZED rc=0, PO rc=0.
- memory-unit-static-merge-test: PRZED 9/0, PO 9/0. S2 (draw calls) 3664 -> 3582 przy limicie 4248; S1 meshe A/B 7839/2729 -> 7283/2647; S4 picking 170/170.
- memory-static-geometry-pool-test (na kopiach gra): PRZED 18/0, PO 18/0.
- memory-static-material-pool-pixel-test: PO 7/0. memory-static-model-pool-pixel-test: PO 6/0. unit-renderer-overlay-sync-test: PO 17/0. rydwan-konnica-x2-test: PO PASS (548 asercji). Te cztery uruchomione tylko PO.
- unit-card-3d-preview-coverage-test: rc=1 PRZED i PO. Błąd budowania (esbuild nie ma loadera dla .webp), test nie dochodzi do modeli. Usterka sprzed tego tematu.
- map-models-scale-2x-test: 150 PASS / 135 FAIL przed i po, ten sam zestaw FAIL (dotyczy m.in. złóż). Usterka sprzed tego tematu.
- npm run build / npm run dev w gra/: nie uruchamiane.
- Kolor gracza: sprawdzony dla 4 kolorów (zrzuty/kolory-gracza.png).
- Zrzuty przed/po (przeglądarka Chromium, SwiftShader): zrzuty/{nubijczyk,konnica,taran}-przed-po.png.

POMIARY na żeton (pomiary/stats.json):

| Jednostka | draw calle przed -> po | trójkąty przed -> po | przy LOD d=12 po | wysokość przed -> po (HEX_R) | promień przed -> po |
|---|---|---|---|---|---|
| Łucznik nubijski | 22 -> 4 | 1052 -> 25692 | 16628 | 0,871 -> 0,742 | 0,309 -> 0,381 |
| Konnica | 19 -> 4 | 1572 -> 27678 | 22146 | 0,782 -> 0,783 | 0,405 -> 0,373 |
| Taran okuty | 12 -> 4 | 1600 -> 29968 | 22688 | 0,641 -> 0,750 | 0,331 -> 0,398 |

Dla porównania, mierzone tym samym sposobem modele z F1041 i rydwan: Egipcjanin 28196, Sumer 23836, rydwan z wołami 28770 trójkątów.

TŁUM 150 żetonów (po 50 z każdego typu, pomiary/crowd.json):

| odległość, LOD | draw calle przed -> po | trójkąty przed -> po | mediana klatki przed -> po |
|---|---|---|---|
| 9, bez LOD | 2159 -> 502 | 0,18 mln -> 3,58 mln | 101 -> 572 ms |
| 9, z LOD | 2009 -> 502 | 0,17 mln -> 2,77 mln | 102 -> 445 ms |
| 20, bez LOD | 2650 -> 600 | 0,21 mln -> 4,17 mln | 77 -> 495 ms |
| 20, z LOD | 1950 -> 550 | 0,14 mln -> 2,22 mln | 68 -> 278 ms |

UWAGI DLA WŁAŚCICIELA I EVALUATORA:
1. Trójkąty rosną 16–24 razy względem starych modeli. Jest to poziom jednostek z F1041, a draw calle spadają o 70–80%. Na programowym rendererze klatka tłumu jest 4–6 razy wolniejsza; czas na karcie graficznej NIE_ZMIERZONO. Czy to „rażący wzrost” z kryterium, rozstrzyga ocena; jeśli tak, następna runda może ściąć detal (włosy, łaty, śruby, wiązania).
2. units.json podaje dla jednostki „Konnica” epokę „Żelazo” (pomiary/mapping.json), a dispatch i nagłówek pliku mówią o brązie. Danych nie zmieniałem.
3. Taran nie ma załogi (poprzedni model też jej nie miał). Dodanie pchających figur to osobna decyzja, koszt ok. kilkunastu tysięcy trójkątów na figurę (szacunek).
4. Taran jest dłuższy (0,574 -> 0,748 HEX_R) i szerszy (0,349 -> 0,471); promień 0,398 mieści się w heksie.
5. Tekst zadania workflow mówi „NIE zmieniasz gra/”, a allowlista dispatchu to właśnie pliki gra/src/render/braz-*.ts. Zastosowałem dispatch; web poza tym worktree nietknięty.
6. Do pomiarów zrobiłem npm ci w gra/ własnego worktree; node_modules usunięte po testach, package-lock bez zmian.
7. Pliki .braz-taran-preview-entry.ts, którego wymaga gra/tools/build-braz-taran-preview.cjs, nie ma w gra/tools; narzędzia nie uruchamiałem.

BLOKADY: brak.
RUNDY: 1/10.
NASTĘPNY KROK: Evaluator, potem Final Control; po nich ocena wyglądu przez właściciela. Bez merge i bez deployu; port do Rust dopiero po akceptacji.
DEPLOY/PUSH: NIE WYKONANO
