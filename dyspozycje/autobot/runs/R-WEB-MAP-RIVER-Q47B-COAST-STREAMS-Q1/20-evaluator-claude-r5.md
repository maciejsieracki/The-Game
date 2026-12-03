# 20-evaluator-claude (runda 5/5) — R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1
GOAL: niezależna ocena kandydata 97da2672a (baza 46aac1e4a7308346cbcd637dc339688185329a92) — domknięcie dowodów r5 (asercja G, 40 map sieci, pangea, zrzuty, metryka, bramki).
ZMIANY/COMMIT: Evaluator nie zmienia kodu; ten raport. Kandydat 97da2672a = 46aac1e4a + tylko gra/tools/river-*.cjs (4 pliki: river-chromium-shot, river-coast-streams-q47b-test, river-farthest-land, river-network-sections) + runs/R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1/**. `git diff --stat 46aac1e4a..97da2672a -- gra/src` = puste. Allowlista OK (nic poza gra/tools/river-*.cjs i runs/...; brak gra/data, WERSJE.md, gra-robocza/).

TESTY (odtworzone SAMODZIELNIE na 97da2672a, surowe wyjścia; npm ci --ignore-scripts w worktree):
- tsc --noEmit: czysto (kod wyjścia 0).
- logic-test: LOGIC OK (213/213). tech-tree: 20 pass/0 fail. research: 33/0. unit-replace: 21/21. combat: 6/6. unit-power: 6 pass/0 fail.
- river-tree-proportion-test --quick: 68 pass / 0 fail (mutacja czerwona zaliczona).
- river-mouth-gap-enforce-test: 4 pass / 0 fail (kontynenty s42 i pangea s7: worst 7).
- river-coast-streams-q47b-test: 12 pass / 0 fail; sieroty G: 0/0/0 (kont. s42, ziemia s7, pangea s7, 168x120), krótkie 57+: 47/22/9 (G0=78), E determinizm PASS, F (B wył.) = 0.
- WŁASNA MUTACJA: w gen-helpers.ts (buildOceanReachableRiverHexKeys) usunąłem `isRiverCoastStreamsLarge() ||` -> q47b: 11 pass / 1 fail, czerwona G: sieroty 524 + 441 + 155 = 1120 (identycznie jak u Operatora). Po mutacji przywrócono plik (git checkout), git status czysty. Asercja G jest nietautologiczna.
- Brak osłabionych testów: diff q47b względem 46aac1e4a to wyłącznie dodanie G/G0 + import verifyRiverNetworkConnectivity; żadna istniejąca asercja ani próg nie zmieniona.
- Zrzut Chromium (Read na PNG ziemia168-s7-krok1.png): rzeki widoczne jako cienkie niebieskie linie po krawędziach heksów, rozgałęziają się, część dochodzi do brzegu; czytelność umiarkowana w ciemnym lesie — zgodnie z opisem Operatora.
- Tabela 40 map (evidence/q47b-r5-tabela-40-map.md): sieroty 0 i dopływy 0 dla bazy i kandydata na 40/40; B wyłączone 20/20 (rivers=medium). Czytałem pliki dowodowe; 40 map NIE przeliczałem ponownie (koszt czasu) — NIE_ZMIERZONO przez Evaluatora; spójność wewnętrzna tabeli sprawdzona.

ZARZUTY (PONUMEROWANE):
1. (NIE blokujący; luka dowodowa) Dispatch pkt 2 r5 żąda "brak zmian przy wyłączonym B". Operator pokazał tylko 0 sierot/0 dopływów dla B wył., ale liczby ścieżek B-wył. NIE są równe bazie 4aadd3f01 (np. kontynenty s7 medium: baza 246, B-wył. 278; wyspy s7: 423 vs 238; ziemia s42: 70 vs 68), bo kod Q40=C (krótkie rzeki na lądach <57) jest w kandydacie. Oczekiwany skutek Q40=C, nie błąd, lecz literalna interpretacja "brak zmian" jest niespełniona i nie została nazwana w raporcie Operatora. Dowód: evidence/q47b-r5-tabela-40-map.md, kolumny baza vs B wył.
2. (informacyjny) Rivers=high z B wyłączonym — NIE_ZMIERZONO (Operator zgłosił uczciwie); kryterium sieroty/dopływy dla B wył. pokryte tylko poziomem medium (nie maksymalnym).
3. (informacyjny) Zrzuty Chromium nie spełniają zasady maksimum (rivers Normalnie, ląd 30%, 84x60 zastąpione 108x74); Operator opisał ograniczenie haka. Zrzuty nie identyfikują konkretnych strumieni B.
4. (informacyjny) Spadek liczby ścieżek na wyspach (rivers=high: 467->327 s42, 446->277 s777) względem bazy; Operator tłumaczy to Q40=C (nie B) — nie zbadano; do wiadomości właściciela.
5. (informacyjny) Test q47b trwa ok. 8 minut na obciążonej maszynie (3 mapy 168x120) — niewygodny dla bramek rutynowych; nie błąd.
6. (informacyjny, przedistniejące) "Pangea nieregularna" FAIL 4/5 seedów identyczny na bazie i kandydacie wg jsonl Operatora (nie powtarzałem pomiaru) — nie regresja.
7. (informacyjny) Pokrycie wnętrz: Ziemia s7 najdalej 9 heksów od rzeki, 357 pól >5 heksów (11,6% lądu) vs 68 (r2) — skutek zatrzymania pętli B po osiągnięciu limitu 7; do decyzji właściciela, poza zakresem.
Zarzutów blokujących: 0.

BLOKADY: brak.
RUNDY: Evaluator r5/5.
NASTĘPNY KROK: Obrona -> Final Control.
DEPLOY/PUSH: NIE WYKONANO
