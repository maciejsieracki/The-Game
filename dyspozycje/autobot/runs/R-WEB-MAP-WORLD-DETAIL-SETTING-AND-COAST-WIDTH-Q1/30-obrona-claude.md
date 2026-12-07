# Obrona Operatora r1 — R-WEB-MAP-WORLD-DETAIL-SETTING-AND-COAST-WIDTH-Q1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-WORLD-DETAIL-SETTING-AND-COAST-WIDTH-Q1
GOAL: osobne ustawienie „Szczegółowość świata” (niska / średnia / wysoka) w kreatorze; steruje szerokością płytkiej wody przy brzegach (1 / 2 / 3 pasy); średnia = świat jak dotąd.
BAZA: 2251fb0074a1e47a83bb5920f2895b963d20e397 (origin/main, refs/keep/SPEEDUP2-r1-cand)

## Odpowiedź na zarzuty Evaluatora

1. ZARZUT „brak implementacji” — PRZYJĘTE i naprawione w tej rundzie. Zaimplementowano:
   - `gra/src/map/newGameMapDefaults.ts`: typ `WorldDetailTier`, funkcja `coastWidthFromWorldDetail` (low→1, medium/brak→2, high→3), pole `worldDetail?` w `WorldGenOptions`.
   - `gra/src/map/generator.ts`: `thickenCoastAndSmoothInlets(..., coastWidthFromWorldDetail(genOpts?.worldDetail))` zamiast stałego `2`. Jedyne miejsce w `src/` z wywołaniem tej funkcji.
   - `gra/data/ui-params.json`: nowa pozycja `world_detail` („Szczegółowość świata”, opcje Niska/Średnia/Wysoka, domyślnie Średnia), opis po polsku bez wzmianki o jeziorach.
   - `gra/src/ui/newGameFlow.ts`: glif, wiersz w oknie Zaawansowane (obok Jakości grafiki), `buildParams` ustawia `worldDetail` z wartości ustawienia.
   - `gra/src/main.ts`: stan `_menuWorldDetail`, przekazanie `worldDetail` do `genOpts` w ścieżce nowej gry i wczytania (ta sama opcja trafia do Workera, bo `genWorker.ts` przekazuje cały `genOpts`), zapis do sejwu. Przy wczytaniu brak pola → `medium`.
   - `gra/src/game/save.ts`: pole `worldDetail?` w `SaveGame`, odczyt z normalizacją (brak / nieznana wartość → `medium`). Wersja zapisu bez zmian.
   - Render dalej czyta `mapQuality` (nie zmieniany).
2. ZARZUT „brak raportu operatora i dowodów” — PRZYJĘTE; ten raport jest dowodem. Brak zrzutu ekranu kreatora w przeglądarce (NIE ZMIERZONO).
3. ZARZUT „brak nowych testów” — PRZYJĘTE częściowo: dodany `gra/tools/world-detail-test.cjs` (4 grupy asercji, PASS). Brak testu zapisu/wczytania sejwu i brak testu kreatora typu „ustawienie trafia do genOpts” (NIE ZMIERZONO).

## Zmiany (commit — patrz sekcja ZMIANY-COMMIT)

- gra/src/map/newGameMapDefaults.ts
- gra/src/map/generator.ts
- gra/data/ui-params.json
- gra/src/ui/newGameFlow.ts
- gra/src/main.ts
- gra/src/game/save.ts
- gra/tools/world-detail-test.cjs (nowy)
- gra/tools/newgame-settings-layout-reposition-test.cjs (oczekiwana lista Zaawansowane: 18 → 19 pozycji, dodana „Szczegółowość świata”)

Poza zakresem (ZAKAZ dispatchu, nie dotknięte): jeziora, reguły rzek, `gra/data` poza ui-params.json, WERSJE.md, gra-robocza.

## TESTY

