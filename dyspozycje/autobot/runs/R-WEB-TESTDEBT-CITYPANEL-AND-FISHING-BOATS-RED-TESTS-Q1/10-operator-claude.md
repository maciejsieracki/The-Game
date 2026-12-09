STATUS: PASS-WITH-NOTES
DOMAIN: TESTY
TEMAT: R-WEB-TESTDEBT-CITYPANEL-AND-FISHING-BOATS-RED-TESTS-Q1
GOAL: trzy czerwone testy zielone i nadal czułe (mutacja kodu czerwieni test); gra/src i gra/data bez zmian.
BAZA: 19084dc2bd27850eaa9ff0e5312c98910f141292 (origin/main), checkout --detach.

ZMIANY/COMMIT: 3 pliki testowe w allowliście (gra/tools):
- city-panel-growth-pace-reason-test.cjs: esbuild dostaje loader '.webp': 'dataurl' (cityPanel.ts ciągnie grafiki .webp z src/assets/events przez sailingTechEvent/techDiscoveryNotice/woodTechCardRoute).
- city-panel-growth-percent-separator-test.cjs: sekcja [5] miała nieaktualne oczekiwania sprzed R-ZUZYCIE-SUROWCOW-OBYWATELE (zaopatrzenie obywateli jako 8. składnik). Okno regexu 1200 -> 1600 znaków (blok ma 1299 znaków przez komentarze); liczba wierszy signed() 8 -> 9 (8 składników + Łącznie). Źródło bez zmian; bundle v1 sumuje to samo (population-growth-v85.ts:363).
- oboz-lowiecki-las-znika-render-test.cjs: sekcja (G) sprawdzała token „Wybrzeze” w TERRAIN_ALLOW.lodzie_rybackie. Wpis ten jest MARTWY: w improvement-build.ts case 'lodzie_rybackie' (l. 1277) wyprzedza default, a reguła żywa to terrainOk = inPlayerTerritory && isWaterTerrain(teren) (l. 1278). Asercja przepisana na żywą regułę: case lodzie_rybackie -> isWaterTerrain oraz isWaterTerrain (units/setup.ts:681) = {PlytkieMorze, Morze} bez Wzgorza/Gory. Komentarz w teście poprawiony. Dyspozycja „zamienić token na /PlytkieMorze/ + /TerenBazowy\.Morze\b/” zrealizowana na funkcji isWaterTerrain; wpis TERRAIN_ALLOW w src NIE został usunięty (gra/src poza zakresem), patrz UWAGI.
Node_modules: npm ci --ignore-scripts w worktree (nie commitowane).

TESTY (przed = baza 19084dc, po = ten commit; wszystko z surowego wyjścia):
| test | przed | po |
| city-panel-growth-pace-reason-test | BUILD FAIL (6 błędów esbuild: brak loadera .webp) | 16 PASS / 0 FAIL |
| city-panel-growth-percent-separator-test | 25 passed / 1 failed (sekcja [5]: blok nie znaleziony; oczekiwane 8 zamiast 9) | 29 passed / 0 failed |
| oboz-lowiecki-las-znika-render-test | 26 PASS / 1 FAIL (TERRAIN_ALLOW.lodzie_rybackie: „TerenBazowy.PlytkieMorze, TerenBazowy.Morze”) | 28 PASS / 0 FAIL |

MUTACJE (czerwień po przywróceniu błędu; src przywrócony git checkout, git status czysty poza 3 testami):
- M1 pace-reason: usunięte „dotyczy wszystkich cywilizacji” z cityPanel.ts -> 3 FAIL (wszystkie trzy przypadki Wolny/Normalny/Wysoki) — 13 PASS / 3 FAIL.
- M2 separator: Łącznie wraca do ${view.wzrostProcent}% (cityPanel.ts:5857) -> 3 FAIL (wiersz Łącznie, brak surowego wzorca, liczba 8≠9) — 26 passed / 3 failed.
- M3 oboz: isWaterTerrain bez PlytkieMorze (units/setup.ts) -> 1 FAIL (asercja isWaterTerrain) — 27 PASS / 1 FAIL.

POZOSTAŁE TESTY city-panel*/oboz* (src identyczny z bazą, więc baza = kandydat; uruchomione statyczne):
- city-panel-growth-civ-neutral-test: 20 passed, 0 failed
- oboz-lowiecki-any-forest-test: 32 passed, 0 failed
- oboz-lowiecki-wymaga-tartaku-test: 33 passed, 0 failed
- oboz-lowiecki-las-test: 89 passed, 1 failed — „[FAIL] mapa 42: istnieje heks „las na rowninie” (warunek istotnosci)”; test nietknięty, przedistniejące na bazie (dane mapy), poza allowlistą — NIE NAPRAWIANE.
- Pominięte jako pomiary/harnessy (nie testy regresyjne): oboz-lowiecki-ai-40tur-measure, oboz-lowiecki-ev-r2-*, oboz-lowiecki-evaluator-probe, oboz-lowiecki-fc-*, city-panel-refresh-at-turn-start-live-test (live, długie).
tsc --noEmit: jedyny błąd src/ui/eventViewport.ts(38,24) TS2488 (znany, przedistniejący).
5 bramek: nie uruchamiano pełnego zestawu bramek poza wymienionymi testami (zakres tematu = trzy testy).

BLOKADY: brak.
RUNDY: 1/5.
NASTĘPNY KROK: Evaluator — weryfikacja, że asercje po zmianie są nie-autologiczne (mutacje M1–M3 powyżej) i że osłabienie nie wynika z błędu gry.
ZASADA DOWODU (błąd gry czy wada testu): (1) .webp — wada harnessu, nie gry; (2) WZROST% — wada testu (stara liczba składników i zbyt krótkie okno regexu); źródło zgodne z silnikiem; (3) lodzie — wada testu: asercja na martwym wpisie, żywa reguła poprawna; gra niezmieniona.

UWAGI-DLA-ORKIESTRATORA:
- gra/src/map/improvement-build.ts:698 — wpis TERRAIN_ALLOW.lodzie_rybackie jest martwym kodem (case 'lodzie_rybackie' go wyprzedza). Kandydat na osobny drobny temat higieny gry (usunięcie wpisu w src), poza tym tematem (gra/src zakazane).
- oboz-lowiecki-las-test: 1 przedistniejący FAIL „mapa 42: las na rowninie” — kandydat na osobny temat diagnostyczny (dane mapy vs warunek istotności).
- Nie zgłaszam błędu gry w tym temacie.
DEPLOY/PUSH: NIE WYKONANO
