# 10-operator-claude — R-WEB-CITYSTATE-NEUTRAL-GROWTH-IMPL-Q1 (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (zmiana wzrostu i limitu ludności miast-państw tego samego typu co gracz)
TEMAT: R-WEB-CITYSTATE-NEUTRAL-GROWTH-IMPL-Q1 (decyzja Q52=A, ECHO właściciela 2026-12-03)
GOAL: miasta-państwa tego samego typu co cywilizacja gracza zachowują nazwy i wygląd, ale rosną i mają limit populacji liczone jak dla cywilizacji bez premii; własne miasta gracza i inne cywilizacje AI bez zmian.

## UWAGA: rozjazd zlecenia (dla orkiestratora)
Zlecenie obliczeniowe (computed task) wskazywało temat R-WEB-IRON-COMMANDER-FULL-STACK-FEEDBACK-IMPL-Q1 (Q48=A), a relayowane żądanie użytkownika brzmiało „Q52: R-WEB-CITYSTATE-INHERIT-PLAYER-CIV-DECISION-Q52 a”. Zgodnie z regułą harnessu (żądanie użytkownika ma pierwszeństwo) wykonałem temat wdrożeniowy przypisany do Q52 w rejestrze: R-WEB-CITYSTATE-NEUTRAL-GROWTH-IMPL-Q1 (dispatch na gałęzi dispatchów: runs/R-WEB-CITYSTATE-NEUTRAL-GROWTH-IMPL-Q1/00-dispatch.md + 00-dispatch-DODATEK-claude.md). Temat IRON-COMMANDER-FULL-STACK-FEEDBACK-IMPL-Q1 NIE został wykonany w tej rundzie. Raport zapisano pod ścieżką tematu CSNEUTRAL, nie pod ścieżką IRON wskazaną w zleceniu. Orkiestrator musi potwierdzić, który temat ma iść jako następny.

## Baza i kandydat
- Baza: origin/main = 269a985da (ROBOCZA 67c9d856, FALA 954). Worktree wyprowadzony z tego SHA.
- Kandydat (SHA czubka tej pracy): patrz pole sha w odpowiedzi strukturalnej (commit tego raportu i zmian kodu).

## Diagnoza i wybór neutralnego klucza
- Mechanizm (potwierdzony w kodzie, bez zmian): `aiOwnerCivMap` przypisuje rywalom tego samego typu civ gracza (`rivalCivId = _menuCivId`, main.ts ~12020/~12090). `ownerCivMap` (main.ts ~44217) przenosi tę cywilizację do wzrostu (`ownerCivByOwnerId`), macierzy populacji (`populationMatrixByOwnerId`) i limitu (`popCapByCityId`).
- Neutralna cywilizacja = brak wpisu w mapie (klucz `null`). Źródło w danych: `gra/data/population-growth-civ-bonuses.json` → `"unlistedOwners": "no civilization-era bonus"`; `resolvePopulationMatrixForCiv(null)` i `resolvePopulationCapMatrixDelta(null)` dają wartości domyślne (zerowe premie). Nie wymyślono żadnych nowych liczb balansu; wartości premii w `gra/data` NIE zostały zmienione.
- Kryterium „tego samego typu”: właściciel nie-ludzki, którego cywilizacja jest równa cywilizacji któregoś fotela człowieka. Nie wprowadzono nowego pola zapisu. Zapis i wczytanie pozostają kompatybilne (kryterium wynika z istniejącego `aiOwnerCivMap`). Uwaga: obcy AI o tej samej cywilizacji co gracz (jeśli taki się zdarzy w roster) również dostanie wartości neutralne. NIE_ZMIERZONO, czy w grze zdarza się taki przypadek.

