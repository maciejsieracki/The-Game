STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-TEXTS-UI-B6-Q1
GOAL: Teksty/UI bitwy po integracji: rubryki wręcz/rzut hybryd, zasada zwarcia, spójność z USTALENIAMI D2.
ZMIANY/COMMIT: kandydat 6c6eace6d; 0f5bf1b96 jest jego przodkiem (merge-base --is-ancestor OK). Względem bazy: gra/data/units.json (tylko pola tekstowe Top3: Hastati, Wojownik germański), gra/tools/unit-descriptions-hybrid-test.cjs, runs/** (K5 PNG/skrypty, raporty). Zero zmian w gra/src, zero liczb danych. Allowlista OK.
TESTY (własne, na 6c6eace6d, npm ci --ignore-scripts): tsc --noEmit: jedyny znany błąd eventViewport.ts:38; logic-test 213/213; combat-test 6/6; tech-tree 20/0; research 33/0; unit-replace 21/21; unit-power 6/0; units-battle-rules-data 76/0; unit-descriptions-hybrid 98/0; wiki-rules-text-guard 28 fraz/6 zakazanych/0 FAIL; zelazo-super-rzym-grecja-real-render 92/0.
OCENA ZARZUTÓW: (1) Hastati/Wojownik germański "zasięg 2": NAPRAWIONE w 6c6eace6d. Grep 'zasięgu 2' zostawia units.json:208 (Medżaj, rola Dystans, poza zakresem, kandydat pytania do właściciela) i :3862 (jednostka bez "rzut: siła" w Opisie; czy hybryda - NIE ZMIERZONO); Top3 6 hybryd z "rzut: siła" nie zawiera frazy "zasięg". (2) Słaby test: ODDANY jako naprawiony; własna mutacja (Evocati 'siła 6'->'siła 5') daje 96 pass/2 fail (wykryta). Treść Top3 nadal nieobjęta testem (dług, nie regresja). (3) K5: zastrzeżenie - PNG z bundla modułów UI ze stubami, panel-Hastati.png sprzed poprawki Top3 (rubryki panelu bez zmian); podpowiedź zasięgu w żywej bitwie NIE ZMIERZONO. (4) Brak wiersza pocisków na karcie: decyzja orkiestratora, nie niespełnienie.
BLOKADY: brak
RUNDY: 3/5
NASTĘPNY KROK: integracja orkiestratora. Kandydaci pytań do właściciela: Medżaj zasięg 1 vs 2; wiersz pocisków na karcie jednostki.
UWAGI-DLA-ORKIESTRATORA: ids-leak-audit i entity-card-contract nie weryfikowane w tej bramce (diff 0f5bf1b96..6c6eace6d nie dotyka gra/src).
DEPLOY/PUSH: NIE WYKONANO
