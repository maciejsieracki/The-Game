# R-WEB-GENERAL-RECRUITS-MARCH-AFTER-EOT-DIAG-Q1 — Operator, obrona (runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza; werdykt bez zmian: ARTEFAKT TESTU; zero zmian w `gra/src`)
TEMAT: R-WEB-GENERAL-RECRUITS-MARCH-AFTER-EOT-DIAG-Q1
GOAL: rozstrzygnąć, czy rekruci kupieni z panelu w paczce (3 jednostki) po końcu tury dostają marsz do wodza; odpowiedzieć na zarzuty Evaluatora 1–5.
BAZA: kandydat 5b597a581 (detached), baza origin/main dc4149b70.

## Odpowiedzi na zarzuty

1. Allowlista (`gra/tools/generals-purchase-runtime.vite.config.ts`): PRZYJMUJĘ. Plik jest konfiguracją tego samego harnessu; w nim siedzi probe (`__generalRuntime`), a test nie może przekazać `origin: 'army'` ani ustawień maksimum bez zmiany probe. Nie ma wariantu bez tego pliku. ORKIESTRATOR: albo rozszerza allowlistę o ten plik, albo odrzuca. Zero zmian w `gra/src`.
2. Poziom maksymalny: PRZYJMUJĘ i NAPRAWIONE w tej rundzie. Probe `start(seed, maxLevel)` ustawia: `difficulty: 'Trudny'`, `kosztJednostekPace` i `buildingCostPace` = `'wysoki'` (×4), `worldDensity.rivers` = `'high'` / etykieta `'Dużo'`, `civTypesCount: 14`, `barbariansLevel`, `diplomacyWarLevel`, `kulturaReligiaLevel`, `kulturaReligiaLevelAI` = trudne. Test woła `start(981041, true)`. Dowód odczytu z silnika (`EFFECTIVE-SETTINGS` w logu): `{"difficulty":"hard","kosztJednostekPace":"wysoki"}`. Rzeki (`Dużo`), `civTypesCount` i poziomy barbarzyńców/dyplomacji/kultury są ustawione w parametrach startu, ale NIE odczytane zwrotnie z silnika (NIE_ZMIERZONO w tym sensie). Rozmiar mapy zostawiony `Malenki` (nie jest na liście maksimów dispatchu; to jest niejednoznaczne, zapisane tu). Maksimum uznane: powyższa lista; koszty ×4 są najwyższym dopuszczalnym poziomem z dispatchu.
3. Krok 2 (ręczne odtworzenie w panelu miasta w Chromium): PRZYJMUJĘ jako NIE_ZMIERZONO. Nie wykonano kliku w panelu miasta; pomiar idzie przez probe realnych funkcji gry. Ścieżka panelu miasta (`origin: 'city'`, `followGeneral: false` wg `gra/src/game/production.ts:162`) NIE jest pokryta testem. To jest decyzja gameplay (R-WEB-RECRUIT-FOLLOW-GENERAL-BY-ORIGIN-Q1), nie inżynierska: do pytania ABC, nie do poprawki w tej rundzie.
4. Bramki: ODRZUCAM z dowodem. Kod gry się nie zmienił: `git diff --stat dc4149b70 HEAD -- gra/src` zwraca pusty wynik. Dispatch wymaga bramek „po zmianie kodu gry”; ta warunkowa nie została wyzwolona. Dodatkowo tu uruchomiono `tsc --noEmit` w `gra/`: exit 0. Pozostałych bramek (logic 213, tech-tree, research, unit-replace, combat, unit-power, iron-commander-stack-wait, generals-limit-invariant) NIE uruchamiałem w tej rundzie; Evaluator podał ich wyniki z własnej reprodukcji, nie weryfikuję ich tutaj.
5. Pierwotny FAIL na bazie dc4149b70: PRZYJMUJĘ i ZMIERZONO. Testy i config z dc4149b70 (przywrócone tymczasowo, potem przywrócone moje wersje z tej rundy): `node tools/generals-purchase-runtime-test.cjs` → exit 1, `page.waitForFunction: Timeout 30000ms exceeded`, `TimeoutError` na czekaniu na `window.__generalRuntime.ready`. To jest błąd harnessu (serwer 404 przez zły katalog outDir), zanim cokolwiek zostanie zmierzone. Asercja „deferred flush assigned every march” z dispatchu NIE została osiągnięta na bazie, więc jej surowy FAIL nie jest odtworzony na dc4149b70 (NIE_ZMIERZONO dla tej konkretnej asercji na bazie).

## Testy (surowe wyniki, ta runda)

- Kandydat 5b597a581 + moje poprawki, poziom MAKSYMALNY (`start(981041, true)`), log `run-max-r3.log`:
  - `EFFECTIVE-SETTINGS: {"difficulty":"hard","kosztJednostekPace":"wysoki"}`
  - 14 × PASS (wszystkie asercje jak w dispatchu, w tym: 3/3 rekrutów ma marsz do wodza po EOT, wstrzymane w miastach do kolejnego końca tury, potem ruch bez teleportu)
  - `generals-purchase-runtime-test: 14 pass, 0 fail`, exit 0
- Baza dc4149b70 (stare testy/config), log `run-base-dc4149b70.log`: exit 1, TimeoutError (opis w pkt 5).
- `tsc --noEmit` w `gra/`: exit 0.
- Pliki logów: `/tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad/run-max-r3.log`, `.../run-base-dc4149b70.log`, `.../tsc.log`.

## Zmiany w tej rundzie (commit)

- `gra/tools/generals-purchase-runtime-test.cjs`: `start(981041, true)`, wypisanie `MAX-LEVEL` i `EFFECTIVE-SETTINGS`.
- `gra/tools/generals-purchase-runtime.vite.config.ts`: `start(seed, maxLevel)` z ustawieniami maksimum; `effectiveSettings()` (odczyt poziomu trudności i kosztu jednostek). Plik poza literalną allowlistą (pkt 1).
- Ten raport.
- Nie zmieniano: `gra/src/**`, `gra/data`, `WERSJE.md`, `gra-robocza/`, `rust-port/`.

## Ograniczenia (NIE_ZMIERZONO tam, gdzie nie zmierzono)

- Panel miasta (origin `'city'`) — brak pomiaru (pkt 3). Pytanie ABC do właściciela: czy rekruci z panelu miasta mają iść do wodza.
- Rzeki, `civTypesCount` i poziomy barbarzyńców/dyplomacji/kultury — ustawione, nie odczytane zwrotnie.
- Bramki kodu gry poza tsc — nieuruchomione w tej rundzie (pkt 4).

## UWAGI-DLA-ORKIESTRATORA

- Decyzja do ABC (gameplay, nie rozstrzygam): czy rekruci z panelu miasta idą do wodza.
- Harness ma już `effectiveSettings()` i `start(seed, maxLevel)`; helper `generals-max-level.cjs` z dispatchu NIE istnieje i nie był potrzebny.
- Pliki tymczasowe: `gra/node_modules` (npm ci --ignore-scripts) w worktree — do usunięcia po FC; katalog DIST testu w `os.tmpdir()` z tym samym runem.

STATUS: PASS-WITH-NOTES
NASTĘPNY KROK: Evaluator weryfikuje odpowiedzi 1–5 i poziom maksimum (log `EFFECTIVE-SETTINGS`); orkiestrator decyduje o allowlistcie pliku `.vite.config.ts`.
RUNDY: 2/5
DEPLOY/PUSH: NIE WYKONANO
