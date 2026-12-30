STATUS: PASS-WITH-NOTES
DOMAIN: GAME (web, grafika jednostek epoki brązu)
TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-G6
GOAL: Włócznik sumeryjski, Gwardia Królewska Sumeru, Łucznik akadyjski, Łucznik asyryjski, Gwardia Ishtar i Wojownik babiloński mają jakość co najmniej 5–6/10 w klockowym stylu jednostek epoki kamienia z F1041, z działającym kolorem gracza.

## ZMIANY/COMMIT

Commit z kodem, pomiarami i zrzutami: `f4e95a504f24a3273250f4198f41c4825458ad6a` (baza `a7150ee5e`, gałąź `claude-wip/braz-G6`). Ten raport jest w osobnym, następnym commicie.

Allowlista: dispatch wymaga zmian w `gra/src/render` i pozwala na testy modeli w `gra/tools`. Szablon zadania mówi „NIE zmieniasz gra/”. Przyjąłem allowlistę dispatchu (tak samo jak Operator G1).

Nowe pliki w `gra/src/render`:
- `braz-mez-avatar.ts`: wspólne części (głowa, broda w lokach, tors, kaunakes, łuski, włócznia, kołczan, żeton z 3 meshami).
- `braz-sumer-jednostki.ts`: Włócznik sumeryjski i Gwardia Królewska Sumeru.
- `braz-lucznicy-mez.ts`: Łucznik akadyjski i Łucznik asyryjski.
- `braz-babilon-jednostki.ts`: Gwardia Ishtar i Wojownik babiloński.

Zmienione:
- `units.ts`: routing tych 6 jednostek. Stary kod Gwardii Sumeru (w `units.ts`) usunięty.
- `jednostki-p3-dystans.ts`, `jednostki-p57-wlocznie-machiny.ts`, `jednostki-p8a-bliskiwschod.ts`: usunięte stare modele i pomocnicze geometrie używane tylko przez nie.
- `gra/tools/zelazo-falanga-real-render-test.cjs`: punkt odniesienia „Włócznik sumeryjski” z `[36, 448]` na `[3, 25440]` (25440 = siatka bliska 18366 + daleka 7074). Innych wpisów nie ruszałem.

Mesh, routing i kolor gracza:
- Modele porównałem przez `buildUnitModel` dla wszystkich 75 jednostek z `units.json`: zmieniło się dokładnie 6, wymienionych w dispatchu (`pomiary/mapping.json`).
- Każda jednostka ma 3 meshe: ciało, kolor gracza i metal.
- Gwardia Sumeru zamiast dawnego `addSuperBanner` ma własny sztandar na włóczni.

Nie skopiowałem modułu `braz-roblox-avatar.ts` z tematu G1. Mój `braz-mez-avatar.ts` ma inną nazwę, więc nie będzie konfliktu add/add. Zostaje częściowe powielenie części avatara; można je scalić po integracji obu tematów.

W katalogu runu: `opisy-jednostek.md` (opisy napisane przed kodem i odchylenia po wykonaniu), `zrzuty/` (przed/po każdej jednostki, zestawienie z jednostkami epoki kamienia, kamera gry, 4 kolory gracza), `pomiary/` i `harness/` (ścieżki w harnessie są lokalne dla tego przebiegu).

## TESTY

### Pomiar draw calli i trójkątów (przed → po)

| Jednostka | Meshe | Draw calle | Trójkąty blisko | Trójkąty daleko |
|---|---|---|---|---|
| Włócznik sumeryjski | 36 → 3 | 10 → 3 | 448 → 18 366 | 448 → 7 074 |
| Gwardia Królewska Sumeru | 42 → 3 | 13 → 3 | 524 → 26 652 | 524 → 10 153 |
| Łucznik akadyjski | 36 → 3 | 9 → 3 | 448 → 21 116 | 448 → 7 671 |
| Łucznik asyryjski | 37 → 3 | 11 → 3 | 460 → 24 616 | 460 → 10 657 |
| Gwardia Ishtar | 35 → 3 | 9 → 3 | 460 → 31 508 | 460 → 11 748 |
| Wojownik babiloński | 31 → 3 | 9 → 3 | 416 → 26 532 | 416 → 8 941 |

Odniesienie, epoka kamienia z F1041: Wojownik 28 870 / 9 948, Oszczepnik 19 350 / 6 522, Łucznik 20 800 / 7 582 (po 2 draw calle).

Próba tłumu, 200 żetonów, programowy rasteryzator (swiftshader):

| Odległość kamery | Wersja | Draw calle | Trójkąty | Mediana klatki |
|---|---|---|---|---|
| 9 | przed | 1509 | 69 192 | 62 ms |
| 9 | po | 468 | 1 469 749 | 315 ms |
| 9 | kamień | 313 | 1 275 798 | 280 ms |
| 20 | przed | 2036 | 91 920 | 56 ms |
| 20 | po | 600 | 1 873 279 | 331 ms |
| 20 | kamień | 400 | 1 603 902 | 240 ms |

