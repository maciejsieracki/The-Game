STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-MANUAL-ORDER-STRIKE-SWALLOWED-FIX-Q1
GOAL: w trybie recznym rozkaz ataku gracza zadaje cios (nie jest polykany), AUTO/komputer bez zmian.
ZMIANY-COMMIT: oceniono 0be8b218a (baza a18ac343f). Allowlista OK: diff --name-only = 2 pliki runs/, battleScene.ts (+7 linii, tylko _manualOrderStrike), battle-manual-order-strike-test.cjs (nowy). Brak osłabionych testów, brak zmian poza zakresem.
TESTY (własne, surowe EXIT):
- tsc --noEmit 0; vite build --outDir poza repo 0.
- battle-manual-order-strike-test: kandydat EXIT 0 (ziarna 1,2: 1 cios z rozkazu w t1 = 2 rzuty, t2-8 kontry blokady, 0 połkniętych); a18ac343f (plik bazowy podstawiony): 8/8 połkniętych, 0 tur z ciosem, EXIT 1 (RED potwierdzony).
- Regresje EXIT 0: manual-melee-manual-mode, engagement-lock, cavalry-melee-exception, autobatch-engaged-target-priority, full-move-strike, neverrout-hold, line-advance-uniform, manual-q90-player-no-doctrine, manual-orders-full-move, manual-orders-routing, siege-archers-advance-when-infantry-frozen, defeat-survivor-retreat-browser, manual-melee-browser, logic, tech-tree, research, unit-replace, combat, units-battle-rules-data.
- Własna mutacja: usunięcie linii guard ONE_STRIKE w poprawce -> test tematu EXIT 0 i battle-full-move-strike EXIT 0 (niewykryte).
ZARZUTY: patrz lista w zwrocie (1-4).
BLOKADY: brak
RUNDY: 1/5 (Evaluator)
NASTĘPNY KROK: Obrona / Final Control; decyzja o zarzutach 1-3.
DEPLOY-PUSH: NIE WYKONANO
