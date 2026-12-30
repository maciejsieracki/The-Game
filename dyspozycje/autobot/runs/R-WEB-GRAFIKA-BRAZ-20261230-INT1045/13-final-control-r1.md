# Final Control — R-WEB-GRAFIKA-BRAZ-20261230-INT1045, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-INT1045
GOAL: po scaleniu G6 z G5+G7 wszystkie jednostki z G5, G6 i G7 budują swoje nowe modele; żadna zmiana nie ginie, brak martwego importu i haka.
ZMIANY/COMMIT: stan oceniany `6ca9a06437a6ce750006bbfc01bd9898554088bf` (merge `d50333d0f`, rodzice `ba36284c6` i `e12b82505`, plus commit raportu Operatora). Final Control nie zmienił kodu i niczego nie commitował.
RUNDY: 1/10
BLOKADY: brak
NASTĘPNY KROK: integracja przez orkiestratora; osobno (nie blokuje) rekalibracja progów H1/H2 w `gra/tools/memory-unit-static-merge-heap.cjs`.
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty

Brak zarzutów do rozstrzygnięcia.

## Stan bazy

- `git merge-base origin/main 6ca9a0643` = `e420cfe82`; `git ls-remote origin refs/heads/main` = `e420cfe82` (main się nie przesunął).
- `454e70af2` (G5), `e12b82505` (G6) i `268d1f268` (G7) są przodkami stanu ocenianego.
- Pomiary wykonane w świeżym worktree na `6ca9a0643` (`npm ci` w `gra/` tego worktree) oraz na eksportach `git archive` stanów porównawczych.

## Kryteria końca

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1. Scalenie `--no-ff` `e12b825` i rozwiązanie konfliktów | `git log -1 --format=%P d50333d0f` daje `ba36284c6 e12b82505`; `git merge-tree --write-tree` zgłasza jeden konflikt: `gra/src/render/units.ts`; brak znaczników konfliktu w `gra/src` | spełnione |
| K2. GOAL: jednostki z G5, G6, G7 budują nowe modele | własna sygnatura geometrii `buildUnitModel` (pozycje, indeksy, macierze, materiały, dwa kolory gracza): 150 nazw PL+EN, 0 niedeterminizmów, 0 niezgodności; zmienione: G5 13 nazw, G6 12, G7 12 | spełnione |
| K3. GOAL: żadna zmiana z żadnej grupy nie ginie | multizbiór linii `units.ts` = baza F1041 + edycje G5 + G6 + G7 (jedyna nadwyżka: 1 linia komentarza G6); wszystkie pozostałe pliki G5/G6/G7 oraz zmiany main od F1041 mają identyczne bloby w merge | spełnione |
| K4. GOAL: brak martwego importu i haka | `tsc --noEmit --noUnusedLocals`: zestaw diagnostyk merge bez żadnej nowej względem `ba36284c6`, `e12b82505` i F1044; usunięte w rozwiązaniu importy nie mają już użyć (tsc exit 0) | spełnione |
| K5. Allowlista | rozwiązanie ręczne = różnica automerge vs `d50333d0f`: tylko `units.ts` (1+, 15-); commit raportu `6ca9a0643`: 6 plików, wszystkie w katalogu tematu; poza `gra/src/render`, `gra/tools` i katalogami raportów G6/INT1045 brak zmian względem `ba36284c6` | spełnione |
| K6. `tsc --noEmit` exit 0 | `npx tsc --noEmit -p tsconfig.json` daje exit 0 | spełnione |
| K7. Testy modeli/pamięci nie gorsze niż na rodzicach | tabela niżej; jeden skrypt (`memory-unit-static-merge-heap.cjs`) wypada na merge gorzej niż na obu rodzicach | **niespełnione literalnie w 1 skrypcie** (próg względny, patrz uwaga 1); reszta spełniona |
| K8. Dowód routingu PL/EN z `units.json` | 150 nazw: każda zmieniona przez G5/G6/G7 ma sygnaturę identyczną jak na gałęzi tej grupy; 16 nazw zmienionych przez main (T1) identyczne jak w `e420cfe82`; 97 pozostałych identyczne jak w bazie; brak nazw zmienianych przez dwa źródła | spełnione |
| K9. Bez push/deploy, bez `npm run build/dev` w `gra/` | brak gałęzi `claude-wip/braz-int1045` na origin; `gra-robocza` bez zmian względem `ba36284c6`; brak `gra/dist` w worktree tematu (wykonania poleceń wstecz nie da się sprawdzić) | spełnione (w zakresie mierzalnym) |

## Testy

