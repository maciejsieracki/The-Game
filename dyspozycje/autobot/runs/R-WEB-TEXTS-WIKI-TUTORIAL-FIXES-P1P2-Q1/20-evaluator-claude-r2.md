STATUS: PASS
DOMAIN: GAME
TEMAT: R-WEB-TEXTS-WIKI-TUTORIAL-FIXES-P1P2-Q1
GOAL: poprawki tekstów poradnika/wiki P1+P2 wg audytu, bez zmian reguł gry
ZMIANY/COMMIT: oceniany kandydat bcb2d7c11de73f4c71acf5687d45c4c796962d78 (baza 0675cdcd2; potomek). Diff 0675cdcd2..bcb2d7c11 = tylko 10-operator-claude.md i gra/tools/wiki-rules-text-guard-test.cjs (fraza R04 -> "najwyżej **2** sojusze naraz z innymi stronami"; pozostałe 16 fraz i 2 zakazane bez zmian). Cały diff dc4149b70..bcb2d7c11: 4 pliki docs (10-walka, 12-dyplomacja, 17-zaawansowane, zaufanie), wikiBundle.json, strażnik, raporty runs/ — zgodnie z allowlistą; zero zmian gra/src i gra/data.
TESTY (własne, surowe wyjście, npm ci --ignore-scripts + wykonane w worktree na bcb2d7c11):
- tsc --noEmit: czysto (rc 0)
- wiki-rules-text-guard: GREEN 17 fraz PASS, 2 zakazane nieobecne, 0 FAIL
- RED na bazie: ten sam strażnik z argumentem = wikiBundle.json z dc4149b70 -> RED 19 FAIL (wszystkie frazy i oba zakazane)
- własna mutacja: usunięcie "sojusz i pokój zostają" z bundla kandydata -> RED, dokładnie 1 FAIL (R19)
- civpedia-glod-karencja 8/0; civpedia-okno-laski-zapis 10/0; polish-language-audit-q1-guard 5456 ok + 7623 ok, 0 fail; diplo-trust-war-n6-cleanup 17/0
- logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; unit-power 6/0
- bundle-wiki-for-game.cjs: regeneracja daje plik identyczny (cmp), git status czysty
Weryfikacja reguł z kodu: próg 5 tur zerowego zaufania (diplomacy-zero-trust-params.json zeroZaufaniaProgTur=5; zrywa umowy handlowe i NAP przez zero-trust break), kara graniczna floor(tenure/10), max 6 (diplomacy-harder-params.json), autozapis domyślnie co 1 turę, rotacja 10 (gamePauseMenu.ts) — zgodne z nowymi tekstami.
BLOKADY: brak
UWAGI-DLA-ORKIESTRATORA: tekst R28 mówi, że częstotliwość autozapisu zmienia się "w ustawieniach gry"; w kodzie suwak jest w menu pauzy (gamePauseMenu.ts) — drobna nieścisłość nazwy, nie blokująca. Pozycje R03/R16/R26/R29/R30 nie były przedmiotem tej oceny poza dowodem w raporcie Operatora.
ZARZUTY: brak (lista pusta po realnym sprawdzeniu)
RUNDY: ocena r2/5
NASTĘPNY KROK: Final Control
DEPLOY-PUSH: NIE WYKONANO
