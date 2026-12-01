# Operator — R-WEB-MANUAL-ROAD-CITY-DRAG-Q1

STATUS: PASS WITH NOTES — implementation, targeted checks, and FALA 947 live interactions complete; Final Control remains.
DOMAIN: GAME
RUNDA: 1/5
OSTATNI POTWIERDZONY ETAP: 5/11
BAZA: `main` `9c67e2e7037861cf6b953dc3c83bf0a2bb45b9bc` (latest observed remote main)
BRANCH: `R-WEB-MANUAL-ROAD-CITY-DRAG-Q1`

## GOAL

W trybie budowania ulepszenia Droga gracz może przeciągnąć lewym przyciskiem od jednego własnego miasta do drugiego, zobaczyć deterministyczny podgląd dozwolonej trasy i po zwolnieniu zlecić budowę jej odcinków zwykłą ścieżką walidacji, kosztu i zmiany stanu.

## Zmiana

- Dodano `planManualRoadRoute`, który korzysta z istniejącego planera dróg i zwraca uporządkowane heksy od miasta do miasta; brak ciągłej legalnej trasy zwraca `null`.
- W trybie `droga` LPM na własnym mieście uzbraja przeciąganie. Hover nad drugim własnym miastem pokazuje trasę; zwolnienie buduje pośrednie heksy w kolejności przez `buildApi.createBuildRequest` i zwykłe `applyBuildRequest`.
- Filtr trasy odpowiada standardowemu terytorium używanemu przez `assertPlayerTerritoryForBuild`, odrzuca heksy innych miast i nie dopuszcza wody. Zwykły klik nadal idzie istniejącą ścieżką `handleHexClick`.
- Przeciąganie jednostki poza trybem budowy nadal odpada na dotychczasowej bramce click/drag; tryb budowy już blokował panning kamery.

## Dowody

- `TMPDIR=/dev/shm node gra/tools/manual-road-city-drag-test.cjs` — PASS: uporządkowana, sąsiadująca trasa; miasta sąsiadujące; blokada luki wodnej i luki terytorium; guardy źródła dla preview, release, zwykłej ścieżki budowy i rozdzielenia dragów.
- `./gra/node_modules/.bin/tsc --noEmit` — PASS, kod zakończenia 0.
- `git diff --check` — PASS.
- `node gra/tools/roads-city-links-only-test.cjs` — zatrzymano po 30 s, zanim test zakończył symulację 100 tur; w tym czasie działały testy pomiarowe Q40. Wynik nie jest zaliczony.
- Test live uzupełniono niżej na wydanym bundle FALA 947; niezależny Evaluator zakończył ocenę `PASS-WITH-NOTES` w `11-evaluator.md`.

## Pozostałe bramki

Brak merge do `main`, publikacji Roboczej ani integracji. Oczekuje na niezależnego Evaluatora i Final Control. WIP commit: `adf3d7e6f`.

## Zdalny checkpoint Operatora

Gałąź WIP wypchnięta i odczytana z GitHub: `R-WEB-MANUAL-ROAD-CITY-DRAG-Q1` → `3b44d916bd7b6108e0d0564f87ee0c9816e55add`; `main` pozostaje `9c67e2e7037861cf6b953dc3c83bf0a2bb45b9bc`. To potwierdza zapis etapu Operatora, nie integrację ani wydanie.

## Live UI — FALA 947

Wykonano rzeczywiste wejścia myszy w Playwright na wydanym bundle `origin/main:gra-robocza/Gra-ROBOCZA.html` z FALI 947 (SHA `9b1d15444b0a08234eacdf72dfbc4eab0abd854f`). Nową grę uruchomiono przez kreator UI; haki testowe służyły wyłącznie do przygotowania miast, terenu i puli Pracy. Każde przeciągnięcie drogi wykonano jako osobne `move → LMB down → move → LMB up`, a zwykłą budowę jako pojedynczy LMB click na heksie.

| Przypadek | Przed | Wynik po wejściu myszy | Dowody |
| --- | --- | --- | --- |
| Trasa i koszt wystarczający: Mediolan (24,14) → Akwileja (24,9) | Work 1000; sześć heksów po własnym lądzie; cztery heksy pośrednie bez dróg | Podgląd pokazał uporządkowaną trasę; po LMB release powstały drogi na (24,13), (24,12), (24,11), (24,10); Work 760 (4 × 60) | `evidence/03-road-drag-preview.png`, `evidence/03-road-drag-preview-state.json`, `evidence/03-pre-route-fixture.json`, `evidence/04-road-drag-built.png`, `evidence/04-road-drag-built-state.json` |
| Koszt częściowy: Akwileja (24,9) → Rawenna (20,9) | Work 120; pięć heksów po własnym lądzie; trzy puste heksy pośrednie | Podgląd trasy pojawił się; po LMB release powstały dokładnie dwie drogi: (23,9), (22,9); (21,9) pozostał pusty, Work 0 | `evidence/06-partial-preview.png`, `evidence/06-partial-pre-state.json`, `evidence/06-partial-route-fixture.json`, `evidence/07-partial-post.png`, `evidence/07-partial-post-state.json` |
| Nieprawidłowy cel: Mediolan (24,14) → obce Kapua (28,14) | Work 0; brak dróg na korytarzu do obcego miasta | Podgląd city-to-city nie został narysowany; po zwolnieniu wszystkie heksy korytarza pozostały bez drogi | `evidence/08-invalid-preview.png`, `evidence/08-invalid-pre-state.json`, `evidence/09-invalid-post.png`, `evidence/09-invalid-post-state.json` |
| Regresja zwykłego kliknięcia: pojedynczy heks (21,9) | Work 60; własny heks łączył się z miastem i istniejącą drogą; brak ulepszenia na heksie | Jeden zwykły LMB click zbudował Drogę na (21,9); Work 0 | `evidence/10-click-road-pre-state.json`, `evidence/11-click-road-post.png`, `evidence/11-click-road-post-state.json` |

Zrzuty stanów pochodzą z `window.__civTest.state()` i `window.__civTest.hex(q,r)`, czyli z żywego modelu załadowanego bundle. Work ustawiany hakiem w scenariuszu częściowego kosztu jest rozstrzygany poprawnie przez kod budowy, choć pasek HUD chwilowo wyświetla wartość sprzed setter-a; rozstrzygający odczyt modelu pokazuje 120 przed drag i 0 po drag. Na starcie runner zgłosił dwa brakujące zasoby 404; nie blokowały gry ani żadnego przypadku. Nie opublikowano ani nie wdrożono niczego.
