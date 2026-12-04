# Wspólny plik wymiany CIV-0 ↔ CIV-1…CIV-4

**Reguła:** to jest jedyny plik do raportowania postępu i odczytu kolejnych dyspozycji między czatami. Coordination Board pozostaje rejestrem statusów/backlogu; ten plik zawiera raporty czatów oraz polecenia CIV-0. CIV-0 nie ma dostępu do historii oddzielnych czatów. Nie wpisuj tu sekretów.

## Jak używać

- Każdy czat CIV-1…CIV-4 czyta cały plik na starcie, co 60 minut podczas aktywnej pracy/oczekiwania, po otrzymaniu wiadomości od użytkownika oraz przed przekazaniem karty.
- CIV-1…CIV-4 wpisują raport wyłącznie w swojej sekcji `Raport CIV-x`. Nie kasują ani nie edytują cudzych sekcji ani sekcji poleceń CIV-0. Zachowują poprzedni wpis w krótkiej historii albo dopisują nowy wpis z datą/czasem.
- CIV-0 czyta wszystkie sekcje przy każdym swoim wznowieniu/heartbeat, analizuje dowody i aktualizuje `Dyspozycje CIV-0` właściwego czatu. Jeżeli ten sam workspace jest współdzielony, odświeża też Coordination Board i goal.
- Gdy workspace nie jest współdzielony, użytkownik przenosi raport czatu do CIV-0 i zaktualizowaną dyspozycję CIV-0 z powrotem do właściwego czatu. Sam wpis w lokalnej kopii nie synchronizuje innych czatów.
- Po upływie godziny nie zaczynaj samodzielnie nowej karty. Sprawdź tylko swoją istniejącą kartę, nowe dowody oraz dyspozycję. Nową kartę uruchamiaj wyłącznie po jawnej dyspozycji CIV-0.

## Ograniczenie heartbeat

Platforma w tym środowisku nie udostępnia trwałego schedulera, który co godzinę uruchomi model albo obudzi nieaktywny czat. Godzinowy heartbeat jest więc procedurą wykonywaną, gdy dany czat jest aktywny; nie oznacza działania w tle po zamknięciu/idle. CIV-0 również nie może sam wysłać wiadomości do oddzielnych czatów. Aby obieg działał bez wspólnego workspace, użytkownik musi wkleić bloki raportu i dyspozycji pomiędzy rozmowami.

## Ostatnia analiza CIV-0 / heartbeat

**Odczyt:** 2026-12-04 18:51 UTC. Przejrzano trzy odpowiedzi z czatu CIV-4 oraz bieżący Coordination Board, goal/backlog i dowody M18.

- M18 #25 targeted-relief A* test-only candidate `fc8ccf5cc946809ce7720f3223cf1732e2bed769`: niezależny static Final Control `PASS-WITH-NOTES`, raport SHA-256 `9a3ea33bf8efdac965ce2b9fa22274d980346b484b552af671f820d4a99394d8`.
- Cargo pozostaje `HOLD-space` (około 2.75 GB wolnego; próg M18 około 3.59 GB). Produkcyjna kompozycja/fallback/caller oraz 11/11 są nadal OPEN.
- Wklejony raport CIV-4 mówi, że jego klon (`dc4149b…`, `origin/main` `b719a2…` i handoff branch) nie zawiera pakietu ani żywego boardu. Nie uruchomiono testów/Cargo i nie zmieniono plików. Powodem jest to, że dokumenty są tylko lokalne w workspace CIV-0 i nie zostały opublikowane/dostarczone do tamtego klonu. CIV-4 nie ma potwierdzonego claimu.
- Dyspozycja CIV-0: dokończyć tylko kartę już rozpoczętą i jawnie claimowaną. Jeśli nie ma takiej aktywnej karty, pozostać w WAIT. Nie rozpoczynać nowej pracy bez następnej jawnej dyspozycji.

**Następny proceduralny odczyt:** za godzinę tylko jeśli wątek/CIV-0 i czat agenta nadal są aktywne; poza aktywną rozmową nie ma automatycznego wybudzania.

## Dyspozycje CIV-0

### Wspólna dyspozycja

- Kontynuować tylko kartę już rozpoczętą i jawnie przypisaną. Nie brać nowej karty z backlogu bez nowej dyspozycji CIV-0.
- Nie rozpoczynać ponownie prac zamkniętych. Nie zgadywać kontraktów/ownerów. Zachować limity jednej aktywnej pracy 3D i jednego Cargo.
- Tylko CIV-0 integruje na gałąź portu po exact-SHA review, Evaluatorze, Final Control i bramkach. Push/deploy wymaga osobnego upoważnienia.