## ZMIANY/COMMIT
- gra/src/game/population-growth-v85.ts: nowa czysta funkcja `growthCivMapForSameTypeRivals(ownerCivByOwnerId, humanOwnerIds)`.
- gra/src/main.ts (tylko punkt wzrostu/limitu): import funkcji; `growthCivMap` obok `ownerCivMap`; osobna `growthPopulationMatrixByOwnerId` przekazywana do `applyPostCentralPopulationGrowth` jako `populationMatrixByOwnerId`; `ownerCivByOwnerId: growthCivMap`; limit populacji w auto-korekcie Racji (`popCapByCityId`) liczony z `growthCivMap`. Mapa `populationMatrixByOwnerId` (szczęście, ~45402) bez zmian.
- gra/tools/population-growth-citystate-neutral-test.cjs (nowy test jednostkowy, 12 asercji).
- gra/tools/egypt-growth-audit-{run,patch,compare}.cjs (skopiowane z gałęzi dispatchów, bez zmian; narzędzie pomiarowe).
- runs/R-WEB-CITYSTATE-NEUTRAL-GROWTH-IMPL-Q1/** (ten raport, evidence/ z surowymi JSON i logami).
- Nie zmieniono: gra/data, format zapisu, nazwy/wygląd miast-państw, premie gracza, WERSJE.md, gra-robocza/, rust-port/.
- NIE_ZMIERZONO w tym etapie: wpływ na preview w turn-economy.ts (previewCityEconomy, linie ~2489/~3218) i HUD (main.ts ~23519, ~24043) — nadal czytają cywilizację właściciela. Są to podglądy, nie samo naliczenie tury. Zostawione celowo (zakres: wzrost/limit tury). Wymaga decyzji orkiestratora, czy rozciągnąć na podglądy.

## TESTY
Wszystkie wyniki z surowego wyjścia (EXIT=0 chyba że zaznaczono):
- `npx tsc --noEmit` (gra/): EXIT 0, bez błędów.
- Nowy test `tools/population-growth-citystate-neutral-test.cjs`: 12 pass / 0 fail (po zmianie).
- Mutacja (filtr rywali wyłączony: `if (sameTypeRival && false)`): 7 pass / 5 fail, EXIT 1 — test czerwony; po przywróceniu kodu zielony (12/0).
- Czerwień na bazie: na 269a985 funkcja nie istnieje, więc test nie ładuje się (czerwony przez konstrukcję). Miarodajna czerwień bazy jest w pomiarze żywym poniżej.
- `logic-test`: LOGIC OK (213/213).
- `tech-tree-test`: 20 pass / 0 fail.
- `research-test`: PASSED 33 / FAILED 0 / TOTAL 33.
- `unit-replace-test`: EXIT 0 (wszystkie asercje OK, brak FAIL).
- `combat-test`: All sanity checks passed, EXIT 0.
- `unit-power-test`: 6 pass / 0 fail.
- `population-growth-v85-test`: 86 passed / 0 failed.
- `population-growth-v85-bonus-test`: 71 pass / 0 fail.
- `population-growth-tempo-test`: EXIT 0 (bez liczby w wyjściu).
- `population-growth-pace-save-migration-test`: 10 passed / 0 failed.
- `civ-bonusy-test`: 56 passed / 0 failed.
- `budynek-civ-bonus-u17-test`: 7 passed / 0 failed.
- Build do Chromium: `node ./node_modules/vite/bin/vite.js build --outDir /tmp/wfcs/dist-{base,after}` (EXIT 0 obie wersje). Nie uruchomiono `npm run build` ani `npm run dev`.

### Pomiar żywy (Chromium headless, harness egypt-growth-audit-run.cjs)
Ustawienia (z JSON runów; „maksimum” wg harnessu): gameDifficulty hard, csDifficulty hard, ration 6, pracaPercent 100, wzrostLudnosciPace wysoki, kosztJednostekPace wysoki, barbarzyńcy trudny, kultura i religia trudny, civTypesCount 14, era startowa wg harnessu. Przyjąłem za maksimum wartości ustawione przez harness (zgodnie z dispatchem EGYPTSYM); NIE sprawdzałem innych kombinacji.
Gracz: Egipcjanin (egipt) vs Grek (grecy). Ziarna 4242 i 1337. Rywale tego samego typu: owner 53, 54, 55 (Egipt: Teby/Heliopolis/Abydos; Grecy: Sparta/Korynt/Teby).

Suma ludności trzech miast-państw tego samego typu (cs) i własnego miasta gracza (me), po turze (pełne dane: evidence/cs-sumy-po-turze.txt):

| ziarno | tura | BAZA: gracz Egipt | BAZA: gracz Grecy | PO: gracz Egipt | PO: gracz Grecy |
|---|---|---|---|---|---|
| 4242 | T11 | cs 8 (me 3) | cs 7 (me 2) | cs 6 (me 3) | cs 6 (me 2) |
| 4242 | T16 | cs 15 (me 3) | cs 12 (me 3) | cs 9 (me 3) | cs 9 (me 3) |
| 4242 | ostatnia tura | cs 18 (T20) | cs 17 (T21) | cs 11 (T20) | cs 12 (T21) |
| 1337 | T11 | cs 9 (me 3) | cs 8 (me 2) | cs 6 (me 3) | cs 3 (me 2) |
| 1337 | T16 | cs 16 (me 3) | cs 13 (me 3) | cs 10 (me 3) | (run urwany w T14: cs 6) |
| 1337 | ostatnia tura | cs 18 (T20) | cs 15 (T21) | cs 12 (T20) | (T14) |

Odczyt:
- Ziarno 4242, T16 (najczystsze porównanie w tej samej turze): różnica rywali między wariantem Egipt a Grecy była +3 (15 vs 12) w BAZIE; PO zmianie wynosi 0 (9 vs 9). Własne miasto gracza bez zmian (3 vs 2–3, zgodnie z oczekiwaniem).
- Ziarno 1337: w BAZIE różnica w T16 +3 (16 vs 13); PO zmianie wariant Grecy przerwał się w T14 (błąd harnessu), a w T11 wartość rywali Greków spadła do 3 (w tym samym przebiegu 1 miasto pozostało na pop 1 przez 5 tur przy wzroście ~12,75%) — wynik niestabilny, NIE_ZMIERZONO przyczyna (możliwy niedeterminizm znany z FC CSGROWTH: rozjazd t2–t3, oraz różnice racji). Nie traktuję tego jako dowodu odwrotnego kierunku.
- Wspólny wniosek: po zmianie rywale tego samego typu rosną wyraźnie wolniej w obu wariantach (Egipt 18 → 11 w ziarnie 4242), a rozjazd między wariantami zniknął w ziarnie 4242 (T16: 0). Ziarno 1337 dało tylko częściowy dowód (rozjazd w T11 i T16 został wyraźnie zmniejszony w wariancie Egipt, drugi wariant przerwany).
- Zasięg tur: harness zatrzymywał się wcześniej niż T30 w każdym przebiegu z błędem „tura nie przechodzi” (turn0 == turn1 po 2 s): Egipt 4242 w T20, Grecy 4242 w T21, Egipt 1337 w T20, Grecy 1337 w T21, Grecy 1337 po wariancie PO w T14. Tur 21–30 NIE_ZMIERZONO. Znany problem zapętlenia końca tury (FC CSGROWTH, uwaga 3) — nie naprawiano, bo jest poza zakresem.
- Uczciwie: wyniki nie są w pełni deterministyczne (dwa przebiegi z tym samym ziarnem różnią się turą końca, pętla tur); liczby to pomiary surowe z plików JSON.

## BLOKADY
- Brak blokad kodowych. Ograniczenia pomiaru: T30 nieosiągnięte (patrz wyżej); ziarno 1337 wariant PO-Grecy przerwany w T14.
- Zmiana NIE obejmuje podglądów UI (turn-economy preview, HUD popCap); patrz NIE_ZMIERZONO.
- Decyzja wymagana tylko w sensie zakresu: czy rozciągnąć neutralność na podglądy (nie blokuje tego tematu).

## RUNDY
1/5 (runda 1, Operator). Brak poprawek po Evaluatorze.

## NASTĘPNY KROK
Evaluator (SONNET): sprawdzić allowlistę i diff (git diff --stat vs 269a985), uruchomić test jednostkowy i mutację, zweryfikować dowód pomiarowy w evidence/ (pliki base-run-*.json, after-run-*.json), ocenić zasięg T20/21 vs wymagane T30, i wskazać, czy kryterium binarne („różnica zniknęła lub wyraźnie zmalała”) jest spełnione (ziarno 4242 T16: tak; ziarno 1337: częściowo).

## DEPLOY/PUSH
NIE WYKONANO (deploy i push wymagają osobnej autoryzacji po READY_FOR_DEPLOY).

## UWAGI-DLA-ORKIESTRATORA
1. Rozjazd zlecenia: computed task = IRON-COMMANDER-FULL-STACK-FEEDBACK-IMPL-Q1, żądanie użytkownika = Q52 (CSNEUTRAL). Wykonano CSNEUTRAL. Temat IRON wymaga osobnego dispatchu i uruchomienia.
2. Pętla końca tury (błąd „tura nie przechodzi”, T14–T21) jest nadal otwarta; blokuje pełne pomiary do T30. Kandydat osobnego tematu harnessu.
3. Podglądy (turn-economy previewCityEconomy, HUD) nadal czytają cywilizację właściciela dla miast-państw tego samego typu — wymaga decyzji zakresu (kandydat na follow-up).
4. Uwaga o wyborze klucza neutralnego: użyto brakującego wpisu (null), zgodnie z `unlistedOwners` w danych. Nie dodano nowych wartości balansu.
