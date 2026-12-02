# Q40=C — ograniczony prototyp backtrackingu, wynik negatywny

**Podstawa:** kandydat `527e9bdd`, FAIL Evaluatora `c8550f39`. To test-only prototyp i diagnoza; produkcyjny algorytm, limity, hierarchia, długości gałęzi i separacja nie zostały zmienione. Bez publikacji, push ani deploy.

## Werdykt

Nie znaleziono pełnego drzewa na masie 265 przy deterministycznym backtrackingu z budżetem 2,048 rozszerzeń na masę (maks. 512 na jeden legalny main, do 22 wybranych ujść). Każde rozgałęzienie korzystało z istniejącego `riverTreeTryBranch`, więc obowiązywały dotychczasowe długości medium/small, minimalne odległości od morza, separacja, limity krawędzi i zakaz pętli. Wynik: **0 pełnych drzew / 2,048 rozszerzeń**.

Na masie 145 przeszukanie wszystkich 133 kandydatów ujścia znalazło dwie legalne trasy main o długości dokładnie 25; obie nie uzyskały żadnego medium. Na masie 83 wszystkie 59 kandydatów dało raw main krótszy niż 25. Nie obniżyłem `minLen`.

**Brak podstaw do poprawki produkcyjnej ani akceptacji.** Prototyp nie domknął hierarchii; obecna duża bramka z raportu 11 pozostaje FAIL. Rekomendacja: nie zwiększać kolejnych samych losowań. Następny algorytm, jeśli będzie kontynuowany, musi oceniać możliwość ukończenia gałęzi przed zatwierdzeniem anchorów/mainu i utrzymywać alternatywne geometrie kandydatów; dla masy 83 nie ma nawet legalnej main przy bieżącym minimum.

## Maska i budżet

Źródłem była jedna końcowa geometria Continents 168×120 seed 42. Po wygenerowaniu mapy każdą badaną masę odizolowano na kopii heksów; pozostały ląd zamieniono na wodę. Przebiegi drzewa używały tej samej deterministycznej sekwencji RNG i finalnych masek 265/145/83, bez wielokrotnej generacji mapy.

Prototyp w `gra/src/map/gen-helpers.ts` jest dostępny wyłącznie przez testowy override `setRiverTreeSearchTuningOverride({ replaceGreedy: true, ... })`; zwykły generator nie ustawia override. DFS ma deterministyczną kolejność anchorów, próbuje oba kierunki strony, rekurencyjnie znajduje najpierw 4 tributaries dla medium, a potem 4 takie medium dla main; cofnięcie usuwa całą nieudaną podgałąź. Ograniczony budżet dla M265 to 2,048 rozszerzeń łącznie, alokowane po maksymalnie 512 dla każdego main; limit głównych kandydatów pozostaje 22. Brak sukcesu zamyka prototyp bez rozszerzania budżetu.

Odtworzenie na jednorazowej mapie źródłowej:

```sh
node gra/tools/river-tree-mass-diagnostic.cjs --backtrack --all-main-candidates
```

Wariant `--backtrack` włącza tylko testowy DFS. Wariant `--all-main-candidates` sprawdza każdą ranked po coast-gap trasę na M83/M145 przy `minLen=25`.

## Wyniki

### Masa 265 — kompletny poddrzewowy DFS

Przyjęte trasy main po minLen/finalizer i objęte próbą DFS:

| Ujście main | Długość main |
|---|---:|
| `53,10` | 57 |
| `33,10` | 31 |
| `47,6` | 45 |
| `10,8` | 49 |

Każda dostała maks. 512 rozszerzeń, razem wyczerpano limit 2,048. Żaden przypadek nie dał czterech średnich, każdej z czterema tributaries; wynik końcowy po odrzuceniu niekompletnych drzew: 0 ścieżek na tej masie. Test zachowuje te same parametry odgałęzień `[12,6]` i `[3,2]`, rozstaw medium 5/2, odstęp od obcych rzek oraz wszystkie dotychczasowe filtry `riverTreeTryBranch`/`growRiverTreeBranch`.

To nie dowodzi geometrycznej niemożliwości: DFS enumeruje jedną ścieżkę na anchor/stronę w kolejności indeksów, a nie wszystkie warianty zakrętu każdej ścieżki. Dowodzi natomiast, że bounded deterministic DFS w podanym budżecie nie naprawia problemu; brak uzasadnienia do podniesienia samej liczby prób.

### Masy 145 i 83 — wszystkie ranked ujścia, `minLen=25`

| Masa | Kandydaci ujścia sprawdzeni | Raw <25 | Legalne mainy | Ujścia / długości | Min. medium po próbie greedowej | Pełne drzewo |
|---:|---:|---:|---:|---|---:|---:|
| 145 | 133 | 131 | 2 | `144,10` / 25; `143,11` / 25 | 0 | 0 |
| 83 | 59 | 59 | 0 | — | — | 0 |

Finalizer nie odrzucił żadnego raw main, który osiągnął minimum 25. Dla 145 wygenerowane legalne mainy nie dały nawet jednego medium w zwykłym limicie 12×6 prób budowy każda. Dla 83 nie ma trasy spełniającej istniejące `minLen` wśród wszystkich kandydatów tego finalnego lądu. Kontrakt pozostaje: M83 nie otrzymuje samodzielnego short, bo wyjątek kończy się na 56.

## Bramka, testy i dalsza decyzja

- TypeScript: `npx tsc --noEmit -p tsconfig.json` — PASS.
- Małe mapy i granice wyjątku: `node tools/river-tree-proportion-test.cjs --quick` — **68/68**. 57 i 59 pozostają odrzucone jako short.
- Nie uruchamiano ponownie pełnego dużego acceptance po tym test-only etapie; nic w ścieżce domyślnej nie zmienia generacji. Czerwone duże wyniki z raportu 11 są nadal rozstrzygające.

Możliwa kontynuacja bez rozluźniania gate: generować kilka geometrie medium/small dla anchorów, oceniać przyszłą wykonalność czterech dzieci, cofać wcześniej wybraną gałąź gdy blokuje dalsze drzewo, a następnie wybierać tylko complete trees według brakujących ujść. Dla M83 kwestia jest wcześniejsza: trzeba zachować wymóg main ≥25 i znaleźć geometrię, która go spełni, albo uzyskać jawną decyzję o lokalnej regule długości. Nie obniżać minLen ani nie rozszerzać short exception bez takiej decyzji.
