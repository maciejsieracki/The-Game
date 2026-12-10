STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; bez zmian gra/)
TEMAT: R-WEB-MEASURE-AI-SHARED-WAR-MEMORY-K-Q1
GOAL: niezależna ocena kandydata 96d7519c0 (baza ca94c35bf) — pomiar K pamięci wspólnej wojny (+ koalicja ALLY3)
ZMIANY/COMMIT: Evaluator: tylko ten raport. Kandydat: allowlista OK — `git diff --name-only ca94c35bf..96d7519c0` = 10 plików, wszystkie w runs/R-WEB-MEASURE-AI-SHARED-WAR-MEMORY-K-Q1/ (raport, dane/, pomiar/). Zero zmian gra/, zero osłabionych testów (testów nie dotyczy).
TESTY: tsc i 5 bramek referencyjnych nie mają sensu rozróżniającego: gra/ identyczna z ca94c35bf (zero diffu), więc wynik = wynik ca94c35bf; NIE URUCHOMIONO ponownie. Pełnego pomiaru live (~33–34 min, 2 Chromium) NIE POWTÓRZONO; zamiast tego niezależnie przeliczono surowe dane jsonl.gz (99 tur, base i cand).
Przeliczenie własne: wars.aiAi max 9 @t52 (oba); sojusze AI↔AI max 2 @t87 (oba); t60 7/1, t100 8/2 (oba); wars/dipl/owners identyczne we wszystkich 99 turach; zawarte sojusze identyczne (10-13 @t85, 1-7 @t87). Readback: trudna/hard/wysoki/8 właścicieli (zgodny w obu summary).
MUTACJA WŁASNA: nie dotyczy (brak testów dowodowych w kandydacie; tylko dane).
BLOKADY: brak (INFRA: brak).
RUNDY: Evaluator r1

ZARZUTY (numerowane):
1. 10-operator-claude.md, „diag.sojusze od t56 — NIE ZIDENTYFIKOWANA”: różnica jest zidentyfikowalna z dostarczonych danych. Różnią się wyłącznie pola probki[].relacja/zaufanie/gotowosc (59 tur), powodyOdmow[].n (20 tur) i 1 próbka cel/powod/typCelu. Przykład: t71–73 para 13→1 (wspolnyWrog=true) zaufanie base 55,88 → cand 75,88 (+20,0, zanika 75,88/74,47/73,03), co wskazuje działającą premię pamięci wspólnej wojny; w 617 porównywalnych próbkach cand wyższe w 15, niższe w 43 (np. t69–70 para 16→10 −2,0; t56 −1,0 — mechanizm niewyjaśniony). Cel (1) „Zaufanie par po wojnie, premia widoczna i zanika” był częściowo mierzalny z danych, a raport pisze NIE ZMIERZONO.
2. Raport: „OBA przekraczają próg w jednym punkcie czasu” — nieprawda: aiAi>8 w turach 52,53,54,55,56,66,68 (7 tur, identycznie base i cand). Ponadto licznik aiAi zawiera pary z właścicielami 22/23 (nie-gracze spoza listy 8 owners; np. pary [1,23],[7,22]) — próg „>8 par = regresja” zastosowano bez zastrzeżenia, że to nie czyste AI↔AI.
3. Raport: „Wall cand 1967 s; base ok. 1967 s” — summary.json: base 2063 s, cand 1967 s.
4. Raport: „8 cywilizacji” vs „8 AI” z dispatchu: owners=8 łącznie z graczem (7 AI). Niezgodność z GOAL „8 AI” nieodnotowana jako założenie.
5. Kluczowy wniosek werdyktu GOAL(1) (czy pamięć zwiększa sojusze bez kaskady): wynik „brak różnicy” opiera się na 1 ziarnie (4242); wniosek „brak dowodu regresji” jest poprawny, ale „pamięć nie zwiększa sojuszy” to jedynie 1 ziarno (seed 7 i 123 NIE ZMIERZONO) — operator przyznaje, ale nie zaznacza w podsumowaniu, że sojusze 2/2 nie dają mocy statystycznej.
6. Luki niewykonane (przyznane przez operatora, rejestruję jako niespełnienie GOAL): (2) round-trip sharedWarMemory, (3) para gracz↔AI, koalicja ALLY3 (liczba, atak na gracza, warianty pasywny/z umowami, readback Normalny/Trudny) — wszystkie NIE ZMIERZONO; nie zablokowane przyczyną „niewykonalne”, lecz „brak hooka/czasu”. Dispatch wymagał zrobić część i zacommitować — spełnione tylko dla pkt (1).
7. patch-diplo-hook.cjs: poprawka kopii bundla (przekazanie diplomacyWarLevel) jest poza repo, zakotwiczona na dokładnym łańcuchu; sam skrypt jest poprawny i identycznie zastosowany do obu bundli wg raportu, ale nie dowiedziono tego (brak logu/hashów bundli w repo). Uwaga: bez tej łatki hak startGame zostawiałby „latwa”; readback „trudna” w obu summary potwierdza zadziałanie.

OCENA: zero naruszeń allowlisty, dane spójne i odtwarzalnie przeliczone; raport ma błędy opisowe (zarzuty 1–4) i niepełny zakres (zarzut 6), bez wpływu na wiarygodność liczb wars/sojusze.
NASTĘPNY KROK: Final Control; orkiestrator decyduje o r2 (hook instrumentacji pamięci/koalicji, ziarna 7/123, round-trip, para gracz↔AI).
DEPLOY/PUSH: NIE WYKONANO
