STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-AMBUSH-C-SHAPE-DEPLOY-Q1
GOAL: Q98 - strefa rozstawienia zastawiajacego w ksztalcie C wokol zaskoczonych, 1 pole odstepu.
ZMIANY/COMMIT: kandydat 3ec4bf23c; ebfb05805 jest przodkiem (merge-base OK). Diff vs baza: 6 plikow (gra/src/battle/ambushDeploy.ts +26, battleScene.ts +38/-3, test gra/tools/battle-ambush-c-shape-deploy-test.cjs, 3 pliki runs/<ID>/). Wszystko w allowliscie; zero zmian regul walki/danych/balansu.
TESTY (wlasny przebieg na 3ec4bf23c, node_modules przez npm ci --ignore-scripts):
- tsc --noEmit: jedyny blad eventViewport.ts:38 TS2488 (znany)
- logic 213/213; tech-tree 20/0; research ALL GREEN; unit-replace 21/21; combat OK
- nowy test c-shape: 50 OK/0 FAIL; na bazie czerwony (brak eksportu ambushCShapeAllowed)
- ambush-core 48/0, deploy-geometry 20/0, line-width PASS, lineside-guard PASS, deploy-scene 26/0, deploy-wiring 15/0, zone-visual 11/0, realstep 16/0, save-roundtrip 7/0, split-barb OK, ui-reason 10/0, ambush-wiring 28/0
- ambush-deploy-identity z AMBUSH_BASE_GRA=ebfb05805: PASS, 1776 pozycji identycznych
- Mutacje (wlasne, przywrocone git checkout): (a) battleScene.ts:5718 if(false) -> czerwone ("_ambushSurprisedCells wypelnione"); (b) c>=minC -> c>minC -> czerwone ("kolumna rowna minC"). Zarzuty 1 i 2 domkniete.
OCENA ZARZUTOW: 1 domkniety (test _placeUnits); 2 domkniety; 3 uwaga semantyczna (tyl zaskoczonych zamkniety = otwarta strona C; zgodne z "trzy strony, litera C"; zakladam interpretacje Operatora); 4 domkniety dla pozycji realnych bez kolizji z terenem (teren NIE ZMIERZONO); 5 domkniety (identity z baza).
BLOKADY: brak technicznych. K5 (zrzut Chromium) NIE ZMIERZONO.
UWAGI-DLA-ORKIESTRATORA: zarzut 3 - widoczny dla gracza skutek: zastawiajacy nie rozstawi sie za plecami zaskoczonych (rowniez pasy gorny/dolny cofajace sie za blok). Zgodne z opisem C; pytanie ABC tylko jesli wlasciciel chce pelny obwod. Ideal-vs-realne pozycje po terenie: mozliwy rozjazd ~1 pola (nie testowane). Przy integracji pamietac: nowy test wymaga pelnego sprawdzenia identity z AMBUSH_BASE_GRA (inaczej SKIP exit 2).
RUNDY: 3/5 (FC)
NASTEPNY KROK: integracja orkiestratora (merge 3ec4bf23c na main, bramki), READY_FOR_DEPLOY wystawia orkiestrator.
DEPLOY/PUSH: NIE WYKONANO
