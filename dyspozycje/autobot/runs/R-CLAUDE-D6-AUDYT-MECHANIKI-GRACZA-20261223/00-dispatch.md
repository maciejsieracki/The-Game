# DISPATCH R-CLAUDE-D6-AUDYT-MECHANIKI-GRACZA-20261223
TEMAT: R-CLAUDE-D6-AUDYT-MECHANIKI-GRACZA-20261223 (pozycja 27 D6, tylko odczyt)
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: INFORMATIONAL
ŚCIEŻKA: A (Workflow, zgoda właściciela w sesji D6)
MODEL + EFFORT: wszystkie role haiku/high

## WYZWALACZ
Przydział orkiestratora 2026-12-23 na podstawie dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-CAMERAFOCUS-MONTAZ-MAIN-20261223/tabela-montaz.md: przed portem sprawdzić, które mechaniki już są w silniku.

## GOAL
Dla sześciu mechanik wiadomo, co silnik Rust (rust-port/engine na 3779d087a3dc444c88cdc12488df50c0b150a9d5) już ma i czy woła to sesja, a czego brakuje wobec webu (pin 07d2fbd72), tak żeby każdą dało się od razu zlecić.
Mechaniki: (1) auto-eksploracja, (2) produkcja i rekrutacja gracza, (3) bunt miasta, (4) nagrody z wiosek, (5) ukończenie cudu i zdarzenie, (6) hot seat, czyli drugi gracz przy jednym komputerze.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
K1. Dla każdej mechaniki jedna sekcja: reguła webu w punktach z plik:linia (wyzwalacz, warunki, skutek w stanie, kolejność w turze, sejw, wersja AI); gotowe klocki w Rust z plik:linia i odpowiedzią, czy woła je advance_turn albo EngineCommand; lista braków.
K2. Dla każdej mechaniki gotowy szkic dispatchu: GOAL, 3-6 kryteriów binarnych, pliki do zmiany, wielkość S/M/L, zależności (szczególnie ekonomia miast D6-17, marsze D6-23, ulepszenia D6-21) i podział, jeśli L.
K3. Proponowana kolejność sześciu tematów z jednozdaniowym uzasadnieniem.
K4. Lista danych wydarzeń dla działu D3: jakie zdarzenie tury powstaje w każdej mechanice i jakie ma pola w webie (heks, miasto, jednostka, powód).
K5. Zero zmian poza katalogiem runu.

## ALLOWLISTA
dyspozycje/autobot/runs/R-CLAUDE-D6-AUDYT-MECHANIKI-GRACZA-20261223/** (raporty etapów i jeden plik wynikowy audyt.md).

## IZOLACJA
Worktree /tmp/claude-0/s/681008379446/scratchpad/d6-audyt, gałąź claude-wip/d6-audyt-gracz, baza 3779d087a3dc444c88cdc12488df50c0b150a9d5. Cargo niepotrzebne, nie uruchamiaj go.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
„Jest w porcie” wolno napisać tylko z linią, która woła daną funkcję z produkcyjnej ścieżki sesji. Funkcja wołana wyłącznie z testów to klocek, nie mechanika. „Brak” wymaga podania wzorców wyszukiwania. Czego nie sprawdzono: NIE_SPRAWDZONO.

## CO JEST WADĄ
Zarzut blokujący: błędna reguła webu, błędne „jest” albo „brak”, pominięta zależność zmieniająca kolejność. Numer linii przesunięty o kilka wierszy, styl i niepełna lista powtarzalnych wywołań to uwagi, nie zarzuty, i nie otwierają kolejnej rundy.

## PROCEDURA NAPRAWCZA PRZY FAIL
Poprawka tylko wskazanych punktów na tym samym ID i gałęzi. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9; bez zmian gra/, bez merge do wip, PR, parity-v2, deployu.

## BRAMKI
git diff --check, zakres diffu.
