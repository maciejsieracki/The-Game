# Final Control r4 — R-WEB-NONDETERMINISM-AUDIT-GAME-LOGIC-Q1

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-NONDETERMINISM-AUDIT-GAME-LOGIC-Q1
GOAL: audyt niedeterminizmu logiki gry; dla ścieżek #4/#5 (zegar 8 s) werdykt z liczbami z >=6 przebiegów, tabela #18 (Worker vs wątek główny), analiza ścieżki wyjątku flusha.
ZMIANY/COMMIT: kandydat 777ffdeedf231b90c6abf1ca64e8052420aec682 (potomek 2ab797f9e: `git merge-base --is-ancestor` OK). Diff vs baza: 28 plików, wyłącznie gra/tools/{nondet-clock-probe,seed-world-probe,endturn-battle-deadlock-exec-test}.cjs oraz runs/.../{30-obrona-claude.md, r4-dane/**}. gra/src bez zmian. Allowlista zgodna (nondet-*, seed-world-*, exec-test rozszerzony jak w r2, runs/**).
TESTY (własne, na kandydacie): tsc --noEmit exit 0. endturn-battle-deadlock-exec-test: 46 pass / 7 fail; FAIL = B2, D2 x2, D3 x2, G5, F-M4 (te same przedistniejące co w r2/r3); scenariusz [K] ok. Bramki logic/tech-tree/research/unit-replace/combat/unit-power/ai-test NIE uruchomione ponownie (gra/src identyczne z bazą; wyniki z r3) — NIE ZMIERZONO ponownie.

## Ocena zarzutów

1. Zegar 8 s: zarzut TRZYMA SIĘ. Surowe dane r4-dane/zegar: tylko 2 ważne przebiegi x 20 tur (s4242 r1, s1337 r1; CLOCKPROBE clockA=0 clockB=0, pendingBeforeClearTurns=0), 4 przebiegi przerwane błędem sondy (odczyt tury wraca do 1). Kryterium binarne (>=6 przebiegów) NIESPEŁNIONE, werdyktu TAK/NIE nie wolno wystawić. pendingBeforeClearTurns=0 oznacza też, że ścieżka zegara nie została w ogóle osiągnięta (brak wymuszonego scenariusza z niepustą kolejką). Obrona przyznaje brak poprawki sondy. -> NAPRAW (FAIL).
2. Tabela #18: ODDAL jako zrobione (12/12, hashe stabilne 3/3 w trybie, Worker != main na ziarnach 123 i 42). Mechanizm NIE ZMIERZONO — osobny temat (uwaga, nie FAIL).
3. Wyjątek flusha: ODDAL jako zrobione; test [K] potwierdzony własnym uruchomieniem (ok). Klasa A warunkowa, poprawka niewdrożona (decyzja orkiestratora).
4. Commit: ODDAL (f9f16c7b9, 777ffdeed).
5. Batche r3: ODDAL (zabite wg obrony; stanu procesów nie weryfikowano w tym środowisku). /tmp/nondet-r3 i worktree wf_dd3d5837 do sprzątnięcia przez orkiestratora.

BLOKADY: (a) n=2 ważne przebiegi zamiast >=6 i brak wymuszenia kolejki niepustej; (b) błąd sondy: akceptuje każdą zmianę tury, trzeba nt === turn+1 + stabilizacja (przyczyna resetu odczytu do 1 NIE ZMIERZONA); (c) mechanizm Worker vs main NIE ZMIERZONO; (d) poprawka wyjątku flusha czeka na decyzję.
RUNDY: 4/5 zużytych. Następna runda jest ostatnia (5/5); po niej LIMIT-5-EXCEEDED.
NASTĘPNY KROK: runda 5: poprawić sondę (nt===turn+1), wymusić scenariusz z odłożoną bitwą AI i czekaniem >8 s przed kliknięciem, >=6 przebiegów >=20 tur, werdykt TAK/NIE z liczbami. Rozważyć osobny temat: mechanizm Worker vs main; poprawka wyjątku flusha (return w healStuck) z odwróceniem asercji K po decyzji.
UWAGI-DLA-ORKIESTRATORA: sprzątnąć /tmp/nondet-r3*, worktree wf_dd3d5837-ded-1 po zebraniu danych.
DEPLOY/PUSH: NIE WYKONANO
