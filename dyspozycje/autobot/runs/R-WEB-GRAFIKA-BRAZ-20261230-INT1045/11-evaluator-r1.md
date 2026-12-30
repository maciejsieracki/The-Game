# R-WEB-GRAFIKA-BRAZ-20261230-INT1045 — Evaluator, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-INT1045
GOAL: po scaleniu G6 z G5+G7 wszystkie jednostki z trzech grup budują swoje nowe modele; żadna zmiana nie ginie, bez martwych importów i haków po scaleniu.

## ZMIANY/COMMIT

Oceniany commit `6ca9a06437a6ce750006bbfc01bd9898554088bf`. Nic nie poprawiałem, nie commitowałem i nie pushowałem.

- `d50333d0f` to merge `ba36284c6` + `e12b82505` (zgodnie z dispatchem). `6ca9a0643` dodaje wyłącznie pliki w katalogu runu. Allowlista zachowana.
- Odtworzyłem automatyczne scalenie (`git merge-tree --write-tree`). Od wyniku operatora różni się ono tylko w `gra/src/render/units.ts`, w bloku importów: usunięte znaczniki konfliktu, import `jednostki-p3-dystans` i pięć martwych symboli z `jednostki-p4-melee`, dodany jeden komentarz. Jedyny konflikt był w tym pliku.
- `git diff --check` dla `gra/src` i katalogu runu: czysto.
- `origin/main` (`e420cfe82`) jest przodkiem. Zmiany w `gra/` względem main to wyłącznie prace G5, G6 i G7; dodatkowe commity spoza main przed grupami to dispatche.
- Na zdalnej gałęzi `-wip` jest tylko `ba36284c6`; commity operatora nie zostały wypchnięte.

## TESTY (własny świeży worktree, drzewa rodziców z `git archive`)

### Typy
- `tsc --noEmit`: exit 0 na scalonym, na `ba36284c6` i na `e12b82505`.
- `--noUnusedLocals --noUnusedParameters`: 538 w scalonym, 538 w head, 543 w G6; nowych diagnostyk 0.

### Routing (własny harness, nie harness operatora)
Sygnatura obejmuje geometrię (atrybuty, indeksy, grupy, drawRange), materiały, macierze świata, flagi cieni i `userData`; drzewa mb `a7150ee5e`, base `e420cfe82`, G5, G6, G7, head i scalone.

- 75 jednostek z `units.json`, 143 różne nazwy PL i EN, trzy kolory gracza: 13 z G5, 12 z G6, 12 z G7, 106 jak w bazie; 16 nazw zmienionych w main zostaje jak w F1044.
- Dodatkowo próby z literałami i członami wyrażeń regularnych z `units.ts` wszystkich drzew, w każdej z 15 kategorii oraz bez nazwy (łącznie 4688 prób z nazwami z `units.json`).
- Porażki: 0. (Pierwszy przebieg podawał cały regex jako nazwę i dał 30 sztucznych trafień „wiele grup”; po rozbiciu na człony 0.)

### Martwe eksporty
Porównałem eksporty `src/render` bez użycia z zewnątrz: w scalonym nie ma żadnego, który nie byłby martwy już w head albo G6.

### Testy `gra/tools` (scalony / `ba36284c6` / `e12b82505`)

| Test | Scalony | head | G6 |
|---|---|---|---|
| braz-g5-modele | 74/0 | 74/0 | brak pliku |
| braz-rydwan-reach | 14/0 | 14/0 | brak pliku |
| memory-growth-merge-index | 24/0 | 24/0 | 24/0 |
| memory-static-material-pool-pixel | 7/0 | 7/0 | 7/0 |
| memory-static-model-pool-pixel | 6/0 | 6/0 | 6/0 |
| memory-unit-static-merge | 9/0 | 9/0 | 9/0 |
| small-part-lod | 24/0 | 24/0 | 24/0 |
| unit-info-card-contract | 23/0 | 23/0 | 23/0 |
| entity-card-contract | 75/0 | 75/0 | 75/0 |
| web-memory-leaks / shared-war-memory | 69/0 · 674/0 | 69/0 · 674/0 | 69/0 · 674/0 |
| memory-datauri-duplicates | PASS 14 | PASS 14 | PASS 14 |
| memory-growth-improvement-cpu-release | 20/0 | 20/0 | 20/0 |
| memory-static-geometry-pool | 18/0 | 18/0 | 18/0 |
| memory-static-ascii-bundle (`--chromium`, własna para buildów każdego drzewa) | 25/1 S1b | 25/1 S1b | 25/1 S1b |
| memory-datauri-menu-pixel (head vs scalony) | 3/0 | — | — |
| memory-growth-visual-parity (head vs scalony) | 4/0 | — | — |

Buildy przez `vite build --outDir` poza repo, bez `npm run build/dev`. Liczby zgadzają się z raportem operatora. S1b (6 215 704 znaki) jest teraz potwierdzony na własnych buildach rodziców.

Poza listą z dispatchu: testy commander-star, cyna, eko-tech 3 i 5, forced-war, general-hex-ring, build-highlight, muzyka-braz, unit-renderer-overlay-sync, zloto-szlak i mezopotamia przeszły tak samo na trzech drzewach. `zelazo-falanga-real-render`: scalony 49/1, head 49/1, G6 50/0 (uwaga 1). `hotseat-etap6e-render-noop`: NIE_ZMIERZONO (w kopiach bez git blokuje się, w worktree przekroczył mój limit 900 s).

Zrzut `zrzuty/zestawienie-scalone.png` obejrzany: 18 nowych modeli. Własnego zrzutu ani testu w rozgrywce nie robiłem; zgodność z modelami grup wynika z sygnatur.

## Uwagi (żadna nie powstała przy tym scaleniu, bez poprawek w tym temacie)

1. `gra/tools/zelazo-falanga-real-render-test.cjs:136-142` — przestarzała baza `Włócznik: [77, 1228]`, model ma `[3, 31577]` od zmiany w main (F1043). Test E7 pada tak samo przed scaleniem. Plik poza allowlistą; warto osobnego tematu.
2. `gra/src/render/units.ts:1549, 1567, 1679, 1682-1684, 1702` — gałęzie nieosiągalne (przejmuje je `buildBrazG7`, linia 1500) wraz z importami z linii 144 i 162-170. Tak było już na G7; sprzątanie osobno.
3. `units.ts:1585` — `Iron Khopesh Warrior` dostaje model brązowy; tak samo w F1044.
4. Liczby trójkątów w raporcie operatora to siatka rysowana z bliska (`drawRange`). Bufor geometrii zawiera też siatkę daleką (np. khopesh 24 944 rysowane, 34 278 w buforze). Przy porównaniach trzeba używać tej samej miary.
5. Prośba właściciela przekazana przez harness (porównanie liczby trójkątów wersji wojownika z Fable, Opus i Sonnet, „w haiku”) nie wchodzi w ten krok i nie została wykonana. Orkiestrator powinien ją obsłużyć osobno.

## BLOKADY

Brak.

## RUNDY

1/10.

## NASTĘPNY KROK

Final Control, potem integracja orkiestratora. Obrona nie jest potrzebna. Worktree ewaluatora i moje pliki w scratchpadzie usunięte.

## DEPLOY/PUSH: NIE WYKONANO
