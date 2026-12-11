STATUS: PASS-WITH-NOTES
DOMAIN: PROCESS/GAME-TEST
TEMAT: R-WEB-TEST-BATTLE-MANUAL-MELEE-SEED-COMBATRNG-AND-MANUAL-MODE-Q1
GOAL: (1) test deterministyczny przez seedowany combatRng; (2) przypadek trybu RECZNEGO (_manualMode=true); (3) dowod czerwone->zielone; (4) tabela hitPct i P(0 trafien).
ZMIANY/COMMIT: baza ce03de1b3. Zmienione pliki: gra/tools/battle-manual-melee-browser-entry.js (seedowany combatRng mulberry32, seed 20261029, przekazany do BattleScene przez opcje combatRng), gra/tools/battle-manual-melee-browser-test.cjs (reset _combatRng do tego samego seedu na poczatku kazdej doktryny), runs/R-WEB-TEST-BATTLE-MANUAL-MELEE-SEED-COMBATRNG-AND-MANUAL-MODE-Q1/10-operator-claude.md. Zero zmian w gra/src, gra/data, WERSJE.md.
TESTY:
- K1 PRZED poprawka (baza ce03de1b3, 20 przebiegow node tools/battle-manual-melee-browser-test.cjs): 8/20 czerwone (rc=1 w przebiegach 2,4,6,7,8,10,16,18), 12/20 zielone. Czerwone = 0 zdarzen utraty HP w jednej z doktryn (attackInfantryHpLossEvents 0 lub chargeInfantryHpLossEvents 0). Przyczyna: BattleScene bierze combatRng domyslnie z Math.random przy konstrukcji, wiec nadpisanie Math.random w tescie nie seeduje rzutow trafienia; chybienie daje 0 utraty HP.
- K3 PO poprawce: 20/20 zielone (rc=0). Metryki w logach przebiegow 1-3 identyczne: attackInfantryStrikes 3, attackInfantryHpLossEvents 2, chargeInfantryStrikes 3, chargeInfantryHpLossEvents 1.
- K4 mutacja nr 1 (tylko entry: combatRng = () => 0.999): rc=0. NIE dowod. Test resetuje _combatRng sam, wiec mutacja w entry jest maskowana.
- K4 mutacja nr 2 (test-side s._combatRng = () => 0.999, czyli wymuszone chybienie): rc=1, attackInfantryHpLossEvents 0, chargeInfantryHpLossEvents 0, asercja "Expected real production infantry HP loss in both doctrines". Przywrocone -> zielone.
- K5 bramki (tsc, logic, tech-tree, research, unit-replace, combat, pozostale battle-manual-*, testy zalezne od entry): NIE ZMIERZONO w tej rundzie.
- K1 tabela hitPct Wojownik vs Wojownik i P(0 trafien w 3 ciosach): NIE ZMIERZONO w tej rundzie.
BLOKADY:
- (2) Przypadek trybu RECZNEGO (_manualMode=true, rozkaz ataku piechota, asercja ze zdarzenie utraty HP pochodzi z rozkazu gracza) NIE ZROBIONY w tej rundzie. Wymaga poznania API rozkazow recznych (_performPlayerOrder / _manualOrderStrike, battleScene.ts ok. l. 19589-19753) i osobnego seedowanego scenariusza. Rekomendacja: runda 2 jako nowy plik gra/tools/battle-manual-melee-manual-mode-test.cjs z tym samym seedem.
- Test nadal sprawdza tryb AUTO (_manualMode=false), a nie tryb reczny, mimo nazwy.
RUNDY: 1/5
NASTEPNY KROK: runda 2: (2) przypadek _manualMode=true z seedem 20261029 i asercja zrodla utraty HP; (4) tabela hitPct; K5 bramki.
DEPLOY/PUSH: NIE WYKONANO
