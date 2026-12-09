STATUS: PASS-WITH-NOTES
DOMAIN: GAME/TESTY (zmiany wyłącznie w gra/tools; gra/src bez zmian)
TEMAT: R-WEB-TESTDEBT-WIZARD-4-RED-TESTS-DIAG-Q1
GOAL: diagnoza 4 czerwonych testów kreatora (W/G/E); poprawa wad testów (W) bez osłabiania mocy; błędy gry (G) tylko opisane.
ZMIANY/COMMIT: kandydat 6b1aa1c74 (baza 19084dc2bd27850eaa9ff0e5312c98910f141292). `git merge-base --is-ancestor 19084dc2b 6b1aa1c74` = TAK. Diff vs baza: 4 pliki gra/tools (newgame-adv-tooltip, newgame-bottom-navigation, newgame-menu-reorder-layout, newgame-sett-grid-layout) + 2 raporty runs/<ID>/ (10-operator, 30-obrona). Mieści się w allowliście; gra/src BEZ zmian. Przejrzany diff: serwery testów oddają audio-pack-N.js (asercja zero console.error nie osłabiona), 14->19 wierszy, 13->14 kart, `includes('srow')`; to poprawki wad testów, nie osłabienie.
TESTY (własny przebieg FC, worktree z dowiązanym node_modules):
- tsc --noEmit: 1 błąd src/ui/eventViewport.ts(38,24) TS2488 — przedistniejący na bazie, gra/src nietknięte (nie regresja).
- 5 bramek: logic 213/213; research 33/0; combat 6/6; tech-tree 20/0; unit-replace 21/21 — wszystkie zielone.
- adv-tooltip 30/0 (exit 0); bottom-navigation 270/0 (exit 0); menu-reorder-layout PASS (6 konfiguracji); sett-grid-layout 64 pass / 10 fail (exit 1) — zgodnie z deklaracją Operatora i obrony.
- Sweep: administrators-wizard 57/1 FAIL; world-detail-wizard-live 0 OK/1 FAIL; newgame-adv-apply-btn 0 OK/1 FAIL. Pliki tych testów oraz gra/src są niezmienione względem bazy, więc wynik identyczny z bazą z konstrukcji (zgodny z obroną: te same czerwienie na bazie); brak regresji. Przyczyn tych 3 czerwieni nie badano (poza zakresem; do osobnych tematów).
- Poziomy: testy kreatora uruchomione w konfiguracjach własnych (maksymalny zoom/viewport 4K UHD w bottom-navigation, 150% w menu-reorder); sett-grid przy Super Huge i 5 AI — maksimum ustawień nie dotyczy diagnozy layoutu.
OCENA ZARZUTÓW (bez etykiet ról):
1. Stała 19 wierszy jako krucha — ODDAL (uwaga, waga niska): ta sama lista przypięta w reposition-test; stała odzwierciedla stan gry, rozluźnienie osłabiłoby moc testu. Nie wymaga naprawy.
2. sett-grid czerwony (G-1/G-2) — ODDAL (uwaga): zmierzone 10 FAIL na offsetach kontrolek/wartości (14 kart) i odstępie 36,98 px vs 16 px; to kandydat błędu gry, nie wada testu; poprawa gry poza allowlistą tematu. Wymaga decyzji orkiestratora (osobny temat naprawczy układu dwóch ostatnich kart oraz źródła 21 px pod siatką).
3. Brak sweepu — ODDAL (obrona to nadrobiła; FC powtórzył 3 testy, wyniki zgodne).
BLOKADY: brak blokady technicznej dla kandydata. Otwarte: G-1/G-2 (decyzja orkiestratora), 3 przedistniejące czerwone testy (administrators-wizard, world-detail-wizard-live, adv-apply-btn) bez diagnozy.
RUNDY: 2/5 (FC po obronie r1).
NASTĘPNY KROK: orkiestrator integruje 6b1aa1c74 (testy-only, bezpieczne) po sprawdzeniu merge-base; zakłada temat R-WEB-NEWGAME-ROW-ALIGN dla G-1/G-2 (kod gry) oraz ewentualnie diagnozę 3 czerwonych testów sweepu.
UWAGI-DLA-ORKIESTRATORA: tryb testowy „Odkrywanie mapy klawiszem F” widoczny w głównej siatce kroku 4 — do potwierdzenia czy zamierzone; błąd tsc eventViewport.ts przedistniejący.
DEPLOY/PUSH: NIE WYKONANO
