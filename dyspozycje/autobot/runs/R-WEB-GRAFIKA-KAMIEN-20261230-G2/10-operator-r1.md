# Operator, runda 1 — R-WEB-GRAFIKA-KAMIEN-20261230-G2

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-KAMIEN-20261230-G2
GOAL: jednostki epoki kamienia grupy G2 (Chaska, Estólica, Oszczepnik Zulu, Taran) w grze webowej mają grafikę na poziomie wzorcowego wojownika.

## ZMIANY/COMMIT

Commit `ebdcba9b09a2208bcaf52fece99d8f2f53ccf0c6` (gałąź lokalna `wip-gk-G2`, baza `0eca8e685`, worktree `/tmp/claude-0/s/652261097068/gk-G2`). Tylko allowlista grupy:

- `gra/src/render/kamien-avatar-g2.ts` (nowy helper: wymiary postaci, paleta, bryły singletonowe, głowa, noga, ramię, pięść, `finishUnit`),
- `gra/src/render/kamien-inka-opus5.ts` (Chaska, Estólica),
- `gra/src/render/kamien-zulu-taran-opus5.ts` (Oszczepnik Zulu, Taran).

Eksporty builderów bez zmian. `unitStaticMerge.ts`, `units.ts` i inne pliki wspólne nietknięte.

### Który builder woła gra (potwierdzone przed kodowaniem)

`gra/src/render/units.ts`: import w liniach 78-79.

| Jednostka | Dopasowanie nazwy | Builder |
|---|---|---|
| Wojownik z maczugą (Chaska) | :1691 | :1792 `buildMaceWarriorOpus5` |
| Oszczepnik (Estólica) | :1587-1588 | :2494 `buildInkaJavelineerOpus5` |
| Oszczepnik Zulu (Izijula) | :1573 | :2175 `buildZuluJavelineerOpus5` |
| Taran | :1657 (oraz zapasowo :4766) | :3247 `buildBatteringRamOpus5` |

W pomiarze liczba trójkątów z `buildUnitModel(kategoria, kolor, nazwa)` jest równa liczbie z bezpośredniego wywołania builderów, przed i po.

### Modele

Szczegółowe opisy spisane przed kodem: `05-opisy-jednostek-G2.md`.

- Chaska: unku w szachownicę, czerwony karczek, peleryna w kolorze gracza, pleciony hełm z llautu i piórami, gwiaździsta maczuga kamienna w prawej pięści, prostokątna tarcza w lewej, naramiennik po lewej.
- Estólica: llautu z pióropuszem gracza, ochrowe unku, atlatl z pociskiem w prawej pięści, 3 zapasowe w lewej i 2 w kołczanie na plecach, długi kucyk.
- Zulu: nagi tors z koralami, umutsha (przód i tył), kępki amashoba, boso, oszczep z kościanym grotem w prawej, owalna tarcza nguni z rzemieniami w kolorze gracza, skóra lamparta po lewej, isicoco, umqhele, 3 pióra.
- Taran: płozy, kozły z okrąglaków, belka z kamiennym klinem na linach, dach ze skór z pasami gracza, proporzec, drągi i liny do pchania i ciągnięcia; bez kół i metalu.

### Runda poprawek po pierwszej wersji

- v1 przekraczała budżet (Chaska 39,7 tys. trójkątów, Estólica 35,5 tys.; 29-31 materiałów): scalona paleta, mniej segmentów, usunięte niewidoczne kafle pod peleryną.
- Hełm Chaski wyglądał jak stos pudełek, llautu i czubek włosów były kanciaste: kopuła i opaski po obrysie głowy, przeszycia karczku.
- Zulu: czarny prostokąt na karku zastąpiony wygiętym płatem i kosmykami, jaśniejsza skóra, amashoba mniejsze i dwubarwne (czytały się jak zęby), mniejsze isicoco, odłamki zagrzebane pod ziemią podniesione, końce tarczy bez skręconych trójkątów.
- Estólica: pocisk odchylony na zewnątrz (grot czytał się jak kulka na pięści).
- Builder sam scala części wg materiału (`mergeUnitStaticParts`). Scena bitwy (`battle/battleScene.ts`) nie scala, więc bez tego dostałaby 336-411 meshy na figurę. `userData['perTokenGeos']` zawiera scalone geometrie; wszyscy odbiorcy (battleScene, manualBattle, unitMiniPreview) już je zwalniają.

