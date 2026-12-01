# Niezależny Evaluator — `R-WEB-MANUAL-ROAD-CITY-DRAG-Q1`

**Werdykt: PASS-WITH-NOTES — brak blokady kodowej w kryteriach dispatch; Final Control może kontynuować.** Helper, wyznaczanie dozwolonej trasy, podgląd i zwolnienie prowadzą do zwykłej walidacji budowy. Pozostają ograniczenia testów oraz zachowanie częściowej budowy przy braku Pracy.

## Refy i stan

- GitHub potwierdza istnienie gałęzi `R-WEB-MANUAL-ROAD-CITY-DRAG-Q1`. Dispatch/operator wskazują bazę `main` `9c67e2e7037861cf6b953dc3c83bf0a2bb45b9bc`; lokalny `origin/main` i baza kodowego commitu zgadzają się z tym SHA.
- Zadany checkpoint kandydata to `0e286793087a71ee16b789049b6611d1637a372a`. Zdalny odczyt REST/git przez HTTPS był chwilowo niedostępny (503); GitHub Contents API odczytał pliki gałęzi. SHA blobów `gra/src/main.ts` (`914338299c38536247b993d14ea1c51fde425659`), `gra/src/game/road-network-plan.ts` (`f4cad1c41219d3b2a39649411ae66f67894436cf`) i testu (`45ad40207f7a01b3da292e335ed8d5a0b3e4da01`) zgadzają się z odczytanym kandydatem w lokalnym repo.
- Nie wykonywałem merge ani publikacji.

## Niezależna weryfikacja

- `TMPDIR=/dev/shm node gra/tools/manual-road-city-drag-test.cjs` — PASS. Sprawdza uporządkowaną ciągłą trasę, miasta sąsiadujące, przerwę wodną, lukę terytorium, trasę do samego miasta oraz źródłowe guardy dla własnego miasta, podglądu, zwykłej ścieżki budowy i rozpoznania dragu.
- `node --check gra/tools/manual-road-city-drag-test.cjs` — PASS.
- Niezależny przegląd diffu: `mousedown` uzbraja trasę tylko dla LPM na własnym mieście, przy aktywnej Drodze. Hover nad innym własnym miastem aktualizuje podgląd. `mouseup` wyznacza trasę, a każdy pośredni heks przekazuje do `buildApi.createBuildRequest('droga', ...)` i `applyBuildRequest`. Jeden klik pozostaje na dotychczasowej ścieżce `handleHexClick`; specjalny wyjątek od ogólnej bramki drag dotyczy wyłącznie uzbrojonego dragu drogowego. Jednostka i pozostałe przeciągnięcia zachowują starą bramkę.
- Ograniczenia planera: woda, brak heksa i teren poza terytorium blokują trasę; heksy innych miast nie są tranzytem. Końce są miastami własnymi. Budowa odcinków ponownie przechodzi standardowe bramki kwalifikacji, terytorium, technologii, kosztu i mutacji stanu.
- Operator zgłosił `tsc --noEmit` oraz `git diff --check` PASS; nie powtarzałem pełnego typowania z powodu limitu miejsca/obciążenia współdzielonego. Nie wykonałem testu live w przeglądarce, bo okno Chromium jest zarezerwowane przez równoległy pomiar Q40.

## Uwaga: częściowa budowa przy braku zasobów

Odcinki są stosowane kolejno przez `applyBuildRequest`, które pobiera zwykły koszt i zwraca `void`. Gdy pula Pracy skończy się w połowie długiej trasy, wcześniejszy prefiks pozostanie zbudowany, a późniejsze odcinki zostaną odrzucone przez standardową bramkę kosztu z komunikatami. Pętla nie wykrywa odrzucenia ani nie podaje krótkiego podsumowania częściowego wyniku. To nie omija walidacji ani kosztów i dispatch nie wymaga transakcyjności; traktuję jako informację o zachowaniu, nie blokadę bieżących kryteriów.

## Granice dowodu

Test używa syntetycznej mapy i asercji źródłowych; nie symuluje prawdziwego zdarzenia wskaźnika, widoczności trasy w rendererze ani faktycznego odjęcia Pracy przez pełny interfejs. Potwierdza kontrakt helpera i wiring, nie akceptację UX live. Zanim uznać UI za sprawdzone operacyjnie, Final Control może wykonać drag w grze po zwolnieniu przeglądarki.

