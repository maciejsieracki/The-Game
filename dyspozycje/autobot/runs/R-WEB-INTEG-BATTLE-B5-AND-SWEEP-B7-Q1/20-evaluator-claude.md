STATUS: FAIL (ocena kandydata c966c0f49; werdykt koncowy nalezy do Final Control)
DOMAIN: PROCESS/GAME
TEMAT: R-WEB-INTEG-BATTLE-B5-AND-SWEEP-B7-Q1
GOAL: niezalezna ocena kandydata c966c0f49 (baza ebfb05805): merge B5 + bramki + pelny sweep battle-* baza vs zintegrowany + build vite.
ZMIANY/COMMIT: kandydat c966c0f49 = fb72ee0f0 (merge 5c924c699 do ebfb05805) + raport operatora. git diff --name-only ebfb05805..c966c0f49 = 6 plikow: 4 pliki dokumentacji w runs/ (3 z R-WEB-BATTLE-MANUAL-MODE-AI-PLAYS-LIKE-AUTO-Q1: 10-operator, 30-obrona, K1-roznice; 1 z tego tematu: 10-operator-claude.md), gra/src/battle/battleScene.ts (+13/-3), gra/tools/battle-manual-q90-player-no-doctrine-test.cjs (nowy, +123). Allowlista zgodna (merge + runs). Logika bitwy zmieniona tylko trescia B5 (3 miejsca w battleScene.ts: ~l.6465 doktryna AI w recznej, ~l.19567 brak doktryny gracza bez rozkazu, ~l.19771 doctrineAuto). Brak oslabionych testow (test Q90 tylko dodany).
TESTY (wlasne, odtworzone na detached c966c0f49, surowe wyjscie w /tmp/claude-0/ev/*.log):
- tsc --noEmit: rc=2, jedyny blad src/ui/eventViewport.ts(38,24) TS2488 (dozwolony dlug bazy).
- 27 bramek headless, wszystkie rc=0: logic 213/213; tech-tree 20/0; research ALL GREEN; unit-replace 21/21, archer-slinger 51/0, army-multi-select (czesc live NIE_ZMIERZONO wg samego testu), full-cost 40/0, multitype-walk 25/0, promotion-table PASS; combat OK; unit-power 6/0; unit-power-sort 13/0; units-battle-rules-data 76/0; engagement-lock OK (12 scen.) + mutation 13 wykrytych; cavalry-melee OK + mutation 5 wykrytych; hybrid-salvo OK + mutation 5/5; siege-machines-walls OK (13) + mutation 9/9; first-strike-stop-hint OK; skip-equals-auto-resolve 42 ok/0 fail; flank6 6/0; rear6 8/0; wiki-rules-text-guard 23 PASS/0 FAIL; wiki-no-dev-keys-guard GREEN; battle-manual-q90-player-no-doctrine passed.
- Mutanty Q90: --mutate rc=1 (CZERWONY, jak ma byc), --mutate-q71 rc=1 (CZERWONY).
- Wlasna mutacja: usuniecie `&& !(this._manualMode && this._isPlayerSide(ru.side))` w doctrineAuto (battleScene.ts ~l.19771, trzecie miejsce B5) -> test Q90 nadal "passed" (rc=0): ta zmiana logiki NIE jest pokryta. Plik przywrocony z kopii (git status czysty). Mutacja trwala kilka sekund rownolegle z przebiegiem bramek; wszystkie bramki zielone, ale nie powtarzalem ich po przywroceniu.
- Pelny sweep battle-* i build vite: NIE ZMIERZONO (ani przez operatora, ani przeze mnie). natural-chariot-r5 / natural-near-range-r6: nie uruchamialem.
ZARZUTY:
1. [GOAL pkt 3] Brak pelnego sweepu battle-* (~88 plikow, w tym *-live/*-browser) na obu drzewach i brak tabeli plik | rc baza | rc zintegrowany. Dowod: 10-operator-claude.md, "PELNY SWEEP ... NIE ZMIERZONO ... tabela nieuzupelniona". Nie wykluczono nowej czerwieni na zintegrowanym (zmiana dotyka sciezki AI w recznej bitwie).
2. [GOAL pkt 4] Brak builda testowego vite do /home/user/vb-b7-out ("NIE ZMIERZONO").
3. [GOAL pkt 1/WYNIK] Brak galezi autobot-wip/INTEG-B7B5-r1 (praca w detached HEAD); kandydat c966c0f49 bez refu/galezi, grozi utrata.
4. [dispatch pkt 2] natural-chariot-r5 i natural-near-range-r6: brak werdyktu; operator zglosil 3x "Unexpected token '<'" w errors (nieprzebadane), kryterium nie opisane.
5. [pokrycie] Trzecie miejsce zmiany B5 (doctrineAuto, battleScene.ts ~19771) nie ma testu ani mutanta: moja mutacja zostawia test Q90 zielony. Test Q90 pokrywa tylko _performPlayerOrder, _issueBattleAttack, _activateUnit.
6. [nota] Operator: rc=124 przy limicie 120 s dla cavalry-melee-exception-mutation i skip-equals-auto-resolve; potwierdzam zielone przy 580 s (czasy >120 s).
BLOKADY: brak infrastrukturalnych; sweep przegladarkowy i build niewykonane z wyboru zakresu. Proxy 403 android.clients.google.com (srodowiskowe).
RUNDY: ocena r1 (Evaluator); kandydat = runda 1/5 Operatora.
NASTEPNY KROK: runda 2 Operatora (ten sam ID): galaz/ref dla kandydata, sweep baza 886a4736a vs zintegrowany (tabela), build vite poza repo, werdykty natural-*, test/mutant dla ~19771 (lub uzasadnienie), potem Evaluator i FC.
DEPLOY/PUSH: NIE WYKONANO
