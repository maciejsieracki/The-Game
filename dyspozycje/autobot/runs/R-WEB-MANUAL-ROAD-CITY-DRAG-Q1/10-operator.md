# Operator — R-WEB-MANUAL-ROAD-CITY-DRAG-Q1

STATUS: PASS WITH NOTES — operator implementation and targeted checks complete; independent review remains.
DOMAIN: GAME
RUNDA: 1/5
OSTATNI POTWIERDZONY ETAP: 4/11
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
- Nie wykonano live-browser testu drag-and-release; Q40 miał wyłączność na pomiary przeglądarki. Przegląd niezależny jest wymagany.

## Pozostałe bramki

Brak merge do `main`, publikacji Roboczej ani integracji. Oczekuje na niezależnego Evaluatora i Final Control. WIP commit: `adf3d7e6f`.

## Zdalny checkpoint Operatora

Gałąź WIP wypchnięta i odczytana z GitHub: `R-WEB-MANUAL-ROAD-CITY-DRAG-Q1` → `3b44d916bd7b6108e0d0564f87ee0c9816e55add`; `main` pozostaje `9c67e2e7037861cf6b953dc3c83bf0a2bb45b9bc`. To potwierdza zapis etapu Operatora, nie integrację ani wydanie.
