STATUS: FAIL
DOMAIN: PROCESS/GAME-TEST
TEMAT: R-WEB-TEST-BATTLE-MANUAL-MELEE-SEED-COMBATRNG-AND-MANUAL-MODE-Q1
GOAL: (1) test deterministyczny przez seedowany combatRng; (2) przypadek trybu RECZNEGO (_manualMode=true) z asercja zrodla utraty HP; (3) dowod czerwone->zielone; (4) tabela hitPct Wojownik vs Wojownik i P(0 trafien w 3 ciosach).
ZMIANY/COMMIT: oceniony kandydat a1f9c5655 (baza ce03de1b3). Allowlista OK: git diff --name-only = runs/<ID>/10-operator-claude.md, gra/tools/battle-manual-melee-browser-entry.js, gra/tools/battle-manual-melee-browser-test.cjs. Zero zmian gra/src, gra/data, WERSJE.md; brak oslabionych asercji (diff testu = +2 linie resetu _combatRng). Evaluator nie zmienia kodu.
TESTY (wlasne, surowe wyniki):
- tsc --noEmit: jedyny blad src/ui/eventViewport.ts(38,24) TS2488 (znany, przedistniejacy).
- logic 213/213; tech-tree 20/0; research 33/0; combat 6/6; unit-replace-test 21/21 (wszystkie rc=0).
- battle-manual-melee-browser-test.cjs: 20/20 rc=0; w KAZDYM przebiegu attackInfantryHpLossEvents=2, chargeInfantryHpLossEvents=1 (metryki identyczne). Potwierdza pkt (1).
- battle-cavalry-front-flank-placement-test.cjs (jedyny inny test zalezny od entry): PASS (163 checks).
- Wlasna mutacja: w tescie reset zastapiony s._combatRng = () => 0.999 (wymuszone chybienie): rc=1, HpLossEvents 0/0, asercja "Expected real production infantry HP loss in both doctrines". Przywrocono (git checkout) -> zielone. Pkt (3) spelniony dla testu w trybie AUTO.
- Nie uruchamiano: pozostale battle-manual-* (dispatch K5 je wymienia; brak dowodu dla nich).
ZARZUTY:
 1. GOAL (2) NIESPELNIONY: brak przypadku _manualMode=true i rozkazu ataku gracza; test nadal ustawia _manualMode=false (test.cjs:52 i :129) i sprawdza AUTO mimo nazwy. Operator sam to przyznaje (10-operator, BLOKADY). Brak nowego pliku battle-manual-melee-manual-mode-test.cjs.
 2. GOAL (4)/K1 NIESPELNIONY: brak tabeli hitPct Wojownik vs Wojownik i P(0 trafien w 3 ciosach); operator: NIE ZMIERZONO. Jest tylko dowod posredni (8/20 czerwone przed poprawka).
 3. K5 NIE WYKONANE przez operatora (tsc, logic, tech-tree, research, unit-replace, combat, battle-manual-*): NIE ZMIERZONO. Evaluator wykonal je sam (wyniki wyzej), ale nie zwalnia to kandydata z kontraktu dispatchu.
 4. Mutacja operatora nr 1 (tylko entry) niewazna (maskowana resetem w tescie); ujawnia, ze seed w entry (combatRng:) jest dla tego testu praktycznie martwy, bo test sam nadpisuje s._combatRng; opcja combatRng w konstruktorze nie ma wlasnego dowodu. Wazna jest tylko mutacja test-side (potwierdzona).
 5. NOTA (nie blokada): obie doktryny dziela ten sam seed, wiec widza identyczny strumien rzutow; zalozenie nieopisane w raporcie.
UWAGI-DLA-ORKIESTRATORA: runda 2 musi dodac przypadek trybu recznego (API: _performPlayerOrder/_manualOrderStrike, battleScene.ts ok. l.19589-19753) + tabele K1 + wlasne bramki K5 w raporcie. Poprawka seedu jest poprawna, do zachowania. Uruchomienie testow zmodyfikowalo sledzone pliki evidence R-BITWA-MANUAL-MELEE-ATTACK-STUCK-Q1 - przywrocone przez git checkout.
BLOKADY: brak. Chromium: 1 naraz, HOTSEAT_CHROME_PATH=/usr/bin/google-chrome. Test nie ma suwakow trudnosci; poziom maksymalny nie dotyczy.
RUNDY: 1/5 (ocena Evaluatora)
NASTEPNY KROK: Obrona -> runda 2 Operatora (zarzuty 1-3).
DEPLOY/PUSH: NIE WYKONANO
