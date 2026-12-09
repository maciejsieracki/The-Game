STATUS: PASS-WITH-NOTES
DOMAIN: TESTY
TEMAT: R-WEB-TESTDEBT-CITYPANEL-AND-FISHING-BOATS-RED-TESTS-Q1
GOAL: trzy czerwone testy zielone i nadal czułe; gra/src i gra/data bez zmian.
ZMIANY-COMMIT: kandydat ad1bdd19e (= kod 9e670d595 + raport obrony); baza 19084dc2bd27850eaa9ff0e5312c98910f141292 jest jego przodkiem (merge-base --is-ancestor: TAK). git diff --stat 19084dc2b..ad1bdd19e: 3 pliki gra/tools (city-panel-growth-pace-reason-test, city-panel-growth-percent-separator-test, oboz-lowiecki-las-znika-render-test) + 2 raporty runs/<ID>; brak gra/src i gra/data. Allowlista zachowana.
TESTY (własny przebieg FC na ad1bdd19e, npm ci --ignore-scripts):
- city-panel-growth-pace-reason: 16 PASS / 0 FAIL
- city-panel-growth-percent-separator: 29 passed, 0 failed
- oboz-lowiecki-las-znika-render: 28 PASS / 0 FAIL
- logic 213/213; tech-tree 20/20; research 33/33; unit-replace 21/21; combat 6/6
- tsc --noEmit: jedyny błąd src/ui/eventViewport.ts(38,24) TS2488 (znany, przedistniejący, plik poza zmianami)
- Mutacja FC: usunięcie PlytkieMorze z isWaterTerrain (src/units/setup.ts) -> oboz-test 27 PASS / 1 FAIL (asercja isWaterTerrain); src przywrócony, git status czysty. (Pierwsza próba, podmiana nazwy na PlytkieMorzeX, nie czerwieni, bo regex /PlytkieMorze/ dopasowuje podciąg — wada mojej mutacji, nie testu; usunięcie tokenu czerwieni.)
OCENA ZARZUTÓW:
1. 5 bramek nie uruchamiane przez Operatora — ODDAJ (nit): FC uruchomił je sam, wszystkie zielone. Zarzut zamknięty.
2. Martwy wpis TERRAIN_ALLOW.lodzie_rybackie nadal w improvement-build.ts:698 — ODDAJ (nit): zakaz zmian w gra/src wiąże; test pilnuje żywej reguły (case lodzie_rybackie -> isWaterTerrain). Osobny temat higieny gry.
3. Kruche asercje (9 wierszy signed(), okno 1600) — ODDAJ (nit): akceptowalne dla testów źródłowych; czułość potwierdzona mutacjami Operatora M2/M3 i moją.
BLOKADY: brak.
RUNDY: 2/5.
NASTĘPNY KROK: integracja orkiestratora (testy-only; brak zmian gra/src, deploy gry niepotrzebny).
UWAGI-DLA-ORKIESTRATORA: (a) osobny temat: usunięcie martwego wpisu TERRAIN_ALLOW.lodzie_rybackie (improvement-build.ts:698); test nie czyta już tego wpisu, więc pozostanie zielony. (b) przedistniejący czerwony oboz-lowiecki-las-test "mapa 42: las na rowninie" (zgłoszony przez Operatora).
DEPLOY/PUSH: NIE WYKONANO
