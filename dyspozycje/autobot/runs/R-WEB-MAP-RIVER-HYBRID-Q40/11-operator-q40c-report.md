# Operator Q40=C — wynik wariantu C (2026-12-02)

## Decyzja, zakres i werdykt

Pracę wykonano na odizolowanej gałęzi `codex/q40-c-small-streams`, bazującej bezpośrednio na `a0639978` (`origin/main` wskazanym w zleceniu). Implementacja bazuje na kandydacie `RIVVAR-wip/hybrid-q40` / `098484ff`; nie przenosi jego zmian bazowych, tylko adaptuje Q40 do aktualnego main. Zmiany pozostają poza main, bez push, merge ani deploy.

Q40=C autoryzowało ocenę hybrydy, nie jej akceptację. Zachowane są: minimum 4 średnie ścieżki na każdą główną, minimum 4 dopływy na każdą średnią (1:4:16) oraz niezmieniony limit najwyżej 7 heksów brzegu między ujściami. Samodzielne krótkie cieki są dozwolone wyłącznie dla końcowych mas lądu 8–56; każdy ma 2–8 heksów, sąsiadujące kroki i osiąga morze. Masy 57–59 zostały osobno sprawdzone jako przypadki negatywne i nie wchodzą w wyjątek. Żadna bramka ani próg testu ujść nie została osłabiona.

**Werdykt: częściowo zielony, łączne kryterium Q40 niezaliczone.** Małe i duże testy hierarchii oraz małych ujść są zielone; duży niezmieniony test odstępu ujść nadal czerwony. Nie rekomenduję integracji ani akceptacji. Wymaga dalszej zmiany geometrii lub koordynacji drzew/ujść przy zachowaniu reguł; aktualny kandydat jest reprodukowalnym checkpointem dla niezależnego Evaluatora.

## Zmiany implementacji

- Drzewo generowane po ostatnim scaleniu i korektach końcowych mas lądu; główne drzewa obejmują masy od 57 hexów. Pełne drzewo zachowuje kontrakt per rodzic.
- Dla mas 8–56 generator dodaje krótkie, samodzielne ścieżki do morza, a późniejsze pruning, reachability i liczenie pokrycia uznają je wyłącznie na kwalifikujących się masach.
- Każdy punkt ścieżki krótkiej musi należeć do tej samej końcowej masy o rozmiarze 8–56. Przypadki syntetyczne 7, 8, 56, 57, 59, 60 sprawdzają granicę wyjątku. 57 i 59 są odrzucone; wyjątek nie rozszerza się.
- Wyborowi głównych drzew nadano priorytet dla największej niepokrytej luki przybrzeżnej. To nie domknęło dużej bramki.
- Test negatywny z wyłączonym trybem drzewa pozostaje aktywny i wykrywa naruszenie 1:4:16.

## Testy

| Polecenie / zestaw | Wynik | Zakres |
|---|---:|---|
| `npx tsc --noEmit -p tsconfig.json` | zaliczony | typy TypeScript |
| `node tools/river-tree-proportion-test.cjs --quick` | 68/68 | 84×60: Continents s1, s7, s42, s99, s2026 i Pangea s7; per-parent 1:4:16, korzenie gałęzi, rodzaje ścieżek, sąsiedztwo, short 8–56/2–8/morze, małe ujścia ≤7; syntetyczne granice; czerwona mutacja |
| `node tools/river-tree-large.cjs --quick` (narzędzie diagnostyczne usunięte z drzewa roboczego) | 27/27 | duże: Continents 168×120 s42 i Earth 168×120 s7; per-parent 1:4:16, sąsiedztwo, small-mass gap ≤7; granice i mutacja |
| `node tools/river-mouth-gap-enforce-test.cjs` | 2 pass / 2 fail | duże Continents 168×120 s42 i Pangea 168×120 s7; istniejąca bramka bez zmian: ogon wodny oraz max gap 7 |

Mały test dał 68/68, w tym 6 syntetycznych granic. Duży test hierarchii dał 27/27. Pełna bramka dużych map nie przechodzi: oba przypadki przechodzą kontrolę długiego ogona wodnego, ale zawodzą limit ujść. Nie pomijam tego czerwonego wyniku.

## Duża geometria końcowa — final r4

Ujścia i pokrycie policzono na końcowych masach po generacji. `coast` to liczba heksów brzegu, `covered` — heksy pokryte przez ujścia uznane przez test, `trees` — liczba drzew głównych na masie, `gap` — najgorsza odległość brzegowa do ujścia. Limit gap=7.

