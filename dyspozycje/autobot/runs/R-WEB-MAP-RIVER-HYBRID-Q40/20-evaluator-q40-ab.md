# Q40 A+B — niezależna ocena raportu 19

**Werdykt: BLOCK dla integracji, możliwa kolejna kwalifikowana próba.** Oceniany SHA 87cffc0d86d879d29207b2f5e5cb12acd7f898bf, odczytano ten sam HEAD z GitHuba. WIP bez zmian.

## Kompatybilność dwóch drzew

Raport 19 odrzuca każde sąsiedztwo dwóch systemów. To silniejsze kryterium niż generator. generateRiverTrees używa RIVER_TREE_MAIN_SEP=1, a riverGrowStepPassesSep akceptuje dystans ≥1. Nowe główne koryto może więc sąsiadować z wcześniejszym drzewem, o ile go nie przecina. growRiverTreeBranch z kolei odrzuca odległości 0 i 1 od każdego obcego systemu, ale tylko dla nowych pól odgałęzienia. Łączne ograniczenie jest kierunkowe względem kolejności. Przy drzewie 1 zbiory T₁ (wszystkie pola) i drzewie 2 ze zbiorem głównym M₂ oraz nietożsamymi z nim polami B₂ wystarcza na poziomie rozdzielenia między drzewami T₁∩M₂=∅ oraz halo(T₁)∩B₂=∅. Dalej trzeba sprawdzić pozostałe warunki graficzne, rodziców, morze i bramki. Sąsiedztwo oznacza jedynie potencjalną krawędź grafu heksów. Gra oznacza krawędź rzeki między kolejnymi punktami ścieżki, więc dwa różne heksy sąsiadujące nie łączą automatycznie drzew.

Sonda z maxJunctionEdges=5 nie zmienia checkNoRiverRings. Ta kontrola odrzuca każdy heks z 5 lub 6 oznaczonymi krawędziami. Wszystkie świadki sondy trzeba sprawdzić pod kątem rzeczywistego stopnia. Do pierwszej kolejnej próby można użyć wyłącznie limitu 4.

## Sprawdzenie M83 bez budowania gałęzi

Na zapisanych 492 trasach rankingu wyliczyłem bitset wszystkich heksów rzeczywistego największego komponentu wybrzeża w odległości BFS ≤7 od pokrytych punktów każdej trasy. Dwie trasy tworzą pełne pokrycie dokładnie wtedy, gdy suma ich bitsetów obejmuje całe to wybrzeże. Następnie odrzuciłem powtarzające się ujścia oraz wspólne heksy. Przy 28 nowych heksach na gałęzie każdego drzewa dwa główne koryta mogą zajmować łącznie najwyżej 27 pól. Są też co najmniej 32 pola na każde pełne drzewo: 28 gałęzi plus minimum cztery punkty koryta przy dwóch wewnętrznych węzłach po dwie gałęzie. M83 nie pomieści trzech.

Znaleziono 38 576 odrębnych par tras z pełnym pokryciem. 14 994 nie współdzielą heksów. 14 955 dodatkowo mieszczą się w limicie 27 pól i 8 197 z nich spełnia także symetryczne halo samych głównych koryt. W kierunkowym prescreenie 29 877 ustawień kolejności zachowuje przynajmniej 28 pól dla drugiej grupy gałęzi po odjęciu halo pierwszego main i pól drugiego main. To konieczne warunki, nigdy dowód wykonalności gałęzi. Przykładowe główne trasy z ujściami 27,63 i 26,72 mają długości 16 i 11, pozostawiają według tego warunku 29 potencjalnych heksów drugiej grupy i rzeczywisty scorer zwraca gap 7 dla tych dwóch samych tras. Skrypt: /dev/shm/q40-eval-bound/pairs.cjs. Długich bramek nie powtarzano.

## Kolejna próba

Rozpocząć od par głównych tras dających dokładne pokrycie. Uszeregować pary według luzu 27 – łączna długość i liczby możliwych pakietów średni + cztery dopływy. Sprawdzić obie kolejności. Przy pierwszym drzewie zarezerwować pola drugiego głównego koryta jako zakaz zajęcia, bez zakazu sąsiedztwa. Wspólnie wybrać po cztery pakiety na główne koryto, pilnując rozłączności, zatwierdzonej geometrii oraz miejscowych limitów. Dla drugiego drzewa po każdym wyborze pakietu pierwszego wykluczyć wszystkie jego pola i sąsiadów z nowych pól gałęzi drugiego. Przycinać gdy pozostało mniej możliwych pakietów lub pól niż wymaga liczba brakujących gałęzi. W ramach pakietu enumerować legalne kierunki i przebiegi. Obecne growRiverTreeBranch zachowuje jedną ścieżkę wybieraną przez scoring, a packer po pierwszym sukcesie gromadzi ograniczony zbiór samodzielnych drzew. Wspólna rezerwacja i enumeracja wykluczają ten problem bez rozszerzania reguł gry.

Zaliczenie próby wymaga konkretnego drzewa z 1:4:16 na rodzica, ochraniającego obrys, obustronne krawędzie, ujścia, zakaz pierścieni i próg 7 w niezmienionych kontrolach. Potem M145/M265 oraz mapowe bramki i wydajność. Negatyw z limitem pracy powinien określać liczbę rozważonych par, kierunków i pakietów.
