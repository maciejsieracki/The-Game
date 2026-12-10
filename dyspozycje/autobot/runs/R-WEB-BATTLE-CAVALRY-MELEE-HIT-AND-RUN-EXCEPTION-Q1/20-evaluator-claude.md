STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-CAVALRY-MELEE-HIT-AND-RUN-EXCEPTION-Q1
GOAL: konnica zwarciowa (konna, bez ataku dystansowego, nie rydwan) nie jest wiazana w zwarciu i po ciosie wrecz moze odskoczyc (Q108=B); reszta bez zmian.
ZMIENIONE/COMMIT: kandydat 7855b19b8 (baza c5f47f49b55ffb021c4e1dbb89e58f9b2b33255b). Evaluator nie zmienial kodu; commit tylko tego raportu.

TESTY (odtworzone samodzielnie na 7855b19b8, npm ci --ignore-scripts):
- tsc --noEmit: rc=0, 0 bledow.
- logic-test 213/213; tech-tree-test 20/0; research-test 33/33 ALL GREEN; unit-replace-test 21/21; combat-test 6/6; unit-power-test 6/0.
- battle-cavalry-melee-exception-test: OK (6 bitew; cavStrikes=42, cavHops=8, cavBound=0 wszedzie).
- battle-cavalry-melee-exception-mutation-test: 5/5 wykrytych.
- battle-engagement-lock-test: OK; ...-mutation-test: 13/13 wykrytych.
- battle-hybrid-salvo-test: OK; ...-mutation-test: 5/5 wykrytych.
- battle-skip-equals-auto-resolve-test: 42 ok, 0 fail.
- Wyrywkowo istniejace: battle-full-move-strike-test 9/9 (mutacje 4/4), battle-after-strike-test OK (300+ s limit), battle-deploy-cavalry-flanks-test PASS, battle-natural-chariot-r5-test rc=0. Tabela baza vs kandydat NIE odtworzona w calosci (tylko wyrywkowo; wyniki operatora nie podwazone).
- Wlasna mutacja (poza dostarczonymi): ASYM = wyjatek tylko dla atakujacego (obronca-konnica nadal wiazany): wykryta (cavBound 11 i 9 w bitwach seed 12/14; test dowodowy ma te bitwy). NOMOUNT (wyjatek dla kazdej jednostki z zasiegiem 0) wykryta (postStrikeMoveNonExempt=2 w seed 11). HYB (predykat <=1) rownowazna w danych: Jezdziec z oszczepami ma zasieg >=2, wiec brak zmiany zachowania (nie sa to bledy testu).
- Allowlista: git diff --name-only c5f47f49..7855b19b8 = battleScene.ts, 2 nowe testy cavalry-melee-exception, battle-engagement-lock-mutation-test.cjs, battle-engagement-lock-entry.ts, raport operatora.
- Logika gry poza zakresem: zmiana battleScene.ts to 1 nowa funkcja + 2 uzycia (link w _engageMelee, warunek STAND_AFTER_MELEE); brak zmian w piechocie/hybrydach/rydwanach/gra/data. Brak osłabionych asercji: zmiana w lock-mutation-test to tylko dopasowanie markera tekstu mutacji do nowego warunku (scenariusze bez zmian).

ZARZUTY: patrz lista nizej (uwagi, nieblokujace).
1. battle-engagement-lock-entry.ts (harness .ts) zmieniony poza literalna allowlista (wzorzec battle-*-test.cjs); operator sam to zglosil; zmiana ogranicza sie do listy konnicy i licznikow, ale rozszerza isExempt (luzuje niezmiennik postStrikeMoveNonExempt dla konnicy zwarciowej) - zgodnie z zasada Q108=B. Orkiestrator powinien zaakceptowac wprost.
2. Test dowodowy sprawdza odskok tylko zbiorczo (cavHops >= 1 w sumie po bitwach: 8); w seed 11 (Konnica vs piechota) cavHops=0. Slabe pokrycie rozkladu, nie bug.
3. Pomiar AUTO operatora obejmuje 2 scenariusze, ziarna 21-26, nie inne trudnosci/proporcje (zgloszone przez operatora jako NIE ZMIERZONO); nie odtwarzalem go (tury +0,2-0,3, wynik bitwy bez zmian wg operatora) - NIE ZMIERZONO przeze mnie.
4. Predykat opiera sie na Typ "Mount"/kategoria "konnica" i attackRange===0; nowa jednostka konna z zasiegiem wrecz 0 i nazwa "rydwan" w nazwie jest wykluczana jawnie - zalozenie operatora, przejrzane, zgodne z dispatchem.

BLOKADY: brak.
RUNDY: Evaluator 1/5.
NASTEPNY KROK: Obrona (HAIKU) i Final Control (SONNET).
DEPLOY/PUSH: NIE WYKONANO