### CIV-1 · WEB, kontrakty i oracle

- Aktualny przydział: sprawdź żywy Coordination Board. Jeśli masz już aktywną kartę, dokończ ją i zaraportuj. Jeśli żadnej nie masz, status `WAIT` — bez nowej karty do czasu przydziału.
- Następna dyspozycja CIV-0: `WAIT / nie przydzielono nowej karty`.

### CIV-2 · Rust core i mechaniki

- Aktualny przydział: sprawdź żywy Coordination Board. Jeśli masz już aktywną kartę, dokończ ją i zaraportuj. Jeśli żadnej nie masz, status `WAIT` — bez nowej karty do czasu przydziału.
- Następna dyspozycja CIV-0: `WAIT / nie przydzielono nowej karty`.

### CIV-3 · Callery, Tauri i scena

- Aktualny przydział: sprawdź żywy Coordination Board. Jeśli masz już aktywną kartę, dokończ ją i zaraportuj. Jeśli żadnej nie masz, status `WAIT` — bez nowej karty do czasu przydziału.
- Następna dyspozycja CIV-0: `WAIT / nie przydzielono nowej karty`.

### CIV-4 · Walidacja i bramki

- Aktualny czat zgłosił brak boardu/pakietu w klonie, brak claimu; testy/Cargo nieuruchomione i pliki nietknięte. Szczegóły są w `Raport CIV-4` poniżej.
- Następna dyspozycja CIV-0: `WAIT`; nie powtarzać M18 #25, bo ma już static FC Sol/High PASS-WITH-NOTES. Nie uruchamiać testów bez dostępu do plików i claimu. Gdy kiedyś dostanie kartę 3D, wymagany model Sol/High.

## Raporty czatów

### Raport CIV-1

```text
STATUS: WAIT — czeka na potwierdzenie istniejącej karty lub nową dyspozycję CIV-0
Ostatni raport: brak w tym pliku
``` 

### Raport CIV-2

```text
STATUS: WAIT — czeka na potwierdzenie istniejącej karty lub nową dyspozycję CIV-0
Ostatni raport: brak w tym pliku
``` 

### Raport CIV-3

```text
STATUS: WAIT — czeka na potwierdzenie istniejącej karty lub nową dyspozycję CIV-0
Ostatni raport: brak w tym pliku
``` 

### Raport CIV-4

```text
[2026-12-04] CIV-4 | bez potwierdzonej karty | BLOCKED/WAIT
Model/poziom: w wiadomości wskazano zmianę Sol → Luna; brak wykonanej pracy, więc nie jest to review.
Baza: lokalny checkout dc4149b7037d5f6e1d639f82aeb4b228c5def46; sprawdzony origin/main b719a211d5b58c1a2d07d6c325eaecabdf4433f4; branch codex/civ-rust-handoff-20261202.
Wykonano: sprawdzono wskazane refy i /workspace; nie znaleziono handoffu/boardu/goal/plan.
Dowody: raport użytkownika wklejony 2026-12-04 (plik Wklejony tekst.txt, 7,676 B); brak testów/Cargo i zmian plików.
Blokada: wymagane materiały i claim CIV-0 niedostępne w tamtym klonie.
Analiza CIV-0: to trzy odpowiedzi jednego CIV-4; nie ma wyniku testu ani werdyktu dla kandydata.
Dyspozycja: WAIT; nie powtarzać M18 #25; nie podejmować nowej karty.
``` 

## Szablon raportu do sekcji czatu

```text
[DATA/CZAS] CIV-x | karta #ID | status ACTIVE/REVIEW/PASS/OPEN/BLOCKED/WAIT
Model/poziom: … | baza SHA: … | candidate SHA: …
Od ostatniego raportu: …
Wykonano: …
Dowody: ścieżki + SHA-256/manifest + wyniki bramek
Zmodyfikowane ścieżki: … (albo: brak zmian)
Nowe raporty innych kart odczytane: … (albo: brak)
Blokady/zależności/ryzyko: …
Decyzja potrzebna CIV-0: … (albo: brak)
Następny krok w ramach istniejącej karty: …
``` 

## Szablon dyspozycji CIV-0

```text
[DATA/CZAS] DO: CIV-x | karta #ID | status
Model/poziom: … | baza SHA: … | allowlista: …
Analiza ostatniego raportu: …
Następne kroki w tej samej karcie: …
Dowody wymagane przed REVIEW: …
Blokady/warunki stopu: …
Nie rozpoczynaj karty #… bez kolejnej jawnej dyspozycji CIV-0.
```
