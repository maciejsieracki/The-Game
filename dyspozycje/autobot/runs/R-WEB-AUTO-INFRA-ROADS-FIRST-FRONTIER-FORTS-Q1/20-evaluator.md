# R-WEB-AUTO-INFRA-ROADS-FIRST-FRONTIER-FORTS-Q1 — Evaluator

Candidate: `3a9d5de6db22d05a38bfff39a099383b1c1bc83a` (`codex/infra-roads-first`, parent `2f2b1a52bca38e976260a27bb4c1d537e4972097`)

## Werdykt

**FAIL — nie gotowe do integracji.** Zachowanie runtime objęte testami realizuje kolejność dróg → forty, blokuje fort, gdy legalny łącznik drogowy czeka na Pracę, a po zakończeniu planu wybiera pojedynczy fort o największym marginalnym przyroście spośród kandydatów miast Infrastruktury. Istnieje jednak błąd TypeScript w nowym kodzie, który blokuje typecheck.

## Niezależna weryfikacja

Testy źródłowe uruchomione w worktree kandydata, bez Chromium:

- `node tools/auto-fort-claim-test.cjs`: **71/71 PASS**. Nowa sekcja R potwierdza drogi przed fortami, oczekiwanie na Work przy braku puli i fort dopiero po usunięciu celów drogowych. Starsze sekcje nadal przechodzą: limit miast, cenny/frontierowy teren, własność i przyrost wolnych heksów, rozłączność okręgów również wobec cudzego fortu, bramki technologii/cywilizacji, budżet i dotychczasowe profile.
- `node tools/road-build-player-parity-test.cjs`: **17/17 PASS**.
- `node tools/roads-city-links-only-test.cjs`: **57/57 PASS**.
- `node tools/road-connectivity-test.cjs`: **99/99 PASS**.
- `node tools/roads-reach-city-hex-test.cjs`: **24/24 PASS**.

`npm run typecheck -- --pretty false`: **FAIL**, jedyny zgłoszony błąd:

```
src/game/auto-improvements.ts(953,26): error TS2345:
Argument of type 'number | undefined' is not assignable to parameter of type 'number'.
```

W `fortClaimNewHexes`, `const [q, r] = hk.split(',').map(Number)` daje `q`/`r` typ `number | undefined` w konfiguracji TypeScript projektu, a `q` jest przekazywane do `territoryOwnerAt`. Należy zawęzić/parsing zabezpieczyć przed ponownym typecheckiem.

## Ocena reguł

- **Drogi przed fortami:** nowa ścieżka wymusza pass istniejącego planu `ROAD_KEYS`; dowody z sekcji R potwierdzają, że nie zwraca picków fortów przed drogami.
- **Bez pośpiechu przy oczekującej Pracy:** przy pustym bieżącym wyniku probe z nieograniczonym budżetem wykrywa nadal legalny segment sieci i zwraca pusty wynik, blokując forty do kolejnej tury.
- **Pojedyncza ekspansja o maksymalnym przyroście:** po zakończeniu planu kandydaci są generowani osobno dla miast Infrastruktury, a nowa redukcja wybiera pick z największą liczbą wolnych, lądowych heksów. Zwracany jest jeden fort; stan terytorium jest przeliczany przy następnym wywołaniu.
- **Ochrona granicy i pokoju:** kod pozostawia kwalifikację budowy istniejącemu `buildImprovementQualifier` i wybór `pickFortClaims`, w tym limit wyczerpanych miast, własność terytorium, brak nakładania zasięgów z fortami/posterunkami dowolnego właściciela, tech/civ gates oraz budżet. Zmiana nie dodaje działań dyplomatycznych ani wypowiedzenia wojny. Nie znalazłem odrębnego warunku statusu pokoju w samym pickerze fortyfikacji; istniejące testy sprawdzają ochronę terytorium/obcych fortów.
- **Pozostałe profile:** `main.ts` ustawia nową flagę dla przepływu gracza, ale gałąź działa tylko gdy focus miasta jest `infrastruktura`. Pozostałe profile bez tego focusu pozostają na dotychczasowej ścieżce. Sekcja I starego testu potwierdza parytet bez nowej flagi.

Nie uruchamiałem gry w przeglądarce: nowe zachowanie jest sprawdzone testami pickerów, a blokujący błąd kompilacji wystarcza do werdyktu FAIL.
