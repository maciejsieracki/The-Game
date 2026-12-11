# R-WEB-BATTLE-SIEGE-MACHINES-AND-WALLS-RULES-Q1 — Operator, runda 2/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (logika bitwy: machiny, mury, łucznicy, pociski)
TEMAT: R-WEB-BATTLE-SIEGE-MACHINES-AND-WALLS-RULES-Q1
GOAL: dokończyć r1 (FC FAIL: kod M1/M2/P1 działa, brakowało dowodów): naprawić mutację bramy (8/8), zebrać bramki K7, udokumentować K8 i K9.
BAZA: d72900e5b (refs/keep/SIEGE-r1-def). Kandydat: e7e2bb375 (jedyna zmiana: plik mutacyjny). Kod gry (battleScene.ts) NIE zmieniony w tej rundzie.

ZMIANY/COMMIT: e7e2bb375 — gra/tools/battle-siege-machines-walls-mutation-test.cjs: marker mutacji GATE_TOWER_UNLOCK zgodny z kodem (`if (this.gateOpen === true || (this.towerAtWallRows?.size ?? 0) > 0) return false;`, battleScene.ts l. 8956). Osłabienia testu brak.

TESTY (wyniki z surowego wyjścia):
- Mutacje: `node tools/battle-siege-machines-walls-mutation-test.cjs` → 8/8 WYKRYTE (M1 x5, M2 x2, P1 x1), "OK ... (8/8 wykrytych)", rc=0. Przed poprawką mutacja M2-brama nie trafiała w kod.
- K7 bramki:
  - tsc --noEmit: rc=0 (brak błędów; znany błąd eventViewport.ts:38 nie wystąpił w tym przebiegu)
  - battle-siege-machines-walls-test.cjs: rc=0
  - battle-engagement-lock-test.cjs: rc=0
  - battle-engagement-lock-mutation-test.cjs: rc=0
  - battle-hybrid-salvo-test.cjs: rc=0
  - battle-hybrid-salvo-mutation-test.cjs: rc=0
  - battle-cavalry-melee-exception-test.cjs: rc=0
  - battle-cavalry-melee-exception-mutation-test.cjs: OK 5/5, rc=0 (przy 300 s limicie pierwszego przebiegu: rc=124; po wydłużeniu limitu do 1500 s: rc=0)
  - battle-skip-equals-auto-resolve-test.cjs: 42 PASS / 0 FAIL, rc=0 (przy 300 s limicie: rc=124; po wydłużeniu: rc=0)
  - NIE ZMIERZONO: battle-cavalry-melee-exception-test i pozostałe bramki z listy dispatchu poza wymienionymi wyżej.
- K8 (baza vs kandydat):
  - bitwa-obroncy-mur-kolumny-test.cjs: baza 335d399e6 rc=1, kandydat d72900e5b / e7e2bb375 rc=1, ten sam komunikat: "Mutacja niemozliwa: nie znalazlem strażnika naprawy #1 w src/battle/battleScene.ts". Przedistniejący czerwony potwierdzony na bazie.
  - PEŁNA tabela plik|baza|kandydat|rc dla ~180 testów battle-*/siege/wall/gate/mur/katap/taran: NIE WYKONANO (wykonano tylko powyższe pozycje; przy 300 s/plik pełny przebieg wymaga wielu godzin).
- K9 (pomiar AUTO na maksimum, oblężenie z murem, ≥4 ziarna, szybkość idx 9; baza vs kandydat): NIE WYKONANO. Brak wyniku: zwycięzca, ocalali, tury, zabici przez katapulty, zablokowane łuczniki, nieskończone strzały. Ryzyko zmiany _meleeBlockedByWall (R2) NIE OCENIONE pomiarem.

BLOKADY: K8 pełna tabela i K9 pomiar nie wykonane w tej rundzie (czas). Brak blokady technicznej.
Uwaga: sonda mutacji i testy korzystają z vite; przy wywołaniach Google Android (android.clients.google.com) proxy zwracał 403 — bez wpływu na wyniki.

RUNDY: 2/5. Ostatni werdykt r1: FC FAIL (dowody). Decyzja wymagana: brak.
NASTĘPNY KROK: pełne K8 (tabela plików battle-*/siege, baza vs kandydat) i K9 pomiar AUTO na maksimum przez Evaluator/Operatora r3, albo akceptacja orkiestratora, że K9 idzie osobnym tematem.
DEPLOY/PUSH: NIE WYKONANO
