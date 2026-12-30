# Final Control, runda 1 — R-WEB-GRAFIKA-BRAZ-20261230-G6

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-G6
GOAL: modele sześciu jednostek (Włócznik sumeryjski, Gwardia Królewska Sumeru, Łucznik akadyjski, Łucznik asyryjski, Gwardia Ishtar, Wojownik babiloński) mają jakość co najmniej 5–6/10, w stylu klockowym F1041.
ZMIANY/COMMIT: stan końcowy `c660b70ab69dd4c9a48e6ff710381aeaa4842f86`, baza tematu `a7150ee5e` (merge-base z `claude-wip/braz-queue`), 4 commity liniowe, 0 merge. Poza katalogiem runu 9 plików, wszystkie z allowlisty: nowe `gra/src/render/braz-{mez-avatar,sumer-jednostki,babilon-jednostki,lucznicy-mez}.ts`, zmienione `units.ts`, `jednostki-{p3-dystans,p57-wlocznie-machiny,p8a-bliskiwschod}.ts`, `gra/tools/zelazo-falanga-real-render-test.cjs`.
BLOKADY: brak.
RUNDY: 1/10.
NASTĘPNY KROK: brak rundy Obrony; ocena jakości przez właściciela (dispatch: bez deployu i merge przed oceną).
DEPLOY/PUSH: NIE WYKONANO.

## Orzeczenia

1. Bok głowy (bokobrody, kark, węzeł): **ODDAL** (nic więcej do naprawy). Zarzut był zasadny na `146c79b14` i na `c660b70ab` jest naprawiony. Własne zrzuty przed/po z yaw 90, -100, 130 dla czterech jednostek z `napeHair` oraz z yaw 45, -60, 180 po poprawce: włosy są ciągłe od skroni do karku, nie ma oderwanej belki, prześwitu skóry za bokobrodem ani poszarpanej plamy. Węzeł wystaje teraz ok. 0,09 za czaszę (było ok. 0,16). Z boku nadal widać go jako zaokrągloną formę, ale wtopioną we włosy. Numery linii z odpowiedzi (257, 264, 287, 340) zgadzają się.
2. Broń poza kadrem miniatury: **ODDAL** (nic więcej do naprawy). Zmierzone kamerą z `unitMiniPreview.ts` maks. NDC y: Gwardia Sumeru 0,957 (baza) / 1,048 (`146c79b14`) / **0,954** (`c660b70ab`); Wojownik babiloński 0,926 / 1,01 / **0,969**. Próg 0,99 spełniony, liczby z odpowiedzi potwierdzone, `unitMiniPreview.ts` bez zmian.

## Kryteria końca (dispatch G6 oraz G1, do którego G6 odsyła; dopisków rund brak)

Pomiary: własny harness (esbuild + Chrome/SwiftShader) na świeżych worktree bazy `c33bfd6ff` (kod `gra/` przed tematem), `146c79b14` i `c660b70ab`.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| Sześć jednostek z `units.json` przez routing `units.ts` | `buildUnitModel` dla wszystkich 75 jednostek, skrót geometrii, macierzy i kolorów, baza vs stan końcowy: zmienionych 6, dokładnie te z listy | spełnione |
| Własny wygląd cywilizacji, pozostałe bez zmian | jw.: 69/75 identycznych, 0 błędów budowy | spełnione |
| Styl klockowy jak F1041 | kod korzysta z prymitywów, wypieku i LOD z `kamien-roblox-g1.ts`; zrzuty sylwetek | spełnione |
| Bardzo szczegółowy opis każdej jednostki | `opisy-jednostek.md`: 6 sekcji jednostek plus wspólna, 124 linie, 1341 słów | spełnione |
| Zrzut przed/po każdej jednostki w katalogu runu | `git ls-tree`: 6 plików `*-przed-po.png` 2640x840; wyrywkowo obejrzany Gwardii Sumeru | spełnione |
| Kolor gracza działa | render 0x3b7dd8 vs 0xd03030, udział zmienionych pikseli figurki: 33,3 / 27,6 / 13,3 / 16,1 / 13,9 / 12,3 % (kolejność jak w GOAL) | spełnione |
| Draw calle i trójkąty przed/po, bez rażącego wzrostu | `renderer.info`, tabela niżej | spełnione, z uwagą 1 |
| tsc zielone | `npx tsc --noEmit` w `gra/`: EXIT 0 | spełnione |
| Istniejące testy modeli zielone | `node gra/tools/<test>.cjs`, lista niżej | brak regresji; część czerwona już na bazie (uwaga 2) |
| Allowlista | `git diff --name-status a7150ee5e c660b70ab`, `git diff --check` czyste | spełnione |
| Bez deployu i merge | 0 commitów merge, brak zmian w `gra-robocza`/`WERSJE.md` | spełnione |

