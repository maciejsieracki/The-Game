# Q40 M83 package screen after recovery

**Werdykt częściowy: BLOCK dla integracji.** Baza WIP `f591d8d1e7b28e9ef76f44de95def2f53a0144a7`.

## Pełny etap pojedynczych tras

Przywrócono przerwany skrypt, ograniczono pamięć przez deduplikację masek w obrębie kotwicy i strony. Test przepuszcza wariant z reliefem na pierwszym polu średniej gałęzi, tak jak niezależna relaksacja z raportu 22. Przesiew jest diagnostyczny. Cztery pakiety muszą się mieścić na rozłącznych polach, a każdy składa się z trzech nowych pól średniej gałęzi i czterech jednopolowych dopływów przy istniejącym rozstawie. Test nie odtwarza produkcyjnych krawędzi tranzytowych.

- 13 753 z 13 753 tras przeszukane. Dla 11 928 istnieją cztery pakiety solo, dla 1 825 ich brak, 0 nierozstrzygniętych.
- 3 121 420 ekspansji ścieżek, 3 032 557 przypisań liści, 2 697 749 masek pakietów, 5 616 952 węzły wyboru.
- 47,2 s i 141 MB RSS przy limicie 105 s / 400 MB RSS. To wydajność narzędzia diagnostycznego.
- SHA-256 snapshotu `fcc7a812a644238f09f83450b1f927983e9fa15fe30fdc51f08516ca63011427`, tras `51ef618681b1afb7adb60b2db4cfab83b00c3962fe4f003a2321251d68d13d9a`, indeksu solo `b37396ef6f2b7647414f2ed0a9f042b67e85aaf8cbce871c241d39a8b7d48705`.

## Pierwszy kandydat kierunkowy

Początkowy przebieg zatrzymano przy pierwszym dopuszczonym porządku, po 6 862 parach i 13 724 porządkach, z czego 5 076 przeszło dolną granicę liczby pól, a 204 miały cztery pakiety późniejszego drzewa poza minimalnym halo. Porządek tras 13597→219 (ujścia 29,72→25,63) miał dodatkowo cztery pakiety pierwszego drzewa po zarezerwowaniu drugiej trasy. W obu kolejnościach oryginalna miara odstępu dała 7.

Łączne pakowanie tej pary wyczerpało oba przebiegi bez trafienia limitu. Znaleziono 10 i 2 976 pierwszych drzew w modelu krawędzi ścieżek; wszystkie odrzucono przy doborze drugiego drzewa. Brak pełnego układu dla tej pary. Dwa niezależne warunki wskazały tu przypadek do testu, ale nie wystarczyły do skonstruowania kompletu.

## Druga próba kierunkowa i wspólne pakowanie

Przy limicie 16 kandydatów sprawdzono 24 071 par i 48 142 porządki, bez nierozstrzygniętego screeningu w tej części. 12 705 porządków przeszło dolną granicę liczby pól. Osiągnięcie limitu 16 zakończyło przebieg po 25,3 s przy 282 MB RSS. Następne pary pozostają nieprzeszukane.

Sprawdzono wszystkich 16 kandydatów w obu kolejnościach i odnotowano łącznie 126 393 pierwsze drzewa. Nie znaleziono pełnej pary. Cztery przebiegi osiągnęły budżet 50 000 węzłów, więc ich wynik jest nierozstrzygnięty. Pozostałe zakończyły sprawdzanie kombinacji swego modelu. Pełnego produkcyjnego walidatora nie uruchomiono, ponieważ zabrakło kandydata z dwiema sieciami.

- SHA-256 indeksu 16 kandydatów `bed17aa46b580fb4957400b3dce3f4f5a1d79dc17d2d47182e641264cc104ced`.
- SHA-256 wyniku wspólnego pakowania `0b631135673d537febefa13c3eb1ce397cc181116d1db70f8cf4992307201e58`.
- Kontrole `node --check` obu narzędzi i `git diff --cached --check` przeszły. Brak zmian produkcyjnych.

## Odtworzenie

Najpierw odtworzyć snapshot i plik wszystkich tras według raportu 23. Następnie:

```sh
timeout 115s node --max-old-space-size=300 --expose-gc gra/tools/river-tree-q40-full-package-screen.cjs --time-budget-sec=105 --rss-limit-mb=400 --screen-out=/dev/shm/q40-m83-solo-relaxed-v2.json
timeout 100s node --max-old-space-size=300 gra/tools/river-tree-q40-full-package-screen.cjs --pairs --solo-input=/dev/shm/q40-m83-solo-relaxed-v2.json --time-budget-sec=90 --rss-limit-mb=400 --screen-out=/dev/shm/q40-m83-directional-v3.json
timeout 55s node --max-old-space-size=300 gra/tools/river-tree-q40-pair-package-search.cjs --routes=/dev/shm/q40-m83-all-routes.json --candidates=/dev/shm/q40-m83-directional-v3.json --tree-node-budget=50000
```

Badano tylko M83. M145, M265, granice 57–59 oraz wydajność i bramki rozgrywki pozostają do potwierdzenia po uzyskaniu kandydata produkcyjnego.
