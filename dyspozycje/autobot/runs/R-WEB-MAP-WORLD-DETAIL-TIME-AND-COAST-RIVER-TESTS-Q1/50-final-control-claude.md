STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-WORLD-DETAIL-TIME-AND-COAST-RIVER-TESTS-Q1
GOAL: niezalezny werdykt dla kandydata 6658fd3ba9889553e8d8e85be51d9644b5906421 (baza d2f4df3692a3e11905f6e4586649aca28f311d0c): czas generowania i testy wybrzeza/rzek dla worldDetail niska/srednia/wysoka.
ZMIANY/COMMIT: merge-base --is-ancestor d2f4df369 6658fd3ba = TAK. diff --stat: 11 plikow, +501, same dodatki, wylacznie w runs/<ID>/ (raporty, surowe jsonl/log) oraz nowy gra/tools/world-detail-coast-river-test.cjs. gra/src BEZ ZMIAN. Allowlista zachowana. Ten raport = jedyny commit FC.
TESTY (wlasne, na 6658fd3ba, npm ci --ignore-scripts w worktree):
- tsc --noEmit -p gra: rc=0, 0 bledow.
- logic 213/213, tech-tree 20/0, research ALL GREEN, unit-replace 21/21, combat OK, unit-power 6/0 (wszystkie rc=0).
- map-gen-hash-identity-test: 20 OK / 0 FAIL, HASH-IDENTITY: PASS, rc=0 (mapa sredniej = baza).
- world-detail-coast-river-test (WD_SEEDS=42,7; kontynenty+pangea x {undefined,low,medium,high}; max gestosci 'Duzo', Standardowy, land 0,30, rzeki main+medium): 50 linii, summary violations=0, rc=0. Czasy CPU: kontynenty s42 medium ~33,6 s, pangea s7 high ~20,8 s (maszyna obciazona, load ~6,5).
- Mutacja asercji: WD_LAND=0,80 kontynenty s42 medium -> badGaps=1 (worstGap 9 > 7), rc=1. Harness ma realny exit != 0 (zarzut 1 naprawiony).
OCENA ZARZUTOW:
1. Brak asercji: NAPRAWIONE w 6658fd3ba (violations -> exitCode 1), potwierdzone rc=1. Uwaga: przy 0,80 test jest czerwony z powodu przedistniejacej luki ujsc (wg obrony identyczna na origin/main), nie od worldDetail; nie nadaje sie jeszcze jako bramka dla land 0,80.
2. Istniejace testy nie przyjmuja worldDetail; NIE_ZMIERZONO: river-sea-buffer, river-mouth-gap-enforce, world-density, map-gen-regression-sections, pangea bboxFill; map-coast-buffer-test 13 FAIL przedistniejace (identyczne na main wg Evaluatora). ODDAL (uwaga); pokrycie niezmiennikow zapewnia nowy test.
3. tsc i hash-identity: ZAMKNIETE, odtworzone przeze mnie.
4. Werdykt: ponizej.
5. Pomiar czasu n=1 pod obciazeniem: nie powtarzalem (NIE_ZMIERZONO niezaleznie); mediany Operatora (CPU kont. 40,85/38,36/38,64/39,88 s; pangea 29,57/28,72/28,24/27,75 s) w granicach ok. 3-5%, daleko od progu 15%; moje czasy zgodne rzedem wielkosci. ODDAL (uwaga).
6. Zakres: tryb rzek 'all', inne rozmiary NIE_ZMIERZONO; land 0,80 (obrona, n=1): luka ujsc przedistniejaca, czas bez zmiany. ODDAL (uwaga).
BLOKADY: brak technicznych.
WERDYKT: mozna wdrozyc WORLDDETAIL w zmierzonym zakresie (Standardowy, land 0,30, rzeki main+medium; low/medium/high: 0 styku ladu z morzem, 0 rzek na morzu, 0 zlych main, 0 zlych odstepow ujsc, plytka woda monotoniczna low<medium<high; srednia = baza, hash-identity 20/20).
RYZYKA: a) land 0,80: luka ujsc 9>7 (przedistniejaca); b) tryb rzek 'all' i inne rozmiary NIE_ZMIERZONO; c) 4 testy NIE_ZMIERZONO, map-coast-buffer 13 FAIL przedistniejace; d) czas n=1, load 6-8; e) test daje rc=1 przy 0,80 dopoki luka ujsc nie naprawiona.
UWAGI-DLA-ORKIESTRATORA: osobne tematy w rejestrze: (1) luka ujsc przy land 0,80, (2) pomiar worldDetail w trybie rzek 'all' i na Duzym.
RUNDY: FC po rundzie 2/5.
NASTEPNY KROK: integracja orkiestratora (merge-base + diff --stat), deploy tylko za zgoda wlasciciela.
DEPLOY/PUSH: NIE WYKONANO
