# 50-final-control-claude — R-WEB-MAP-RIVER-Q56A-INTERIOR-COVERAGE-Q1 (Final Control, kandydat 57f85f60e)

STATUS: FAIL (kryterium binarne nieosiągnięte; wymagana decyzja właściciela — DECISION_REQUIRED do orkiestratora)
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-Q56A-INTERIOR-COVERAGE-Q1
GOAL: Q56=A — pokrycie wnętrz dużych lądów rzekami wraca do dawnego poziomu przy limicie odstępu ujść.
ZMIANY/COMMIT: kandydat 57f85f60e; baza 33e5f9055 jest jego przodkiem (merge-base --is-ancestor: tak). Diff 33e5f9055..57f85f60e: 5 plików (+421/-91): gra/src/map/gen-helpers.ts, gra/tools/river-interior-coverage-{measure,test}.cjs, runs/<ID>/10-operator-claude.md i 30-obrona-claude.md. Wszystko w allowliście, zero zmian poza nią.

TESTY (własny przebieg, surowe wyjście):
- tsc --noEmit: exit 0.
- logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; unit-power 6/0.
- river-mouth-gap-scaled 10/0; river-mouth-gap-enforce 4/0; river-coast-streams-q47b 12/0; river-sea-buffer 9/0; river-tree-proportion 88/0.
- river-interior-coverage-test: 59 pass / 10 fail (czerwony). Porażki: B3a Kontynenty 42 low (0,968 vs 0,853), B3a Kontynenty 7 medium (0,757 vs 0,723), E2 monotonia ścieżek Kontynenty 42 (244/279/268) i 7 (258/258/255), F ścieżek Ziemi <=1,25x dawne: 6/6 FAIL (x2,21–x2,58). Limit odstępu ujść (A): 0 łamań.
- Czas CPU generowania: NIE ZMIERZONO niezależnie.

OCENA ZARZUTÓW:
1. NAPRAW (zasadny): B3a niespełnione na 2 z 15 map; test jest teraz uczciwie czerwony, ale kod nie poprawiony.
2. NAPRAW (zasadny): monotoniczność ścieżek na Kontynentach złamana (asercja blokująca czerwona).
3. NAPRAW (zasadny): ścieżek na Ziemi x2,2–2,6 dawnych vs limit x1,25; próg pól rzek 1,75x tylko INFO, niezatwierdzony; zmiana kryterium wymaga właściciela.
4. ODDAL (uwaga): wyjątek farUnskipped osłabia cel >5 pól; udokumentowany.
5. NAPRAW (zasadny, zmierzony w obronie): na niewidzianych ziarnach 101/202/303 cel x1,1 złamany w 3 z 9 (do +31% średniej) — ryzyko przeuczenia potwierdzone.
6. ODDAL (dług): riverCoverTier jako stan modułu; generator.ts poza allowlistą.
7. Zasadny: zmiana statusu na DECISION_REQUIRED w obronie jest poprawna.

WERDYKT: FAIL. Kryterium binarne (c) niespełnione (test tematu 59/10), poprawa wymaga zmiany celu/algorytmu albo zgody właściciela na złagodzone kryterium. Kandydat NIE nadaje się do integracji.
Pozytywy: limit ujść zachowany (0 łamań), istniejące testy rzek i bramki zielone, zero zmian poza allowlistą; mierzone na low/medium/high (maksimum = high uwzględnione).

BLOKADY: decyzja właściciela (ABC, turniej C-018): A) akceptacja stanu z czerwonym testem; B) zmiana celu/kryterium (np. luźniejszy limit liczby rzek na Ziemi, cel z luzem dla Kontynentów); C) kolejna runda algorytmu bez gwarancji.
UWAGI-DLA-ORKIESTRATORA: pytanie formułować językiem gry (Ziemia: ok. 2,3x więcej rzek niż dawniej, pola rzek ok. 1,3x; na 2 z 15 map Kontynentów wnętrza nadal dalej od rzek niż dawniej).
RUNDY: 4/5.
NASTĘPNY KROK: orkiestrator — pytanie ABC wg C-018; bez integracji.
DEPLOY/PUSH: NIE WYKONANO
