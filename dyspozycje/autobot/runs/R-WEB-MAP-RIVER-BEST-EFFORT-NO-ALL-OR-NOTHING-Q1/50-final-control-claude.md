# R-WEB-MAP-RIVER-BEST-EFFORT-NO-ALL-OR-NOTHING-Q1 — Final Control (kandydat 3f5cbc0a1)

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-BEST-EFFORT-NO-ALL-OR-NOTHING-Q1
GOAL: rzeki powstają zawsze w najlepszym osiągalnym wyniku; hierarchia ujść; <=3 próby; odstępy N/M; bez regresji bramek.

ZMIANY/COMMIT: kandydat 3f5cbc0a1; baza 7b314562a jest jego przodkiem (merge-base --is-ancestor = tak). Diff vs baza: gra/src/map/gen-helpers.ts, gra/tools/river-best-effort-no-all-or-nothing-test.cjs, 10-operator-claude.md, 30-obrona-claude.md. Allowlista zachowana (riverSeedSpacing.ts usunięty - zarzut 6 naprawiony).

TESTY (własny przebieg na 3f5cbc0a1, katalog gra/, surowe):
- tsc --noEmit: exit 0, 0 błędów.
- river-best-effort-no-all-or-nothing-test: 17 pass / 0 fail.
- river-sea-buffer-test: 7 pass / 2 fail (kontynenty s42 ujścia main co<=7: 17 złych mas, worst 18; ziemia s99 ujścia main co<=42: 1 zła masa, worst 68).
- river-mouth-gap-enforce-test: 3 pass / 1 fail (kontynenty s42: 17 złych, worst 18). BAZA 7b314562a przebieg własny: 4 pass / 0 fail -> regresja potwierdzona.
- river-tree-proportion-test --quick: 50 pass / 6 fail (small-mass ujścia co<=7 na 84x60 s7/42/99/2026: złe masy 4/2/3/5; granica short 8-56: masa 8 i 56 zachowany=false).
- NIE_ZMIERZONO: map-gen-regression, river-grid-coverage, pomiary liczby rzek po r3, czas przed/po (nie wykonano ani przez Operatora, ani przeze mnie; zakres tej rundy FC to potwierdzenie regresji).

OCENA ZARZUTÓW:
1 NAPRAW (potwierdzony; obrona przyjmuje, nie naprawiła). 2 NAPRAW (potwierdzony na bazie 4/0). 3 NAPRAW (potwierdzony 50/6). 4 NAPRAW (raport Operatora 9/0, 4/0, 56/0 niezgodny z pomiarem; obrona koryguje, lecz kod nadal regresuje). 5 NAPRAW (spadek rzek niezmierzony po r3; wymagany pomiar przed/po). 6 ODDAL/naprawiony (plik usunięty). 7 NAPRAW (skracanie od źródła, R3e, pomiary, bramki referencyjne niezrobione). 8 ODDAL (uwaga; zależy od decyzji o krótkich ciekach). 9 NAPRAW (brak tabeli czasu). 10 ODDAL do decyzji właściciela (oppGap średniej).
Regresje 1-3 to bramki, które na bazie przechodziły; pass->fail = twardy FAIL niezależnie od reszty.

BLOKADY: (A) DECISION_REQUIRED: krótkie cieki 8-56 bez styku ze średnią - usuwane przez hierarchię vs zasada "krótkie cieki bez zmian"; (B) DECISION_REQUIRED: odstęp strony przeciwnej średniej = N czy 2. Obie to decyzje o grze (liczba rzek/ich wygląd) -> pytanie ABC do właściciela przez orkiestratora. Regresje ujść (sea-buffer, mouth-gap) są techniczne, nie wymagają decyzji właściciela.

RUNDY: 4/5 zużyte przez Operatora (r5 dostępna). Ostatni werdykt: FAIL.

NASTĘPNY KROK: orkiestrator zadaje ABC (A, B); kolejna runda Operatora (5/5, ostatnia): diagnoza regresji ujść w riverHierarchyPrune/pętli prób (przywrócić sea-buffer 9/0, mouth-gap 4/0, proportion 56/0 albo przepisać asercje po decyzji A), pomiary przed/po z surowym wyjściem (liczba rzek per klasa, czas sekwencyjny), bramki map-gen-regression i river-grid-coverage.

UWAGI-DLA-ORKIESTRATORA: node_modules w worktree nie istnieje; użyłem symlinku do node_modules z innego worktree workflow (tylko odczyt). Test best-effort trwa ~10 min pod obciążeniem.

DEPLOY/PUSH: NIE WYKONANO
