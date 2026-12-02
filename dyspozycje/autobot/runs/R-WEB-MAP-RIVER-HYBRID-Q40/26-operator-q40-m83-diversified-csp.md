# Q40 M83 diversified route-package search checkpoint

**Werdykt: BLOCK dla pełnej pary i integracji.** Punkt wyjścia: `b71e6b9a20c9be65b77ad4d7d2ae9c1d8c1158f3`. Bez zmian produkcyjnego generatora, maski lądu, wyjątków progowych ani wartości 1:4:16.

## Zdalne refy i zakres

Bezpośrednie `git ls-remote https://github.com/maciejsieracki/The-Game.git` zwróciło:

- `codex/q40-c-small-streams`: `b71e6b9a20c9be65b77ad4d7d2ae9c1d8c1158f3` (HEAD tego WIP),
- `RIVVAR-wip/hybrid-q40`: `098484ff3d4014e467bc88eee9a0b501d480487a`,
- `codex/rivvar-origin-main`: `95b4170848efee8512aa3684edadbb4b8dbfe8ac`.

Lokalne `origin` klonu roboczego wskazuje na `/workspace/The-Game`; do weryfikacji GitHub użyto jawnego URL powyżej. Zachowano reguły z decyzji Q40 i raportów 24/25: M83, pełne 1:4:16, krótka trasa tylko 8–56, odstęp ujść ≤7, nienaruszona maska. Nie poluzowano bramek. Bez trafienia kandydata nie uruchamiano produkcyjnej walidacji krawędzi.

## Zróżnicowanie przesiewu

Użyto wyczerpującego indeksu tras z raportu 23 oraz solo-screeningu z raportu 24. Wprowadzono deterministyczne przetasowanie kolejności 13 753 tras (xorshift32 seed `0x9e3779b9`) razem z odpowiadającymi rekordami solo, aby ograniczyć uprzywilejowanie wczesnych ujść podczas ograniczonego czasu. Kierunkowy screen zachował twarde limity: 100 s, RSS 400 MB, maksymalnie 20 mln par i limit kandydatów 1 000.

Wynik przetasowanego screenu: 66 752 par odwiedzone, 133 504 kolejności, 24 694 przeszły screen wolnej przestrzeni, 1 658 screen drugiego drzewa i 87 screen pierwszego drzewa. Screen zakończył się limitem czasu; 111 wyników pozostało nierozstrzygniętych, w tym 72 z powodu przerwania generacji pakietów. To nie jest pełne przeszukanie par tras. Z 87 kandydatów wyodrębniono 15 różnych par ujść. Dla każdej wybrano reprezentanta, a następnie dodatkowo krótki i długi wariant trasy w danej parze ujść (łącznie 25 par tras).

Uruchomiono istniejący bitsetowy solver pakietów na:

1. 15 trasach, po jednej dla każdej z 15 par ujść: 30 uporządkowanych przebiegów, limit 30 000 węzłów i 10 000 planów na przebieg. Wszystkie przebiegi domknięte bez limitu; 85 928 kompletnych pierwszych drzew, każde spełniało test stopnia ≤4 w modelu krawędzi ścieżek. Brak planu pary.
2. 25 zróżnicowanych trasach: 50 uporządkowanych przebiegów, limit 100 000 węzłów i 20 000 planów na przebieg. 4 przebiegi osiągnęły limit węzłów; w pozostałych domkniętych przebiegach nie znaleziono planu pary. Łącznie zapisano 192 553 kompletne pierwsze drzewa i wszystkie przechodziły walidację krawędzi ścieżek ze stopniem ≤4. Nie powstał kompletny plan drugiego drzewa.

Osobny przebieg na wszystkich 87 kandydatach został przerwany przez zewnętrzny limit 100 s przed zapisem wyniku; nie wlicza się do rozstrzygniętych wyników.

## Solver z wyborem MRV

Do bounded screeningu pakietów dodano opcjonalny tryb `--mrv`: po wybraniu zgodnego zestawu czterech grup kotwicy wybiera następny pakiet jako zmienną o najmniejszej liczbie dostępnych masek bitowych. Domyślna ścieżka pozostaje bez zmian. Smoke dla pierwszej trasy (10 s / 400 MB, budżet 100 000 węzłów) zakończył się bez limitu: solo feasible, 276 ekspansji ścieżek, 221 przypisań liści, 198 unikalnych pakietów i 386 węzłów. Ten prototyp nie został użyty w powyższym screeningu kierunkowym ani solverze pełnych planów par; nie przypisuję mu poprawy wyniku wyszukiwania. Następny krok może przenieść MRV do pełnego planowania obu drzew.

## Dowody i ograniczenia

- Snapshot maski: SHA-256 `fcc7a812a644238f09f83450b1f927983e9fa15fe30fdc51f08516ca63011427`.
- Pełny indeks tras: `51ef618681b1afb7adb60b2db4cfab83b00c3962fe4f003a2321251d68d13d9a`.
- Solo screen: `b37396ef6f2b7647414f2ed0a9f042b67e85aaf8cbce871c241d39a8b7d48705`.
- Kierunkowy screen po przetasowaniu: `525888e9dfb152cb4cd227fadb3cd97986b37c9f3d0898e2fab08dd639da5c88`.
- Raporty z przebiegów pełnych planów zachowano w `/dev/shm/q40-m83-pair-diverse-shuf1.log` i `/dev/shm/q40-m83-pair-mrv-2each.log` na czas tej sesji.
- `node --check gra/tools/river-tree-q40-full-package-screen.cjs`, smoke `--mrv` i `git diff --check` przeszły.

Wynik negatywny dotyczy tylko zbadanych tras. Nie obejmuje wszystkich 18,86 mln par przestrzennie kwalifikowanych, M145/M265, mas 57–59, przebiegu generatora map ani produkcyjnych oznaczeń tranzytowych. Brak pozytywnego świadka oznacza, że dokładny walidator produkcyjnych krawędzi nie został uruchomiony. Bez push, merge, integracji i wdrożenia.
