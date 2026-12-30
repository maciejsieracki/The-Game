STATUS: PASS-WITH-NOTES
DOMAIN: GAME (web, grafika jednostek epoki brązu)
TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-G6
GOAL: Włócznik sumeryjski, Gwardia Królewska Sumeru, Łucznik akadyjski, Łucznik asyryjski, Gwardia Ishtar i Wojownik babiloński mają jakość co najmniej 5-6/10, w klockowym stylu jednostek epoki kamienia z F1041, z działającym kolorem gracza.

Oba zarzuty Evaluatora przyjęte i naprawione. Ocena 5-6/10 należy do właściciela.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ — zrzuty „przed” z 146c79b14 potwierdziły oderwaną belkę bokobroda, gołą skórę, poszarpaną plamę z tyłu i węzeł jako osobną kulę (`zrzuty/obrona-r1-glowy.png`). Poprawka w `gra/src/render/braz-mez-avatar.ts`: usunięta bryła bokobrodów w `curledBeard` i stara bryła włosów w `napeHair`; nowe `hairPoint` (linia 264) i `hairShell` (287) budują jedną powłokę równoległą do głowy (ten sam zaokrąglony box odsunięty o `HAIR_T = 0.022`, linia 257) od skroni przez bok do karku, z domkniętym brzegiem (`edge`, 301). Węzeł spłaszczony i przysunięty (`ell(0.18, 0.12, 0.085)`, z = -0.265, linia 340). Na zrzutach „po” (yaw 90, -100, 130, cztery jednostki z brodą) brak prześwitu skóry za linią włosów i brak poszarpanej krawędzi.
2. PRZYJMUJĘ — mój pomiar tą samą kamerą co `ui/unitMiniPreview.ts` dał przed poprawką te same liczby: 1,048 i 1,01. Poprawka: `braz-sumer-jednostki.ts:223` `spear(r, fl, 0.82, ...)` (było 0.95); `braz-babilon-jednostki.ts:223` `H = V(-0.63, 1.62, 0.12)` (było y 1.68), łokieć y 1.40 (było 1.42). Po poprawce maksymalne NDC y: Gwardia 0,954, Wojownik 0,969 (`pomiary/obrona-r1-ndc.json`). Grot i khopesz są w całości w miniaturze (`zrzuty/obrona-r1-miniatury.png`). `unitMiniPreview.ts` bez zmian.

## ZMIANY/COMMIT

Commit z kodem i dowodami: `676779c5290e0eab34c5cefdd7da826a8db179fd` (baza 146c79b14, gałąź `claude-wip/braz-G6`). Ten raport jest w następnym commicie.

- Kod: `braz-mez-avatar.ts`, `braz-sumer-jednostki.ts`, `braz-babilon-jednostki.ts`. Moduł `braz-mez-avatar` importują tylko trzy pliki tego tematu (`git grep`).
- Katalog runu: `11-evaluator-r1.md` (był nieśledzony), dopisek w `opisy-jednostek.md`, odświeżone zrzuty i pomiary, `zrzuty/obrona-r1-*.png`, `harness/obrona-r1/` (ścieżki lokalne dla przebiegu).

## TESTY

- `tsc --noEmit -p tsconfig.json`: EXIT=0.
- 30 skryptów testowych; wyniki liczbowe jak w raporcie Operatora:
  - Zielone: battle-commander-star 17/0, battle-side-colors-3d, commander-star-emblem 12/0, et-turn-lbl-kontrast 17/0, general-hex-ring-outline 28/0, improvement-build-highlight-lifecycle 39/0, memory-static-geometry/material/model-pool, memory-unit-static-merge 9/0, merge-decor-no-regress 49/0, render-unit-sharpness-guard, small-part-lod 24/0, unit-context-card 29/0, unit-deferred-reveal-dim 19/0, unit-info-card-contract 23/0, unit-owner-emblem-ring 15/0, unit-renderer-overlay-sync 17/0, zelazo-falanga 50/0, zelazo-mezopotamia 72/0, zelazo-super-rzym-grecja 92/0.
  - Czerwone, z taką samą liczbą FAIL jak na bazie wg Operatora i Evaluatora (bazy nie uruchamiałem ponownie): celtowie-miecznik-rydwan 81/1, celtowie-soldurii-gaesatae 41/1, germanie 79/1, jezdziec-oszczepami 55/2, katapulta 20/2, konnica-asyryjska 30/1, slowianie-zulusi 74/1, srodziemnomorze 82/1, wpiecie-dispatch-check EXIT=1.
  - NIE_ZMIERZONO w tej rundzie: map-models-scale-2x, hotseat-etap6e-render-noop.
- Mapowanie 75 jednostek względem a7150ee5e: nadal zmienionych dokładnie 6.
- Meshe i draw calle bez zmian (3 i 3). Trójkąty blisko/daleko po poprawce:

| Jednostka | Blisko: przed → po | Daleko: przed → po |
|---|---|---|
| Łucznik akadyjski | 21 116 → 21 360 | 7 671 → 7 771 |
| Łucznik asyryjski | 24 616 → 24 860 | 10 657 → 10 757 |
| Gwardia Ishtar | 31 508 → 31 752 | 11 748 → 11 848 |
| Wojownik babiloński | 26 532 → 26 776 | 8 941 → 9 041 |

  Włócznik i Gwardia Sumeru bez zmian. Próba tłumu: 468 i 600 draw calli jak przedtem; wydajność na GPU NIE_ZMIERZONO.
- `npm run build`/`dev` w `gra/`, Cargo i Tauri: nie uruchamiałem. Tymczasowe dowiązanie `gra/node_modules` i pliki robocze testów usunąłem.

## Uwagi

- Łucznik asyryjski ma w miniaturze maksymalne NDC y 0,996 (szczyt hełmu). Było tak przed tą rundą, mieści się w kadrze (poniżej 1,0), nie było przedmiotem zarzutu; progu 0,99 nie spełnia, zostawiam bez zmiany.
- Bok głowy to teraz duża ciemna płaszczyzna włosów z trzema kosmykami (kosmyki tylko w siatce bliskiej). Ocena estetyczna należy do właściciela.

BLOKADY: brak.
RUNDY: 1/10.
NASTĘPNY KROK: Final Control; ocena wyglądu przez właściciela. Bez merge i deployu.
DEPLOY/PUSH: NIE WYKONANO
