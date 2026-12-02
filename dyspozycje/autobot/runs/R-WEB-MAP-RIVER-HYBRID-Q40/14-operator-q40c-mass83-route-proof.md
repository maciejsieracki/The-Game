# Q40=C — M83: wyczerpujący dowód braku legalnego main ≥25

**Podstawa:** kandydat `e2814637`; polecenie Kontroli c5a9b105. Analiza dotyczy konkretnej końcowej masy o 83 heksach z Continents 168×120 seed 42. Nie zmieniono kodu produkcyjnego, `minLen`, długości gałęzi, separacji, hierarchii ani wyjątku cieku. Bez publikacji, push/deploy.

## Werdykt

Na tej geometrii nie istnieje legalna trasa main długości 25 w grafie kroków dopuszczonym przez obecny tree tracer. Deterministyczny DFS objął wszystkie 59 startów `seaDist` 1–2 oraz każdy dopuszczalny następny heks, bez ograniczenia do trzech najwyżej ocenionych przez zachłanny scorer. Pełne przeszukanie zakończyło się po 22,955 stanach — poniżej ustawionego limitu 1,000,000 — a najdłuższa dopuszczalna trasa miała 19 heksów. Każdy stan był prostą ścieżką bez powtórzeń, więc brak ścieżki długości 25 jest wynikiem wyczerpującym dla opisanych reguł.

To rozstrzyga wcześniejszą niepewność: dalszy ranking pełnych poddrzew według coverage nie może pomóc M83, bo nie ma kompletnej legalnej main do rozbudowy. Rekomendacja: nie zwiększać losowań ani nie obniżać `minLen`; zachować M83 jako udokumentowaną, nierozwiązaną bramkę geometrii i wrócić do polityki końcowych mas, jeśli akceptacja wymaga drzewa na każdej masie od 57.

## Reguły włączone do grafu wyszukiwania

Dla mapy Standard 168×120 obecny `resolveRiverMapParams('medium').minLen` wynosi 25. Dla źródłowej main od wybranego ujścia uwzględniono:

- wszystkie 59 kandydatów ujścia na masie, czyli lądowe heksy o `seaDist` 1–2;
- tylko sąsiednie heksy z tej samej końcowej masy; bez powtórzeń heksów;
- `seaDist ≥ 2` po kroku od startowego ujścia;
- `allowReliefTraversal=false`: góry/wzgórza nie mogą być traversowane (start może być źródłem);
- twardy meander przez pierwsze 8 kroków (`seaDist` nie maleje), z dokładnym fallbackiem generatora: odpuszczenie meandra dopiero gdy dla bieżącego prefiksu nie ma żadnego innego legalnego kroku;
- istniejące ograniczenie okna skrętu: lokalny krok nie przekracza ±60°, a suma skrętów w ostatnim oknie 6 pozostaje w zakresie ±1.

DFS rozszerzał każdy legalny sąsiedni krok, nie stosował losowania i nie ograniczał wyboru do top-3 kandydatów scorera. To jest nadzbiór dróg, które może wybrać bieżący losowy scorer; brak trasy długości 25 w tym nadzbiorze wyklucza legalną trasę w aktualnym tracerze. Końcowy test skontrolował również sąsiedztwo, okno skrętu i dojście odwróconej ścieżki do morza.

## Wynik M83

| Miara | Wynik |
|---|---:|
| Końcowe heksy masy | 83 |
| Legalne starty ujścia | 59 |
| Prefiksy/stanów DFS | 22,955 |
| Limit DFS | 1,000,000 |
| Limit głównej rzeki | 25 |
| Najdłuższa legalna main | **19** |
| Ścieżka ≥25 | **brak** |
| Adjacency / turn window / sea outlet / uniqueness najlepszej ścieżki | PASS / PASS / PASS / PASS |

Najdłuższa trasa w kolejności mouth→inland:

```text
29,72 → 29,71 → 28,71 → 27,71 → 27,70 → 28,69 → 29,68 → 29,67 → 28,67
→ 27,68 → 26,68 → 26,67 → 27,66 → 28,65 → 28,64 → 27,64 → 26,65 → 25,65 → 25,64
```

Profil `seaDist`:

```text
1, 2, 2, 2, 3, 4, 4, 4, 4, 3, 2, 2, 3, 3, 2, 2, 3, 2, 2
```

Trasa przechodzi istniejący próg `seaDist`, jest unikalna, nie łamie okna skrętu i kończy przy morzu. Jej długość 19 — nawet przy legalnym źródle i kształcie — nie spełnia 25.

## Budżet pól na pełne drzewo

W `growRiverTreeBranch` długości minimum liczą nowe heksy poza korzeniem rodzica: medium ≥6, tributary ≥2. Przy main długości 25, wszystkie na lądzie w tym tracerze, pełne 1:4:16 potrzebuje minimum:

| Część | Nowe heksy lądu |
|---|---:|
| Main | 25 |
| 4 średnie × 6 | 24 |
| 16 małych × 2 | 32 |
| **Razem minimum** | **81** |
| M83 — pozostały zapas | **2** |

Zapas dwóch heksów nie jest sam w sobie sprzecznością liczbową, ale wymaga niemal idealnego upakowania: każdy z 20 ogonów gałęzi musiałby pozostać na minimum z najwyżej dwoma heksami nadmiaru. Najdłuższa znalezioną 19-main ma 9 wewnętrznych pozycji z `seaDist≥3`, dających optymalnie 5 średnich anchorów po samym rozstawie 5/2, z pominięciem wykonalności wzrostu gałęzi. To pokazuje, że już sama liczba anchorów na tej krótszej ścieżce nie wyjaśnia braku; rozstrzygającą blokadą dla M83 jest `minLen=25` przy istniejącej legalnej geometrii main.

## Odtworzenie

Dodano `gra/tools/river-tree-main-route-feasibility.cjs`. Jednorazowe wygenerowanie geometrii i DFS:

```sh
node gra/tools/river-tree-main-route-feasibility.cjs
```

Dla szybkiego odtworzenia na zapisanym snapshotcie:

```sh
node gra/tools/river-tree-main-route-feasibility.cjs --snapshot=/path/to/map-snapshot.json
```

`--max-nodes=N` zmienia wyłącznie limit diagnostycznego DFS. Wynik z tej sesji dla snapshotu seed 42: `expanded=22955`, `exhaustive=true`, `foundRouteAtMinLen=false`, `longestLength=19`.

## Status gate

Wynik jest dowodem przeciwko wykonalności M83 pod obecnym `minLen=25`, nie dowodem zielonej akceptacji Q40. Hierarchia i limit ujść pozostają nietknięte; M83 nadal nie może dostać full tree w ramach tych dwóch wymagań naraz. Nie uruchamiano ponownie całej dużej bramki, bo test nie zmienia generatora i dotyczy lokalnej geometrii. Nie wdrożono rankingu pełnych poddrzew: na tym fixture nie ma legalnej main o wymaganej długości, której coverage można by optymalizować.
