STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-MANUAL-ORDER-STRIKE-SWALLOWED-FIX-Q1
GOAL: w trybie recznym rozkaz ataku gracza zadaje cios (nie jest polykany), bez zmiany reguł AUTO/komputera i bez zmiany _isUnitDoctrineAuto.
ZMIANY/COMMIT:
- 941f01eea test: gra/tools/battle-manual-order-strike-test.cjs (nowy; RED na a18ac343f: 8/8 polknietych, 0 tur z ciosem; ziarna 1,2).
- 7c48e3a4b fix: gra/src/battle/battleScene.ts, funkcja _manualOrderStrike (+7 linii): przy aktywnej regule pelnego ruchu nie ustawia struckRound przed _doAttack; ONE_STRIKE zachowany dla drugiego ciosu w rundzie.
- Przyczyna: dyspozycje/autobot/runs/R-WEB-BATTLE-MANUAL-ORDER-STRIKE-SWALLOWED-FIX-Q1/przyczyna.md
- Sprzatanie: kopia bazy 1a571aee1 w /home/user/vb-manfix-base (worktree poza repo) do usuniecia po raporcie.
TESTY:
- tsc --noEmit: EXIT 0.
- battle-manual-order-strike-test: RED (a18ac343f), GREEN po poprawce (2/2 ziarna, 8/8 tur z ciosem, 0 polknietych).
- battle-manual-melee-manual-mode-test, battle-engagement-lock-test, battle-cavalry-melee-exception-test, battle-autobatch-engaged-target-priority-test, battle-siege-archers-advance-when-infantry-frozen-test, battle-defeat-survivor-retreat-browser-test, battle-full-move-strike-test (wymagal poprawki markera ONE_STRIKE; pierwsza wersja poprawki zerwala marker mutacji), battle-neverrout-hold-test, battle-line-advance-uniform-test, battle-line-advance-uniform-browser-test, battle-manual-melee-browser-test, battle-manual-q90-player-no-doctrine-test, battle-manual-orders-full-move-test, battle-manual-orders-routing-test, logic-test, tech-tree-test, research-test, unit-replace-test, combat-test, units-battle-rules-data-test: wszystkie EXIT 0.
- NIE ZMIERZONO: pomiar przed/po w pelnej bitwie (lustro Hastati i Hastati+Łucznik, ziarna 1–6, maksymalny poziom: predkosc indeks 9, trudnosc x1,05) — harness bm3/bm4 z MEASMAN r3 nie byl pobrany w tej rundzie; tabela baza 4/12 vs kandydat 0/12 nie zostala odtworzona.
- NIE ZMIERZONO: regresja wzgledem 1a571aee1 w pelnej bitwie (w probe 1 na 1 baza ma ten sam blad).
- Harness: testy uruchomione z HOTSEAT_CHROME_PATH=/usr/bin/google-chrome, Chromium ostrzezenie proxy (android.clients.google.com) bez wplywu na wyniki.
BLOKADY: brak technicznych. Zalozenie: naprawa klasy „ONE_STRIKE polyka cios z rozkazu” dotyczy wszystkich jednostek z regula pelnego ruchu, takze AI (ta sama funkcja); ta sciezka jest wspolna z AI w trybie recznym tylko dla jednostek gracza (_manualOrderStrike wywolywane tylko z _performPlayerOrder).
RUNDY: 1/5 (Operator HAIKU 5.5). Dwie proby poprawki w rundzie 1: pierwsza zlamala marker mutacji (wykryte przez battle-full-move-strike-test), druga zachowuje marker.
NASTĘPNY KROK: Evaluator (SONNET) — sprawdzic test RED/GREEN, mutacje (usuniecie ORDER_ONE_STRIKE) oraz pomiar przed/po w pelnej bitwie (NIE ZMIERZONO w tej rundzie).
DEPLOY/PUSH: NIE WYKONANO
