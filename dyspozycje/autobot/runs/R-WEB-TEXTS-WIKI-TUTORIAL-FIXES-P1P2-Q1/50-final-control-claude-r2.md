STATUS: PASS
DOMAIN: GAME
TEMAT: R-WEB-TEXTS-WIKI-TUTORIAL-FIXES-P1P2-Q1
GOAL: poprawki tekstów poradnika/wiki P1 (R08, R19) i P2 (R01, R04, R07, R10, R14, R15, R17, R24, R27, R28) bez zmian reguł gry
ZMIANY/COMMIT: kandydat bcb2d7c11de73f4c71acf5687d45c4c796962d78 (potomek 0675cdcd2e8a91cf78da5d37eb4abdfc9c5aaa9c: merge-base --is-ancestor = tak; r2 dodała tylko poprawkę frazy R04 w strażniku + raport Operatora). Diff vs origin/main (dc4149b70): docs/PORADNIK-GRACZA/{10-walka,12-dyplomacja,17-zaawansowane}.md, docs/encyklopedia/pojecia/zaufanie.md, gra/src/data/wikiBundle.json (1 linia, zregenerowany), gra/tools/wiki-rules-text-guard-test.cjs (nowy), runs/<ID>/*. Zero zmian w gra/src (logika) i gra/data. Allowlista OK.
TESTY (własne, surowe wyjście, na bcb2d7c11):
- tsc --noEmit: exit 0, brak błędów
- logic-test 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; unit-power 6/0
- civpedia-glod-karencja 8/0; civpedia-okno-laski-zapis 10/0; polish-language-audit-q1-guard 7623 ok, 0 fail; diplo-trust-war-n6-cleanup 17/0
- wiki-rules-text-guard-test: GREEN (17 fraz, 2 zakazane nieobecne, 0 FAIL); na bundlu z origin/main: RED, 19 FAIL (exit 1) — czerwony przed, zielony po
- bundle-wiki-for-game.cjs: regeneracja nie zmienia pliku (git status czysty) — bundle spójny ze źródłami
- Spot-check reguł w kodzie: zero-zaufania próg 5 (data/diplomacy-zero-trust-params.json: zeroZaufaniaProgTur=5, zrywa umowę handlową i NAP, nie sojusz/wojnę); komunikaty zapisu main.ts:43281 i 43305 zgodne dosłownie z tekstem; limit sojuszy liczy gracza i AI, miasta-państwa poza (ai-ai-alliance-limit.ts liczoneStrony) — zgodne z nowym tekstem R04.
ZARZUTY EVALUATORA: brak. OBRONA: brak. Zarzuty własne FC: brak do NAPRAW.
UWAGI: pozycje R03/R16/R26/R29/R30 (NIE ZWERYFIKOWANO) — według raportu Operatora/Obrony zostały z adnotacją; nie blokuje. Teksty opisują stan main dc4149b70 (bez Q57/Q55/Q56/Q58/Q60).
BLOKADY: brak
RUNDY: 2/5 (FC r2)
NASTĘPNY KROK: integracja orkiestratora (FF/merge bcb2d7c11 do main, bundle już spójny); deploy tylko po zgodzie na FALĘ
DEPLOY-PUSH: NIE WYKONANO
