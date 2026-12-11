STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-CAVALRY-MELEE-HIT-AND-RUN-EXCEPTION-Q1 (B2b, decyzja Q108=B)
GOAL: konnica zwarciowa (jednostki konne bez ataku dystansowego, nie rydwany) nie jest wiazana przez wroga i po ciosie wrecz moze odskoczyc, tak jak wyjatek rzymski; reszta (piechota, hybrydy, strzelcy, konnica strzelecka, rydwany) bez zmian; ta sama regula dla gracza, AI i AUTO.
ZMIANY/COMMIT:
- K2 354b5844e: test czerwony na bazie (tools/battle-cavalry-melee-exception-test.cjs) + instrumentacja gra/tools/battle-engagement-lock-entry.ts (statystyki cavBound/cavHops/cavStrikes/ctrlBound/chariotBound; lista konnicy niezalezna od kodu gry).
- K3/K4 f43983d24: gra/src/battle/battleScene.ts (nowa funkcja isMeleeCavalryExempt ok. l. 1611; wyjatek w _engageMelee (marker CAV_EXEMPT_LINK) i w _continueAfterStrike (STAND_AFTER_MELEE, rozszerzony o !isMeleeCavalryExempt)); tools/battle-cavalry-melee-exception-mutation-test.cjs (nowy); tools/battle-engagement-lock-mutation-test.cjs (zaktualizowany marker STAND_AFTER_MELEE, scenariusze bez zmian).
- Commit raportu: patrz SHA w odpowiedzi orkiestratora (ten plik).
- Lista konnicy zwarciowej (K1, z units.json: Typ "Mount", Atak dystansowy 0/brak, nazwa bez "rydwan"): Konnica, Jeździec chiński, Konnica lancowa asyryjska.
- Poza wyjatkiem (bez zmian): Konnica łucznicza asyryjska (Atak dystansowy 12), Jeździec z oszczepami (14), Rydwan (woły), Rydwan konny, Rydwan sumeryjski, Rydwan mykeński, Rydwan Shang, Rydwan celtycki, Rydwan Kapadokijski, Rydwan egipski (10).
- Predykat: Typ "Mount" lub kategoria "konnica" ORAZ attackRange(bu) === 0 (zasieg wrecz) ORAZ nie rydwan (kategoria/nazwa). Hybryda salwy (zasieg 1) i strzelcy (zasieg >= 2) poza wyjatkiem.
TESTY:
- Bramki (wszystkie na kandydacie f43983d24 + zmiany w worktree):
  - tsc --noEmit: exit 0, 0 bledow (bez wyjatku eventViewport.ts).
  - logic-test 213/213; tech-tree-test 20/0; research-test ALL GREEN; unit-replace-test 21/21; combat-test OK; unit-power-test 6/0.
  - battle-engagement-lock-test: OK (12 scenariuszy, 3 bitwy AUTO) — bez zmian asercji.
  - battle-engagement-lock-mutation-test: 13/13 wykrytych.
  - battle-hybrid-salvo-test: OK (3 bitwy); battle-hybrid-salvo-mutation-test: 5/5 wykrytych.
  - battle-skip-equals-auto-resolve-test: 42 ok, 0 fail.
  - battle-cavalry-melee-exception-test: OK (6 bitew AUTO; cavStrikes=42, cavHops=8, cavBound=0 we wszystkich, ctrlBound>=1). Baza (c5f47f49b): CZERWONY (cavBound 3/16/15 w bitwach z konnica, cavHops=0).
  - battle-cavalry-melee-exception-mutation-test: 5/5 wykrytych (CAV_EXEMPT_LINK, CAV_STAND_AFTER_MELEE, CAV_PREDICATE_ALL_MOUNTED_RANGED (konnica strzelecka wyjeta), CAV_PREDICATE_INFANTRY (piechota wyjeta), CAV_PREDICATE_CHARIOT (rydwany wyjete)).
- Baza vs kandydat, istniejace battle-* dotykajace konnicy/zwarcia (27 plikow + 2 cavalry-flank; tabela exit: base|cand):
  - bez zmiany (ten sam wynik): after-strike, attack-dir-per-selection, attack-move-order, cap-500, deploy-cavalry-flanks, doctrine-live-r3, doctrine-live-r4, flee-manual, flee-move-half, formation-rules, full-move-strike, initial-placement-runtime, large-mixed-doctrine-matrix, line-advance-uniform, manual-orders-routing, natural-chariot-r5, natural-near-range-r6, pace-equal-line-live, pace-latch, pursuit-move-behavior, ranged-mounted-doctrine, routed-pursued-destroyed, standoff-two-warriors, cavalry-flank-default, cavalry-front-flank-placement: 0|0.
  - PRZEDISTNIEJACE czerwone na obu stronach (ten sam exit): collision-arbitration 124|124 (timeout 280 s), manual-melee-live 124|124 (timeout), manual-orders-live-open-tile-deterministic 2|2.
  - niestabilne na obu stronach: manual-melee-browser-test — base 1 i 0 / cand 0 i 1 w 4 przebiegach (asercja "Expected real production infantry HP loss", losowa); nie zalezy od konnicy zwarciowej.
