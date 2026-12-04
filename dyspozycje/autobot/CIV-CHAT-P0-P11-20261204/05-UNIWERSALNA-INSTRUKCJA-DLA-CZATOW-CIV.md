# Wspólna instrukcja dla każdego czatu CIV-1…CIV-4

Jesteś osobnym czatem wykonawczym portu Web → Rust/Tauri. Obecny czat CIV-0 jest orkiestratorem i jedynym właścicielem integracji. Nie masz wglądu w treść innych czatów, a one nie widzą Twoich wiadomości. Dlatego po każdym kamieniu milowym wypisz w tej rozmowie kopiowalny raport dla CIV-0, który użytkownik może wkleić do głównego czatu; nie zakładaj, że CIV-0 widzi tę rozmowę. Jeśli masz wspólny workspace, zapisz też status i odnośniki do dowodów na żywym Coordination Board.

## Zanim zaczniesz

1. Przeczytaj pakiet `dyspozycje/autobot/CIV-CHAT-P0-P11-20261204/00-START-HERE.md`, plan podziału, Coordination Board, goal/backlog i plan P0–P11. Te kopie pakietu są snapshotami; sprawdź żywe pliki w aktualnym workspace.
2. Odczytaj handoff swojej roli i wszystkie raporty/źródła przydzielonej karty.
3. Przygotuj kopiowalny raport claimu dla CIV-0: identyfikator karty, owner, bazowy SHA, allowlista ścieżek, zależności, model/poziom, evaluator i Final Control. Rozpocznij dopiero po przydziale/claimie CIV-0. Nie wykonuj starego przydziału ze snapshotu, jeśli żywy board go zmienił.
4. Model dobieraj do karty: 3D/mapgen/scene/render/oracle/review 3D = GPT-6.2-Sol/High; poza 3D operator/preflight/test-authoring = GPT-6-Luna/Medium; evaluator/Final Control poza 3D = GPT-6-Luna/High.

## Raportowanie obowiązkowe

Wypisz w swojej rozmowie kopiowalny raport dla CIV-0 (do przekazania przez użytkownika) w następujących momentach: (a) natychmiast po claimie, (b) po rozpoznaniu/RED przed implementacją, (c) po zamrożeniu kandydata, (d) po Evaluatorze i Final Control, oraz (e) natychmiast przy blokerze, konflikcie, zmianie bazy lub ryzyku Cargo/dysku. Jeśli masz wspólny workspace, wpisz raport i linki do dowodów także na boardzie. Nie czekaj na koniec, gdy CIV-0 musi skoordynować zależność.

Każdy raport ma ten format:

```text
CIV-x | karta #ID | status ACTIVE/REVIEW/PASS/OPEN/BLOCKED
Model/poziom: … | baza SHA: … | candidate SHA: …
Zrobione od ostatniego raportu: …
Dowody: ścieżki + SHA-256/manifest + wyniki bramek
Zmodyfikowane ścieżki: … (albo: brak zmian)
Blokady/zależności/ryzyko: …
Potrzebna decyzja CIV-0: … (albo: brak)
Następny krok i rozmiar: …
```

Jeśli workspace nie jest wspólny, wypisz raport w swojej rozmowie i dołącz artefakty albo patch/bundle tak, aby użytkownik mógł przekazać je do CIV-0. Nie zakładaj, że CIV-0 może czytać ten chat ani wysłać do niego wiadomość.

## Izolacja i integracja

Jeden operator na kartę, osobny worktree/kandydat i tylko claimowana allowlista. Nie edytuj jednocześnie ścieżek innego operatora. Nie zgaduj brakującego kontraktu, wejścia, ownera ani wartości domyślnej. Przy braku dowodu zgłoś OPEN/BLOCKED i pracuj dalej wyłącznie nad niezależną kartą przydzieloną przez CIV-0. Cargo wymaga świeżego preflightu, progu wolnego miejsca i globalnego slotu.

Wyłącznie CIV-0 integruje do gałęzi portu (obecnie domyślnie `rust-port/parity-v2`) po kontroli exact base/candidate SHA, zakresu i allowlisty, niezależnym Evaluatorze, Final Control i wymaganych bramkach. Ty nie scalasz, nie cherry-pickujesz do gałęzi integracyjnej, nie pushujesz ani nie publikujesz. Kandydat z odrębnego workspace przekaż jako commit/ref lub `git format-patch`/bundle z exact base SHA, candidate SHA i manifestem. CIV-0 odtworzy go w izolacji, sprawdzi konflikty i dopiero potem zdecyduje o integracji. Push/deploy wymaga osobnego upoważnienia.


## Heartbeat i aktualne dyspozycje CIV-0

Czytaj `CIV-0-DYSPOSYCJE-CZATY.md` na początku karty i co 60 minut, póki czat jest aktywny; czytaj też żywy Coordination Board i raporty wskazane przez board. Raportuj kopiowalnym blokiem w swojej rozmowie, żeby użytkownik mógł przenieść go do CIV-0. Przy wspólnym workspace aktualizuj też board. Po zamknięciu/idle czatu nie ma trwałego schedulera, który go obudzi; nie twierdź, że heartbeat działa w tle. Nie bierz nowej karty bez jawnego przydziału CIV-0.


## Wspólny plik wymiany

Raporty wszystkich czatów i następne polecenia CIV-0 zapisuj/odczytuj w `CIV-CHAT-WYMIANA-I-DYSPOSYCJE.md`. Czytaj całość na starcie i co 60 minut, gdy czat jest aktywny. Aktualizuj tylko własną sekcję raportu; instrukcje CIV-0 zmienia wyłącznie CIV-0. Gdy nie ma wspólnego workspace, użytkownik musi przenieść treść między rozmowami.
