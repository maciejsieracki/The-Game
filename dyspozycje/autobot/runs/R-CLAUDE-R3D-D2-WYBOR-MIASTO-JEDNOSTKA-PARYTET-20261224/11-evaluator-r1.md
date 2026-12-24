# Evaluator, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-WYBOR-MIASTO-JEDNOSTKA-PARYTET-20261224
GOAL: Okno wyboru „miasto czy jednostka” zamyka się przy końcu tury dokładnie wtedy, gdy robi to web, a Spacja naciśnięta w oknie 3D przy otwartym wyborze daje ten sam skutek co w web.

Zachowanie portu jest zgodne z web we wszystkich zmierzonych układach. Do naprawy przed Final Control są trzy rzeczy: brak testu na podwójne przesuwanie mapy strzałką oraz dwa miejsca tabeli, które podają nieprawdę albo pomijają drogę zamknięcia.

## ZMIANY/COMMIT

Oceniany commit: `43975f93084a290a7db7b6374e2c547bd16761ab`, baza `33fa75ce51589845c94d86b363d4b37ad6775f45`. Diff przeczytany w całości: 18 plików, wszystkie na allowliście. `ui/cityUnitPick.ts`, `runtime.rs` i `gra/` bez zmian. Evaluator nie zmienił kodu.

## USTALENIA

1. **Brak testu, że strzałka z okna 3D nie przesuwa mapy drugi raz.** `src-tauri/frontend-v2/src/controller/mapWindowKeys.ts:64` celowo wysyła zdarzenie bez `bubbles`, żeby nie doszło do `cameraKeys.ts`. Po dodaniu `bubbles: true` main wysyła do kamery drugie `keyDown ArrowRight`, a wszystkie testy frontu nadal przechodzą (452, 0 błędów). Tabela podaje przy tym „drugi nie wraca do kamery (test)”; test Rust sprawdza tylko, że sama kopia nie trafia do kamery. Kryterium 7 wymaga testu, który wtedy czerwienieje.
   Poprawka: w `cityPick.test.mjs` (test „arrows go from tile to tile”, okno 3D) sprawdzić, że main nie wysyła `gpu3d_input` z `keyDown` strzałki. Atrapa `windowInput('main', …)` dziś po cichu pomija takie ładunki.
2. **Tabela dróg zamknięcia ma błąd i luki (kryterium 1: „każda droga”).** `tabela-parytet.md`, sekcje „Koniec tury” i „Pozostałe drogi zamknięcia”:
   - 26215 to `openStartupMainMenu` (menu główne), a nie nowa gra. `doStartGame` (44904) nie woła `resetStuckInteractiveState`; okno znika wcześniej, przy przejściu przez menu główne. Nowa gra z menu pauzy (26302) tej drogi nie ma.
   - Brakuje 26306 (`onMainMenu` w menu pauzy) i 16510 (założenie miasta → `hideCityPanelFull`).
   - Zdanie, że na drodze końca tury nie ma żadnego wywołującego `hideCityUnitPick`, jest za mocne. Zdobycie miasta w trakcie końca tury pokazuje okno z przyciskiem „wejdź do miasta” (34704, 36382), który woła `openCityPanelForPlayer`, a ono zamyka wybór. Wymaga to kliknięcia gracza, więc wniosek (koniec tury sam nie zamyka okna) zostaje.
   Poprawka: poprawić wiersz 26215 i dopisać brakujące drogi ze stanem portu.
3. **Przypadek, w którym okno po N się nie pojawia, nie jest opisany.** Gdy N wyprzedzi pokazanie okna, a w trakcie tury z miasta wyjdzie lub zginie dowolna jednostka ze stosu, `cityPick.ts:116` odrzuca cały klik (zmierzone: tura się kończy, odpowiedź `cityPickClosed`, okna nie ma). Web ma okno na ekranie od razu i zostawia je. Tabela oznacza ten wiersz (32622) jako ZROBIONE.
   Poprawka: opisać to w tabeli jako RÓŻNICĘ z powodem albo pokazywać okno także wtedy; wybór jednostki i tak sprawdza silnik.

## KRYTERIA

| Nr | Wynik | Podstawa |
|---|---|---|
| 1 | CZĘŚCIOWO | ustalenia 2 i 3; wiersze N i przycisku są i mają poprawny wniosek |
| 2 | PRAWDA | droga `advanceSeat` prześledzona w pinie, także grafem wywołań. N z obu okien zostawia okno; jednostka martwa lub poza miastem nie jest zaznaczana. Przycisku w main nie ma |
| 3 | PRAWDA | Chromium: Spacja po strzałkach i przy przejściu fokusu daje jeden wybór, bez końca tury |
| 4 | PRAWDA | 1, 2, Esc, N, Enter, strzałki zgodne; Tab opisany jako różnica |
| 5 | PRAWDA | usunięcie zamknięcia przy wczytaniu lub nowej grze daje czerwony test; test odświeżania paneli przechodzi |
| 6 | PRAWDA | zmienione oczekiwania mają następców i wiersz z web |
| 7 | CZĘŚCIOWO | ustalenie 1; pozostałe sprawdzone mutacje czerwienieją |

## TESTY

Własny świeży worktree, usunięty po pracy razem z katalogiem `.target`.

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` | 191 przeszło, 0 błędów, 4 pominięte |
| clippy `--all-targets -D warnings`, z `gpu3d` i bez | czysto |
| `cargo fmt --check`, `git diff --check` | czysto |
| `node --test`, wszystkie pliki frontu | 452 przeszło, 0 błędów, 1 pominięty |
| `npx tsc --noEmit`, `npm run check` | czysto |
| `pomiar-chromium.mjs` | 26 z 26 zgodnych, wynik identyczny z `chromium-po.json` |

- **Mutacje:** 8 własnych, 7 czerwonych, 1 przeżyła (ustalenie 1). Czerwone: N zamyka okno, `presentSession` zamyka okno, wczytanie nie zamyka, nowa gra nie zamyka, brak naciśnięcia kafla, brak kopii strzałki, brak sprawdzenia jednostki.
- **Próbne scalenie:** bez konfliktów z `claude-wip/d2-bitwa-f` (bd60bdf74e) i `claude-wip/d2-wyciek-resize` (ea0006de4f).
- **Ograniczenie pomiaru w Chromium:** słuchacz klawiszy strony web jest w skrypcie odtworzony. Porównany z `main.ts:43908-44040`: dla Escape, Spacji i N zgodny w zakresie potrzebnym przy otwartym oknie.
- **Nie powtórzono:** stanu PRZED z raportu Operatora (190 testów Rust, 440 frontu, 6 z 26 układów).

## BLOKADY

Brak. NIE_ZMIERZONO: natywna aplikacja, czyli prawdziwe przejście fokusu między oknami systemu.

RUNDY: 1/5
NASTĘPNY KROK: Obrona (ustalenia 1-3), potem Final Control
DEPLOY/PUSH: NIE WYKONANO
