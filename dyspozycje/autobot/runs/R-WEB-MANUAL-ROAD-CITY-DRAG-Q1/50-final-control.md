# Final Control — `R-WEB-MANUAL-ROAD-CITY-DRAG-Q1`

**Werdykt: PASS-WITH-NOTES.** Implementacja spełnia zapisane kryteria kodowe i przechodzi niezależnie powtórzone kontrole. Gestu nie potwierdziłem na żywym ekranie, więc akceptacja widoczności podglądu i ergonomii pozostaje poza zakresem tego werdyktu.

## Stan i pochodzenie

- Ponowny odczyt zdalnych refów: `main` = `9c67e2e7037861cf6b953dc3c83bf0a2bb45b9bc`, intake `codex/auto-infra-roads-frontier-intake` = `c371a48cb2de4a5b29a4a8747b682bb57f8c5024`, kandydat `R-WEB-MANUAL-ROAD-CITY-DRAG-Q1` = `57cf297b05bc579c790c4d76a5e31ddf12b9082c`.
- Kandydat ma rodzica implementacyjnego `0e286793087a71ee16b789049b6611d1637a372a`, zgodnego z checkpointem w raporcie Evaluatora. W odczytanych zdalnych refach nie ma nowszego raportu Final Control dla tego tematu.
- Raport Evaluatora `11-evaluator.md` ma werdykt PASS-WITH-NOTES i zgłasza znane ograniczenie braku testu live. Nie wykonywałem integracji ani publikacji.
- Rola i effort zadeklarowane w dispatchu: Codex `gpt-6-luna/high`.

## Niezależne kontrole

- `TMPDIR=/dev/shm node gra/tools/manual-road-city-drag-test.cjs` — PASS. Potwierdziłem ciągłą trasę w kolejności od miasta do miasta, przyległość odcinków, trasę do miasta sąsiedniego, odmowę przy wodzie/luki terytorium oraz guardy źródła dla podglądu, zwolnienia i zwykłej ścieżki budowy.
- `node --check gra/tools/manual-road-city-drag-test.cjs` — PASS.
- `./node_modules/.bin/tsc --noEmit` — PASS, bez komunikatów błędu.
- `git diff --check 9c67e2e7037861cf6b953dc3c83bf0a2bb45b9bc..0e286793087a71ee16b789049b6611d1637a372a` — PASS.
- Przegląd kodu kandydata: start uzbraja trasę wyłącznie dla LPM na własnym mieście i przy aktywnej Drodze. Hover nad innym własnym miastem wylicza trasę do podglądu. Zwolnienie przesyła pośrednie heksy przez `createBuildRequest('droga', ...)` i `applyBuildRequest`. Jeden klik pozostaje w `handleHexClick`, a przeciągnięcia niezwiązane z uzbrojoną drogą zachowują zwykły guard drag.
- Planer blokuje brak ciągłej legalnej trasy, heksy spoza mapy, wodę i heksy innych miast pośrednich. Każdy odcinek przechodzi potem zwykłą walidację budowy i kosztu.

## Uwagi i granice dowodu

- Próba otwarcia interaktywnego pulpitu przez CUA zakończyła się błędem środowiska `gaas-browser node_repl sandbox cannot be disabled`. Nie uzyskałem więc ekranu gry do wykonania gestu LPM ani zrzutu potwierdzającego render podglądu.
- Test planera używa syntetycznej mapy i asercji źródłowych. Nie jest testem zdarzeń myszy w Chromium ani pełnej zmiany stanu przez UI.
- Przy braku Pracy budowa trasy może zakończyć się po prefiksie: wcześniejsze odcinki pozostają postawione, a kolejne odpadają na normalnej bramce kosztu. Obecne kryteria nie wymagają transakcyjności ani podsumowania częściowego wyniku.

## Decyzja

Werdykt nie blokuje integracji kodu według bieżących kryteriów dispatchu. Po integracji, przed uznaniem zachowania interfejsu za sprawdzone operacyjnie, warto wykonać jeden drag między dwoma własnymi miastami i zweryfikować podgląd oraz rzeczywiste pobranie Pracy. Do czasu takiego sprawdzenia wynik UI ma ograniczenie zakresu opisane powyżej.