- Brak nowych czerwonych.
POMIAR AUTO przed/po (K7; trudnosc 1,05 i predkosc idx 9 jak w dispatchu; ziarna 21–26; zapis: tools poza repo, wynik z surowego wyjscia):
  - Scenariusz A (Konnica x4 + Wojownik tyrreński x5 vs Wojownik tyrreński x6):
    - baza: tury 4,67 (średnio); ocalali atak 9,00 / obrona 0,00; zwyciezca atak 6/6; odskoki konnicy 0; zwiazania konnicy przez wroga 5,0 (srednio na bitwe).
    - kandydat: tury 5,00; ocalali atak 9,00 / obrona 0,00; zwyciezca atak 6/6; odskoki konnicy 0,33; zwiazania konnicy 0.
  - Scenariusz B (Konnica x3, Jeździec chiński x2, Konnica lancowa asyryjska x2, Wojownik tyrreński x4 vs Wojownik tyrreński x6, Triari x3):
    - baza: tury 5,17; ocalali atak 10,67 / obrona 0,00; zwyciezca atak 6/6; odskoki 0; zwiazania konnicy 11,0.
    - kandydat: tury 5,33; ocalali atak 10,83 / obrona 0,00; zwyciezca atak 6/6; odskoki konnicy 2,33 (w sumie 14, najwiecej 10 w ziarnie 25); zwiazania 0.
  - Wniosek: wynik bitwy (zwyciezca, ocalali) praktycznie bez zmian w tych ustawieniach; zmiana widoczna w mechanice (zero zwiazan konnicy, odskoki po ciosie), tury +0,2–0,3. NIE ZMIERZONO: inne proporcje wojsk, obrona konnica vs konnica przy rownej sile, tryb reczny (B5), AUTO na pelnej mapie.
DEPLOY/PUSH: NIE WYKONANO (brak autoryzacji; nie integrowano, nie pushowano na main).

BLOKADY: brak. Tylko uwaga o plikach: battle-engagement-lock-entry.ts (harness sondy) zostal zmodyfikowany poza literalna allowlista (plik nie pasuje do wzorca battle-*-test.cjs), bo bez tego niezmienniki wyjatku rzymskiego i pomiary lock-testow nie widzialy konnicy; zmiana ogranicza sie do listy konnicy i liczników.

RUNDY: 1/5 (Operator HAIKU 5.5).

ZALOZENIA (luki rozstrzygniete zalozeniem):
1. Zakres konnicy zwarciowej: "Jeździec chiński" i "Konnica lancowa asyryjska" uznane za konnice zwarciowa (Typ Mount, brak ataku dystansowego w units.json). Jesli wlasciciel nie chce ktoregos z nich — usunac z predykatu (pojedyncza zmiana warunku attackRange/nazwa).
2. Rydwany (kazdy wariant Rydwan*) wykluczone niezaleznie od danych; rydwan bez ataku dystansowego to nadal "rydwan" (zgodnie z dispatchem).
3. "Wyjatek rzymski" zastosowany 1:1 do konnicy zwarciowej: nie wiazana (tez jako atakujaca i broniaca), po ciosie wrecz kat/odskok jak Rzymianie. Strzelcy wiazani jak dotychczas.
4. Maksymalny poziom testow/pomiaru: dispatch wskazuje trudnosc 1,05 i predkosc idx 9 (zapisane w entry); NIE sprawdzano innych poziomow trudnosci.

NASTEPNY KROK: Evaluator (SONNET) + Obrona (HAIKU) + Final Control (SONNET) dla kandydata f43983d24 + commit raportu; po FC integracja i decyzja wlasciciela o wdrozeniu (B7, razem z pozostalymi zmianami bitewnymi).
UWAGI-DLA-ORKIESTRATORA:
- Konnica w zwarciu (B6/teksty): opis zasady „uderz i odskocz” dla konnicy zwarciowej do wiki/poradnika przy B6.
- Nie wykonywalem zadnych zapisow w rejestrze ani dyspozycjach poza tym raportem.
- Worktree: commity K2 (354b5844e) i K3/K4 (f43983d24) na detached HEAD; gra/node_modules zainstalowane przez npm ci --ignore-scripts.
