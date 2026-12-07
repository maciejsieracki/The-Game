STATUS: PASS
DOMAIN: GAME (teksty UI opisu trudności; zero zmian logiki)
TEMAT: R-WEB-UI-DIFFICULTY-DESC-NO-UNIT-COST-Q1
GOAL: opisy trudności w kreatorze nie wymieniają kosztu jednostek; mnożniki budynków i badań zachowane wg kodu.
ZMIANY/COMMIT: kandydat 748be6143 (baza 032cc1cc5 jest jego przodkiem: merge-base --is-ancestor = tak). Diff gra/: data/ui-params.json (2 opisy), src/ui/newGameFlow.ts (tooltipy Łatwy/Trudny l. 808/816), src/game/difficulty-cost.ts (tylko komentarze), tools/difficulty-desc-no-unit-cost-test.cjs (nowy), tools/menu-trudnosc-tooltip-real-render-test.cjs (kotwice). Poza allowlistą: newGameFlow.ts i difficulty-cost.ts — uzasadnione (kopie tekstu / komentarze; zero logiki).
OCENA ZARZUTÓW: 1 (tooltipy kreatora w newGameFlow.ts) — zasadny, naprawiony w 748be6143, grep na kandydacie bez wystąpień "jednostki/badania"; 2 (strażnik nie widział newGameFlow) — zasadny, strażnik teraz sprawdza tooltipy (14 ok), kotwice testu renderu zawężone; 3 (komentarze) — zasadny, naprawiony. Kod potwierdza decyzję właściciela: production.ts unitMoneyCost ignoruje trudność (l. 680-682) — brak DECISION_REQUIRED. wikiBundle.json: brak fraz "×2 ... jednostk".
TESTY (własne, na 748be6143, npm ci --ignore-scripts; teksty obejmują poziomy Łatwy i Trudny, czyli skrajne): tsc --noEmit exit 0; logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; difficulty-desc-no-unit-cost-test 14 ok 0 FAIL; wiki-rules-text-guard 18 PASS 0 FAIL.
NIE_ZMIERZONO: render Playwright (menu-trudnosc-tooltip-real-render-test, brak Playwright); żywy kreator.
UWAGI-DLA-ORKIESTRATORA: difficulty-desc-no-unit-cost-test.cjs komentuje odwołanie do nieistniejącego unit-cost-difficulty-removed-test.cjs (kosmetyka). Poprawka dotyka gra/src — wdrożenie tylko jako FALA za zgodą właściciela.
BLOKADY: brak
RUNDY: 1/5 (FC)
NASTĘPNY KROK: integracja orkiestratora (merge 748be6143 do main), potem READY_FOR_DEPLOY.
DEPLOY/PUSH: NIE WYKONANO