| Test | merge | ba36284c6 (G5+G7) | e12b82505 (G6) | e420cfe82 (F1044) |
|---|---|---|---|---|
| braz-g5-modele | 74/0 | exit 0 | brak pliku | brak pliku |
| braz-rydwan-reach | 14/0 | 14/0 | brak pliku | 14/0 |
| entity-card-contract | 75/0 | 75/0 | 75/0 | 75/0 |
| unit-info-card-contract | 23/0 | 23/0 | 23/0 | 23/0 |
| small-part-lod | 24/0 | 24/0 | 24/0 | 24/0 |
| memory-growth-merge-index | 24/0 | 24/0 | 24/0 | 24/0 |
| memory-unit-static-merge-test | 9/0 | 9/0 | 9/0 | 9/0 |
| memory-static-material-pool-pixel | 7/0 | 7/0 | 7/0 | 7/0 |
| memory-static-model-pool-pixel | 6/0 | 6/0 | 6/0 | 6/0 |
| memory-static-geometry-pool (`--gra`) | 18/0 | 18/0 | 18/0 | 18/0 |
| memory-unit-static-merge-heap | **1/2** | 2/1 | 3/0 | 3/0 |
| zelazo-falanga-real-render (spoza listy wzorców) | 49/1 | 49/1 | 50/0 | 49/1 |

Tylko na merge: build vite poza repo (exit 0), `memory-datauri-duplicates --dist` (exit 0), `memory-growth-improvement-cpu-release --dist` (20/0).

Nie zmierzone:
- `memory-datauri-menu-pixel`, `memory-growth-visual-parity`, `memory-static-ascii-bundle`, `memory-unit-static-merge-game-frame`, `memory-unit-static-merge-game-measure`: porównują parę buildów "przed/po" z innych tematów.
- `memory-growth-heapsnap-summary`, `memory-growth-rootcause-q1-measure`, `memory-static-unit-merge-prototype`: narzędzia pomiarowe wymagające argumentów, nie bramki.
- `memory-static-unit-merge-upper-bound`: bez argumentu exit 1 identycznie na wszystkich czterech stanach.

## Uwagi (nie wymagają poprawki przed integracją)

1. `memory-unit-static-merge-heap.cjs`, 5 powtórzeń, wynik powtarzalny:

   | stan | sterta off / on (MB) | delta (H1: co najmniej 15) | meshe off / on (H2: on < 40% off) | wynik |
   |---|---|---|---|---|
   | merge | 37,38 / 22,86 | 14,52 | 32,1 / 13,7 (42,7%) | H1, H2 FAIL |
   | ba36284c6 | 39,85 / 23,84 | 16,01 | 34,6 / 14,3 (41,3%) | H2 FAIL |
   | e12b82505 | 52,65 / 27,98 | 24,67 | 48,1 / 16,5 | 3/0 |
   | 454e70af2 (sam G5) | 52,82 / 27,96 | 24,86 | 48,3 / 16,5 | 3/0 |
   | 268d1f268 (sam G7) | 52,75 / 27,89 | 24,86 | 48,2 / 16,4 | 3/0 |
   | e420cfe82 | 44,49 / 25,80 | 18,69 | 39,3 / 15,4 | 3/0 |

   Sterta i liczba meshy w trybie produkcyjnym (`on`) są na merge najniższe ze wszystkich stanów. Progi H1/H2 mierzą zysk względem `off`, a nowe modele mają mało meshy już przed scaleniem, więc zysk maleje. Regresji pamięci w tym pomiarze nie ma. Poprawka to zmiana progów testu, poza allowlistą tego tematu. Po integracji ten skrypt będzie czerwony, dopóki progi nie zostaną przeliczone.
2. `zelazo-falanga-real-render` (E7, `Włócznik` 77 meshy vs 3): ten sam FAIL jest już na F1044, to nieaktualny punkt odniesienia po T1, nie skutek scalenia.
3. EN `Iron Khopesh Warrior` buduje model brązowego `Wojownika z khopesh` (po scaleniu nowy model G5), a PL `Wojownik z żelaznym khopesh` zachowuje własny. Tak było już w bazie F1041 i F1044 (opisane w komentarzu w `gra/src/render/units.ts`, ok. linii 1735-1742). Scalenie tego nie zmienia.
4. Funkcje `dispose*Geometries` z nowych modułów G5/G6/G7 nie są nigdzie wywoływane, tak samo jak wcześniejsze w modułach `*-opus5`. Nie wynika to ze scalenia.

## Werdykt

PASS-WITH-NOTES. `defenseNeeded=false`.
