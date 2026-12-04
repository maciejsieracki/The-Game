# CIV-0 — bieżące dyspozycje i protokół heartbeat

**Właściciel:** CIV-0 (główny czat orkiestratora)  
**Stan dokumentu:** 2026-12-04 18:51 UTC  
**Powiązane pliki:** `COORDINATION-BOARD.md`, `GOAL-NOC-RUST-20261202.md`, `PLAN-P0-P11-CHAT-DISTRIBUTION-20261204.md`, `PLAN-PORT-RUST-TAURI-AKTUALIZACJA-20261204.md`, indywidualne handoffy CIV-1…CIV-4.

## Najważniejsza dyspozycja

Kontynuuj kartę, którą już rozpocząłeś i masz przypisaną. Nie rozpoczynaj następnej karty bez nowej dyspozycji CIV-0. Nie powtarzaj zakresu zamkniętego. Zgłaszaj blokery jako OPEN/BLOCKED zamiast uzupełniać brakujący kontrakt domysłem.

Ostatnia karta rozpoczęta w tym wątku: M18 #25 targeted-relief A* test-only candidate `fc8ccf5cc946809ce7720f3223cf1732e2bed769`. Static Final Control Sol/High zakończony `PASS-WITH-NOTES`, raport `/workspace/scratch/civ-autobot/m18-force-cell-target-astar-sol-high/FINAL-CONTROL-SOL-HIGH.md`, SHA-256 `9a3ea33bf8efdac965ce2b9fa22274d980346b484b552af671f820d4a99394d8`. Pozostają otwarte Cargo (brak miejsca poniżej progu), produkcyjna kompozycja/fallback i pełne 11/11. Ta karta nie jest zgodą na rozpoczęcie następnej pracy.

## Role i kolejność źródeł poleceń

- CIV-0: analizuje przekazane raporty, aktualizuje ten plik i Coordination Board, wydaje przydziały oraz jako jedyny prowadzi integrację.
- CIV-1: WEB/source, kontrakt, oracle.
- CIV-2: przydzielony Rust domain/core slice.
- CIV-3: caller/runtime/Tauri/scene/3D slice.
- CIV-4: testy, dowody, Evaluator/Final Control i bramki.

Przed pracą i przy każdym heartbeat czytaj w tej kolejności: (1) ten plik — najnowsza dyspozycja CIV-0; (2) żywy `COORDINATION-BOARD.md` — owner, status, SHA, allowlista i blokady; (3) `GOAL-NOC-RUST-20261202.md` — backlog i zależności; (4) plan P0–P11; (5) indywidualny handoff i raporty swojej karty. Nowszy jawny przydział w tym pliku/boardzie ma pierwszeństwo przed snapshotami pakietu i dawnym handoffem.

## Heartbeat agentów

Co 60 minut, **dopóki czat jest aktywny i ma rozpoczętą kartę albo oczekuje na zależność**:

1. Ponownie odczytaj ten plik i żywy board; sprawdź, czy CIV-0 zmienił status, zakres, bazę, zależność lub przydział.
2. Odczytaj nowe raporty wskazane na boardzie i porównaj je z bazą oraz dowodami swojej karty.
3. Nie zaczynaj nowej karty na podstawie samego upływu godziny. Kontynuuj wyłącznie swój aktywny zakres albo pozostań w WAIT/BLOCKED.
4. Wypisz kopiowalny heartbeat w swoim czacie, aby użytkownik mógł go przenieść do CIV-0. Jeśli workspace jest wspólny, zaktualizuj również board/run report.
5. Jeśli pojawiła się nowa dyspozycja CIV-0, potwierdź jej zakres, model, base SHA i allowlistę przed działaniem.

Heartbeat nie jest trwałym timerem: nie ma dostępnego narzędzia, które budzi nieaktywny czat co godzinę. Po zamknięciu/idle czatu agent nie wykonuje sam kolejnych odczytów. Użytkownik może wznowić czat, wkleić nowy raport albo przekazać najnowszy plik dyspozycji. CIV-0 również nie może sam wysłać wiadomości do oddzielnego czatu.

## Dwukierunkowy obieg raportów

Czat wykonawczy po każdym kamieniu milowym wypisuje u siebie poniższy kopiowalny blok. Użytkownik przekazuje blok do CIV-0; przy wspólnym repo czat dodatkowo aktualizuje żywy board i zapisuje dowody. CIV-0 czyta raporty, weryfikuje je, następnie aktualizuje ten plik/board. Użytkownik przekazuje zaktualizowaną dyspozycję do właściwego czatu, jeśli jego workspace jej nie współdzieli.

```text
CIV-x | karta #ID | status ACTIVE/REVIEW/PASS/OPEN/BLOCKED/WAIT
Model/poziom: … | baza SHA: … | candidate SHA: …
Zmiana od poprzedniego heartbeat: …
Wykonane: …
Dowody: ścieżki + SHA-256/manifest + wyniki bramek
Zmodyfikowane ścieżki: … (albo: brak zmian)
Nowe raporty innych kart, które przeanalizowano: … (albo: brak)
Blokady/zależności/ryzyko: …
Potrzebna decyzja CIV-0: … (albo: brak)
Następny krok w ramach tej samej karty: …
``` 

CIV-0 odpowiada aktualizacją tego pliku albo jawnie wklejonym poleceniem w głównym czacie. Jeżeli nie ma nowego przydziału, nie rozpoczynać kolejnej karty.

## Reguły modeli, zasobów i integracji

- 3D/mapgen/scene/render/oracle/review 3D: GPT-6.2-Sol/High.
- Poza 3D: operator/preflight/test-authoring Luna/Medium; evaluator i Final Control Luna/High.
- Maksymalnie jedna aktywna karta 3D i jeden proces Cargo. Cargo wyłącznie po świeżym preflightcie i spełnieniu właściwego progu miejsca.
- Każda karta ma exact base/candidate SHA, allowlistę, manifest i łańcuch Operator → niezależny Evaluator → Final Control. `PASS-WITH-NOTES` albo static PASS nie oznacza produkcyjnej integracji ani 11/11.
- Tylko CIV-0 integruje na gałąź portu (domyślnie `rust-port/parity-v2`) po dowodach i bramkach. Oddzielny workspace musi dostarczyć ref/commit albo patch/bundle z dokładną bazą, candidate SHA i manifestem. Push/deploy wymaga osobnego upoważnienia.


## Wspólny plik wymiany

Raporty wszystkich czatów i następne polecenia CIV-0 zapisuj/odczytuj w `CIV-CHAT-WYMIANA-I-DYSPOSYCJE.md`. Czytaj całość na starcie i co 60 minut, gdy czat jest aktywny. Aktualizuj tylko własną sekcję raportu; instrukcje CIV-0 zmienia wyłącznie CIV-0. Gdy nie ma wspólnego workspace, użytkownik musi przenieść treść między rozmowami.


## Ostatni odczyt CIV-0

2026-12-04 18:51 UTC: przeczytano trzy odpowiedzi z czatu CIV-4 i zapisano analizę w `CIV-CHAT-WYMIANA-I-DYSPOSYCJE.md`. Dwie odpowiedzi BLOCKED, jedna WAIT; jego checkout nie ma lokalnego pakietu/boardu, brak claimu; zero testów/Cargo i zero zmian plików. M18 #25 static FC PASS-WITH-NOTES jest już zamknięty na Sol/High; CIV-4 ma WAIT i nie ma powtarzać review. Cargo/HOLD-space oraz produkcyjna kontynuacja M18 są OPEN. Nie rozpoczynać nowej karty.