Wydajność na GPU: NIE_ZMIERZONO. Czasy z rasteryzatora CPU i przy obciążonej maszynie nie mówią nic o GPU.

Dane wierzchołków: 0,67–1,45 MB na model.

### tsc

`tsc --noEmit -p tsconfig.json`: przed EXIT=0, po EXIT=0.

### Testy (32 skrypty, przed = czysta kopia bazy, po = worktree)

Zielone przed i po: battle-commander-star 17/0, battle-side-colors-3d, commander-star-emblem 12/0, et-turn-lbl-kontrast 17/0, general-hex-ring-outline 28/0, improvement-build-highlight-lifecycle 39/0, memory-static-geometry/material/model-pool, memory-unit-static-merge 9/0, merge-decor-no-regress 49/0, render-unit-sharpness-guard, small-part-lod 24/0, unit-context-card 29/0, unit-deferred-reveal-dim 19/0, unit-info-card-contract 23/0, unit-owner-emblem-ring 15/0, unit-renderer-overlay-sync 17/0, zelazo-mezopotamia 72/0, zelazo-super-rzym-grecja 92/0.

zelazo-falanga: przed 50/0; po zmianie modeli 49/1 (E7, oczekiwane, bo włócznik sumeryjski ma nowy model); po aktualizacji punktu odniesienia 50/0.

Czerwone przed i po, z tymi samymi liniami FAIL: zelazo-celtowie-miecznik-rydwan 81/1, zelazo-celtowie-soldurii-gaesatae 41/1, zelazo-germanie 79/1, zelazo-jezdziec-oszczepami 55/2, zelazo-katapulta 20/2, zelazo-konnica-asyryjska 30/1, zelazo-slowianie-zulusi 74/1, zelazo-srodziemnomorze 82/1. `wpiecie-dispatch-check` pada EXIT=1 przed i po na tym samym błędzie budowania.

Bez porównania z bazą (czysta kopia nie ma gita, więc przed: EXIT=2):
- `map-models-scale-2x`: po 150 PASS / 135 FAIL. W liniach FAIL nie ma żadnej z 6 jednostek tego tematu; sprawdzone próbki dotyczą złóż, ulepszeń i wierzchowców na mapie.
- `hotseat-etap6e-render-noop`: po NIE_ZMIERZONO. Test nie skończył się w limicie 900 s i nie zareagował na sygnał zakończenia (load ok. 15–21), więc zatrzymałem własny proces (EXIT=137). Ten temat nie zmienia `main.ts`.

Przebieg testów w tle przekroczył limit czasu zadania i został przerwany; pozostałe testy uruchomiłem osobno i dobiegły do końca.

`npm run build` i `npm run dev` w `gra/`: nie uruchamiałem. Test hotseat sam buduje przez vite poza repo (dozwolona komenda C-001); jego katalogi w `/tmp` usunąłem. Cargo i Tauri: nie uruchamiałem. Dowiązanie `gra/node_modules` i pliki robocze testów usunąłem z worktree.

## Uwagi do oceny (Evaluator i właściciel)

1. Ocena jakości 5–6/10 należy do właściciela. Nie przyznaję sobie punktów.
2. Trójkąty wzrosły z ok. 450 do 18–32 tys. na jednostkę. Poziom jest taki jak w zaakceptowanej epoce kamienia, a draw calle spadły, ale kryterium „bez rażącego wzrostu” warto ocenić świadomie. Gwardia Ishtar (31,5 tys.) jest nieco powyżej zakresu epoki kamienia.
3. Gwardia Ishtar ma stałą lazurytową szatę i pole tarczy. Przy niebieskim kolorze gracza gwiazda i szarfa mają słabszy kontrast niż przy czerwonym, żółtym i zielonym (`zrzuty/kolory-gracza.png`).
4. U obu łuczników łuk i dłonie zasłaniają część twarzy w widoku 3/4.
5. Z kamery gry z daleka (d=10) drobne detale (loki, łuski, frędzle) zlewają się; jednostki rozróżnia sylwetka, broń i nakrycie głowy.
6. Odchylenia od opisów (nakarcznik Babilończyka, pole tarczy Ishtar, sztandar Gwardii Sumeru) są w `opisy-jednostek.md`.
7. Port Rust: nie ruszany (najpierw web, po akceptacji).

BLOKADY: brak.
RUNDY: 1/10.
NASTĘPNY KROK: Evaluator, potem Obrona i Final Control; ocena wyglądu przez właściciela. Bez merge i deployu.
DEPLOY/PUSH: NIE WYKONANO
