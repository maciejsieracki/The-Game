# Final Control — `R-WEB-MANUAL-ROAD-CITY-DRAG-Q1`

**Werdykt: PASS-WITH-NOTES (etap 8/11).** Niezależny odczyt pakietu live na `996d1cfccfdb5e46ed70b28ca6164efe8295a093` potwierdza pełną trasę, trasę częściową, odrzucenie obcego celu oraz zwykłe kliknięcie. Poprzednia luka live jest zamknięta dla tych czterech scenariuszy dzięki nowemu pakietowi dowodów. Pozostają ograniczenia: nie odtwarzałem fizycznego wejścia myszy, a podczas obu poprawnych podglądów ekran pokazywał mylący komunikat „Niedozwolone”. Komunikat jest śledzony osobno w `R-WEB-MANUAL-ROAD-DRAG-TOOLTIP-Q1` i nie zmienia odczytanego stanu budowy dróg.

## Refy i pochodzenie

- Zdalny ref `R-WEB-MANUAL-ROAD-CITY-DRAG-Q1` wskazywał `996d1cfccfdb5e46ed70b28ca6164efe8295a093`; lokalny worktree miał ten sam HEAD. Zdalny `main` wskazywał `b6e86da1de42c81195bbaddede6d403653ea1f42`. Kandydat pozostaje WIP; nie jest zintegrowany z `main` ani wydany.
- Raport niezależnego Evaluatora jest trwały w `11-evaluator.md` i w historii brancha (`57cf297b05bc579c790c4d76a5e31ddf12b9082c`). Werdykt to `PASS-WITH-NOTES`; jego uwagi o wcześniejszym braku testu myszy/renderer/live i o prefiksowej budowie przy braku Pracy zostały zachowane. Pakiet live uzupełnia brak testu live, ale nie jest niezależnym odtworzeniem zdarzeń myszy.
- Dispatch deklaruje dla Operatora, Evaluatora i Final Control model Codex `gpt-6-luna/high`; to jest deklaracja planu, nie niezależny dowód runtime modelu.

## Niezależny odczyt czterech scenariuszy

- **Pełna trasa:** `03-pre-route-fixture.json` ma Pracę 1000 i cztery puste heksy pośrednie. `04-road-drag-built-state.json` pokazuje Drogę na `(24,13)`, `(24,12)`, `(24,11)`, `(24,10)` oraz Pracę 760, zgodnie z kosztem `4 × 60`. Zrzuty `03-road-drag-preview.png` i `04-road-drag-built.png` pokazują linię trasy i powstałe odcinki.
- **Koszt częściowy:** `06-partial-pre-state.json` i `06-partial-route-fixture.json` pokazują Pracę 120 i trzy puste heksy pośrednie. `07-partial-post-state.json` pokazuje Pracę 0, Drogi na `(23,9)` i `(22,9)`, a `(21,9)` bez Drogi. To odpowiada dwóm opłaconym odcinkom. Zrzuty preview/post są w `06-partial-preview.png` i `07-partial-post.png`.
- **Obcy cel:** `08-invalid-pre-state.json` pokazuje pusty korytarz do obcego miasta Kapua `(28,14)`. `09-invalid-post-state.json` zachowuje wszystkie heksy korytarza bez Drogi; zrzuty `08-invalid-preview.png` i `09-invalid-post.png` nie pokazują narysowanej legalnej trasy. Praca w tym przypadku wynosi 0 przed i po.
- **Zwykły klik:** `10-click-road-pre-state.json` pokazuje własny pusty heks `(21,9)` i Pracę 60; `11-click-road-post-state.json` pokazuje Drogę na tym heksie i Pracę 0. `11-click-road-post.png` jest zrzutem po operacji.
- Stany JSON przed/po są spójne z wynikami i wartościami kosztów. To potwierdza stan kandydata i treść dowodów Operatora. Nie ma surowego logu Playwright z sekwencją zdarzeń wskaźnika, więc nie przypisuję sobie niezależnego odtworzenia gestów.

## Oddzielny defekt komunikatu

Zrzuty legalnych podglądów `03-road-drag-preview.png` oraz `06-partial-preview.png` pokazują czerwony chip „Niedozwolone — Droga musi łączyć się z miastem lub już istniejącą drogą” mimo widocznej linii city-to-city. To potwierdzony defekt komunikatu walidacyjnego/UX. Jest oddzielony jako `R-WEB-MANUAL-ROAD-DRAG-TOOLTIP-Q1`; lokalnie dostępny commit `3b5573a1ce0820aee2f9eb9918b7dae6adb2eb20` ukrywa chip podczas przeciągania trasy. Nie weryfikowałem tego osobnego kandydata, jego pushu ani integracji i nie zaliczam poprawki jako wdrożonej.

## Zakres werdyktu i następne bramki

- PASS-WITH-NOTES dotyczy Final Control WIP oraz etapu 8/11. To nie jest akceptacja integracji ani wydania.
- Etapy 9–11 pozostają niezaliczone i wymagają osobnej integracji, deployu Roboczej oraz potwierdzonego zdalnego readbacku z cleanupem. Nie wykonano ich w tym raporcie.
- Ograniczenie Evaluatora dotyczące prefiksowej budowy przy braku Pracy pozostaje uwagą: wcześniejsze odcinki pozostają zbudowane, kolejne odpadają na standardowej bramce kosztu; bieżące kryteria nie wymagają transakcyjności.