## TESTY

Harness poza repo (esbuild + Playwright + Chromium, renderer programowy swiftshader); bez `npm run build/dev`.

### Geometria (`pomiary/stats-{przed,po}.json`)

| Jednostka | Trójkąty przed/po | Meshe z buildera przed/po | Meshe po scaleniu przed/po | Górna krawędź przed/po | Promień po | Budowa żetonu ms przed/po |
|---|---|---|---|---|---|---|
| Chaska | 1308 / 31296 | 100 / 19 | 19 / 19 | 0,852 / 0,747 | 0,304 | 2,05 / 5,3 |
| Estólica | 1112 / 29260 | 85 / 17 | 18 / 17 | 0,917 / 0,737 | 0,291 | 1,21 / 4,1 |
| Zulu | 1342 / 31854 | 86 / 13 | 17 / 13 | 0,738 / 0,727 | 0,294 | 1,14 / 4,1 |
| Taran | 1244 / 28906 | 85 / 13 | 14 / 13 | 0,61 / 0,638 | 0,328 | 0,83 / 5,5 |

Spód tabliczki statystyk to ok. 0,772. Przed zmianą Chaska i Estólica go przebijały, po zmianie wszystkie cztery są poniżej.

### Koszt klatki (40 żetonów, 1280x720, renderer programowy, 4 CPU, po 3 przebiegi, mediana ms)

| Wariant | Przed | Po | Draw calls przed/po | Trójkąty przed/po |
|---|---|---|---|---|
| bez LOD | 51,2 / 61 / 55,8 (powtórka 86,8 / 82,7 / 60,5) | 309,6 / 309,5 / 332,1 | 680 / 620 | 50 tys. / 1,21 mln |
| z SmallPartLod (dystans 8) | 45,8 / 40,1 / 38,9 | 379,6 / 288 / 300 | 630 / 610 | 45 tys. / 1,00 mln |

Czas klatki w rendererze programowym wzrósł ok. 4-8 razy (zależnie od przebiegu bazy i wariantu). Koszt na GPU: NIE_ZMIERZONO.

### Typy i testy repo (baza kontra po, na kopiach drzewa)

- `tsc --noEmit -p .`: 40 błędów przed i 40 po, identyczny zbiór, żaden w plikach `kamien-*`.
- `memory-static-geometry-pool-test --gra`: 18/0 i 18/0.
- `memory-static-material-pool-pixel-test`: 7/0 i 7/0.
- `memory-static-model-pool-pixel-test`: 6/0 i 6/0.
- `memory-unit-static-merge-test`: 9/0 i 9/0.
- `small-part-lod-test`: 24/0 i 24/0.
- `unit-card-3d-preview-coverage-test`: exit 1 na bazie i po, identyczny log (esbuild bez loadera dla `.webp`); błąd zastany.
- `git diff --check`: czysto.

### Dowód wizualny (`zrzuty/`)

`<jednostka>-przed.png` i `-po.png`: 5 widoków (przód 3/4, tył 3/4, bok, przód i tył z kamery gry 52°). `szereg-gra-{przod,tyl}-{przed,po}.png`: czytelność z oddali. `<jednostka>-zbl-po.png`: zbliżenia.

Ocena wzrokowa Operatora: broń w pięściach, naramienniki po stronie tarczy, kolor gracza czytelny, plecy dopracowane, rażących przenikań nie widać. Automatycznego testu przecięć brył nie ma.

## Uwagi dla Evaluatora

1. Koszt klatki (wyżej) przy 40 takich figurach jest wyraźnie wyższy; dispatch dopuszcza ok. 30 tys. trójkątów na figurę, ale wynik na prawdziwym GPU trzeba sprawdzić w grze.
2. Chaska (31,3 tys.) i Zulu (31,9 tys.) są lekko ponad 30 tys.
3. W scenie bitwy każdy żeton ma teraz własne scalone geometrie (ok. 670-730 kB na figurę, wyliczone z buforów), wcześniej współdzielił singletony. Na mapie `GeometryContentPool` współdzieli je między identycznymi żetonami. Zużycia pamięci w dużej bitwie nie zmierzono.
4. Zrzuty pochodzą z harnessu, nie z uruchomionej gry.
5. `frame-po2.json` (pomiar z wcześniejszej wersji) nie został skopiowany; `frame-przed2.json` to powtórka bazy.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