| Mapa / masa lądu | Land | Coast | Covered | Main trees | Worst gap | Wynik |
|---|---:|---:|---:|---:|---:|---|
| Continents s42 / masa 1 | 265 | 112 | 0 | 0 | 112 | fail |
| / masa 2 | 145 | 86 | 0 | 0 | 86 | fail |
| / masa 3 | 810 | 115 | 11 | 2 | 27 | fail |
| / masa 4 | 128 | 49 | 0 | 0 | 49 | fail |
| / masa 5 | 590 | 107 | 0 | 0 | 107 | fail |
| / masa 6 | 2005 | 199 | 13 | 4 | 30 | fail |
| / masa 7 | 1011 | 183 | 6 | 2 | 43 | fail |
| / masa 8 | 83 | 34 | 0 | 0 | 34 | fail |
| / masa 9 | 340 | 76 | 0 | 0 | 76 | fail |
| / masa 10 | 399 | 82 | 0 | 0 | 82 | fail |
| / masa 11 | 113 | 65 | 0 | 0 | 65 | fail |
| Pangea s7 / masa 1 | 7056 | 313 | 47 | 12 | 22 | fail |

Continents: 11 kwalifikujących się mas nie przechodzi, najgorsza luka 112. Pangea: 1 masa nie przechodzi, luka 22. Małe krótkie cieki w tej wersji nie zmieniły wyniku tych dużych mas, bo są one powyżej granicy 56. Z danych wynika konkretny konflikt rozmieszczenia: nawet preferowanie największej brakującej luki nie umieszcza wystarczającej liczby pełnych drzew na każdym długim brzegu. Nie obniżono wymagań hierarchii, by sztucznie zapełnić brzeg.

Minimalna liczba drzew nie jest tu wyliczana z samej liczby heksów brzegu: jedno ujście pokrywa wiele sąsiednich pozycji zależnie od topologii i położenia ujść. Zapisujemy faktyczną liczbę drzew, pokrycie i zmierzony najgorszy gap, bez mylącego przelicznika.

## Baseline i iteracje r1–r4

Wszystkie duże przebiegi to telemetria `generateMap` z testowego harnessu. Czasy są pojedynczymi pomiarami, a nie serią powtórzeń w ekskluzywnym slocie; nie należy przypisywać im pewności benchmarku ani wnioskować o samej przyczynowości.

| Wersja | Continents s42: czas / złe masy / worst gap / tail failures | Pangea s7: czas / złe masy / worst gap / tail failures | Zmiana / uwaga |
|---|---|---|---|
| Baseline `a0639978` | 179,087 ms / 8 / 18 / 4 | 22,919 ms / 1 / 15 / 0 | mouth gate fail na obu; długie ogony na Continents |
| r1: Q40, target 140 bez priorytetu luk | 105,695 ms / 11 / 112 / 0 | 57,569 ms / 1 / 28 / 0 | mouth gate fail na obu |
| r2: target 80 + priorytet brakujących luk | 128,440 ms / 11 / 112 / 0 | 59,334 ms / 1 / 22 / 0 | mouth gate fail na obu; mniejszy target pogorszył liczbę drzew na Pangea |
| r3: target 140 + priorytet luk | 83,903 ms / 11 / 112 / 0 | 50,844 ms / 1 / 22 / 0 | mouth gate fail na obu |
| r4 checkpoint: r3 + per-mass raport | 85,360 ms / 11 / 112 / 0 | 48,825 ms / 1 / 22 / 0 | aktualny kod/test; brak istotnej zmiany bramki |

Względem jednej pomiarowej pary baseline, r4 jest około 52% szybsze na Continents, ale około 2,13× wolniejsze na Pangea. To nie jest formalny wynik performance dispatch: brak powtórzeń, pozostałych seedów/typów/poziomów gęstości oraz niezależnej kontroli zmienności. Dodatkowo mouth gate ma więcej niezaliczonych mas na Continents niż baseline (11 vs 8), choć usuwa baseline'owe naruszenia długich ogonów (0 vs 4). Wynik performance nie unieważnia czerwonej bramki jakości.

## Blokady i dalszy krok

1. Nie ma obecnie wykazanego wariantu, który na tych dużych mapach jednocześnie przechodzi hierarchię i istniejący limit ujść. Zwiększenie liczby pełnych drzew grozi budżetem miejsca/rozłącznością; porzucenie gałęzi lub luźne krótkie ujścia naruszyłoby jawny kontrakt.
2. Do akceptacji potrzebne jest kolejne rozwiązanie rozmieszczenia pełnych drzew na wielkich masach (albo udokumentowana decyzja właściciela o zmianie zakresu — nie jest to częścią tego commitu), a następnie pełny zestaw powtórzonych pomiarów według dispatch.
3. Wynik należy oddać niezależnemu Evaluatorowi jako czerwony checkpoint; nie merge'ować i nie deployować bez wymienionych w decyzji bramek niezależnej oceny, FC i zweryfikowanego ROBOCZA.

Logi surowe z bieżącej sesji były w `/dev/shm/q40-small-test.log`, `/dev/shm/q40-c-large-tree-r3.log`, `/dev/shm/q40-c-large-gap-r4.log`, `/dev/shm/q40-baseline-large.log`. Tabele powyżej zachowują wyniki konieczne do reprodukcji i porównania w repozytorium.