Kryteria niemierzalne po fakcie:
- „jakość co najmniej 5–6/10”: ocena subiektywna. Moja ocena wzrokowa: próg osiągnięty; rozstrzyga właściciel.
- „opis przed kodem”: opis i kod są w jednym commicie `f4e95a504`, kolejności nie da się dowieść.
- zakaz `npm run build`/`dev` w `gra/` i `git add -A`: historii poleceń nie ma; w diffie brak śladów (tylko pliki z allowlisty).

### Draw calle i trójkąty (jeden żeton)

| Jednostka | Przed: calle / trójkąty | Po: calle | Po: miniatura 80 px | Po: zbliżenie 600 px |
|---|---|---|---|---|
| Włócznik sumeryjski | 36 / 448 | 3 | 7074 | 18366 |
| Gwardia Królewska Sumeru | 42 / 524 | 3 | 10153 | 26652 |
| Łucznik akadyjski | 36 / 448 | 3 | 7771 | 21360 |
| Łucznik asyryjski | 37 / 460 | 3 | 10757 | 24860 |
| Gwardia Ishtar | 35 / 460 | 3 | 11848 | 31752 |
| Wojownik babiloński | 31 / 416 | 3 | 9041 | 26776 |

Wzorzec, epoka kamienia (ten sam harness, zbliżenie): Wojownik 28870, Oszczepnik 19350, Łucznik 20800, Zwiadowca 24844, Łucznik sumeryjski 24604 trójkątów.

### Testy

Zielone na `c660b70ab`: `zelazo-falanga` 50/0, `zelazo-mezopotamia` 72/0, `zelazo-super-rzym-grecja` 92/0, `memory-unit-static-merge` 9/0, `memory-static-model-pool-pixel` 6/0, `memory-static-material-pool-pixel` 7/0, `memory-static-geometry-pool --gra <kopia>` 18/0, `unit-renderer-overlay-sync` 17/0, `battle-side-colors-3d` OK, `unit-info-card-contract` 23/0, `unit-deferred-reveal-dim` 19/0.

Czerwone, z tym samym wynikiem na bazie: `zelazo-celtowie-miecznik-rydwan` 81/1, `zelazo-celtowie-soldurii-gaesatae` 41/1, `zelazo-germanie` 79/1, `zelazo-jezdziec-oszczepami` 55/2, `zelazo-katapulta` 20/2, `zelazo-konnica-asyryjska` 30/1, `zelazo-slowianie-zulusi` 74/1, `zelazo-srodziemnomorze` 82/1, `unit-card-3d-preview-coverage` (błąd builda: brak loadera `.webp`).

Zmiana bazy w `zelazo-falanga` dla „Włócznik sumeryjski” ([36,448] na [3,25440]) wynika z nowego modelu i jest w allowliście.

## Uwagi (bez poprawki przed integracją)

1. Trójkąty rosną ok. 40–70 razy względem starych prymitywnych modeli, przy 10–14 razy mniejszej liczbie draw calli. Poziom jest zgodny z modelami epoki kamienia. Czasu klatki przy wielu żetonach sam nie mierzyłem.
2. Testy czerwone wymienione wyżej nie pochodzą z tego tematu.
3. Próba połączenia na sucho z `origin/main` (`cd6b72838`): bez konfliktów, `tsc` 0, `memory-unit-static-merge` 9/0, `zelazo-mezopotamia` 72/0, ale `zelazo-falanga` 49/1 (E7, „Włócznik” [77,1228] na [3,31577]). Ten sam FAIL występuje na samym `origin/main`, więc nie pochodzi z G6; baza `BASELINE_INNE` dla „Włócznik” wymaga osobnej aktualizacji.
4. Łucznik asyryjski ma w miniaturze maks. NDC y 0,996: mieści się w kadrze, ale bez zapasu. Próg 0,99 z zarzutu 2 dotyczył tylko Gwardii Sumeru i Wojownika babilońskiego.

## Zakres mojej pracy

Raportów etapów nie czytałem. Z katalogu runu użyłem listy plików, nagłówków opisów i jednego zrzutu przed/po; otworzyłem też `pomiary/crowd.json`, którego nie użyłem w ocenie. Trzy pomocnicze skrypty trafiły przez pomyłkę do `gra/src/render` mojego jednorazowego worktree; usunąłem je, worktree tematu nie był dotknięty. Kodu nie poprawiałem i nie commitowałem.