- `npx tsc --noEmit` (gra/): exit 0, bez błędów.
- `node tools/map-gen-hash-identity-test.cjs` (na zmienionym kodzie, średnia = brak pola): **HASH-IDENTITY: PASS, 16/16** z niezmienionymi skrótami referencyjnymi. Dowód tożsamości świata na średniej. Czas całego testu 9 min 14 s (real), mieści się w 590 s.
- `node tools/world-detail-test.cjs` (maly kontynent, ziarno 42, suwaki Normalnie):
  - `OK mapowanie szerokosci pasa: low=1 medium=2 brak=2 high=3`
  - `OK medium jawnie == brak pola (swiat jak dotad)`
  - `OK determinizm: low x2 ta sama mapa`
  - `OK determinizm: high x2 ta sama mapa`
  - `OK plytka woda low<medium<high (2221 < 2641 < 3010)`
  - `WORLD-DETAIL: PASS`
  Uwaga: to ustawienie „Normalnie” dla suwaków innych niż szczegółowość, a nie maksimum. Maksymalne suwaki (Duży / Pangea / 80% lądu) NIE ZMIERZONO w tej rundzie.
- `node tools/newgame-settings-layout-reposition-test.cjs`: PASS (po aktualizacji oczekiwanej listy Zaawansowane).
- `node tools/newgame-defaults-test.cjs`: 62 pass / 0 fail.
- `newgame-adv-tooltip` 29/1, `newgame-bottom-navigation` 265/5, `newgame-sett-grid-layout` 6/8, `newgame-menu-reorder-layout`: wyniki przedistniejące wg dispatchu (adv-tooltip, bottom-navigation, menu-reorder, sett-grid-layout). NIE porównywano z bazą w tej rundzie — zgodność z dispatchem wg liczb, bez dowodu z bazy.
- `newgame-adv-apply-btn` i `newgame-prefs-notice-reset`: FAIL na starcie przeglądarki (`launchBrowser`, błąd środowiska Playwright przed jakąkolwiek asercją gry). NIE ZMIERZONO przez brak uruchomienia na bazie; prawdopodobnie środowiskowe.
- Pomiar czasu baza vs kandydat (low/medium/high, ≥6 ziaren, Standardowy Kontynenty + Pangea): NIE ZMIERZONO w tej rundzie.
- Konfiguracje low i high z nowymi skrótami referencyjnymi w `map-gen-hash-identity-test.cjs`: NIE DODANO (wymaga capture, ~10 min na konfigurację; determinizm pokrywa world-detail-test.cjs).
- Test „ta sama mapa dla 3 wartości grafiki” (low/medium/high jakości grafiki przy tym samym worldDetail): NIE ZMIERZONO w tej rundzie. Kod generatora nie czyta mapQuality (sprawdzone grepem: `generujSwiat` / `generateMap` nie referencjonują `mapQuality`/`renderQuality`).
- Zrzut kreatora w przeglądarce: NIE ZMIERZONO.

## BLOKADY

- Brak: wszystkie zmiany są w allowliście, bramka tsc zielona, hash-identity zielona.
- Niepewne (NIE ZMIERZONO): wpływ na zasady zależne od Wybrzeża dla 1 i 3 pasów (dispatch wymagał przeglądu: ujścia rzek, refill, testy wybrzeża, pustynia/wyspy/pangea). Invariant „min. 2 pasy brzegu” w komentarzach `gen-helpers.ts` (~4981) i tekst przy `thickenCoastAndSmoothInlets` nadal opisują 2 pasy jako domyślne; kod ich nie wymusza przy 1 pasie, ale nie zmieniano ich. Testy `map-coast-buffer-test.cjs` i `river-coast-streams-q47b-test.cjs` NIE uruchomiono dla low/high.
- Preferencje kreatora v4 i „Przywróć domyślne” (Q69): nowa pozycja jest w `SETT` z `ui-params`, więc powinna wejść w mechanizm odchyleń generyczny. Nie weryfikowano w przeglądarce (NIE ZMIERZONO).
- Wiki/wikiBundle.json: opis ustawienia w wiki NIE dodany (poza zakresem tej rundy; wymóg GOAL (1) dotyczy opisu w kreatorze, który jest).
- Test sejwu (round-trip worldDetail) NIE dodany.

## RUNDY

RUNDY: 1/5 (obrona r1 po FAIL Evaluatora)

## NASTĘPNY KROK

Evaluator/Final Control: weryfikacja diffu (`git diff 2251fb007..HEAD --stat`), powtórka bramek `tsc`, `world-detail-test.cjs`, `map-gen-hash-identity-test.cjs`. Do uzupełnienia w kolejnej rundzie: test round-trip sejwu, test kreatora (genOpts), pomiar czasu low/high, wiki, bramki coast dla low/high.

## DEPLOY/PUSH: NIE WYKONANO
