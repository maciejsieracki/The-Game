STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-WORLD-DETAIL-TIME-AND-COAST-RIVER-TESTS-Q1
GOAL: Odpowiedź na 6 zarzutów Evaluatora (14bd23eab) do kandydata 2e4fdff40: harness z asercjami, pełne bramki tsc i hash-identity, pomiar przy maksimum landFraction, jednoznaczny werdykt.
ZMIANY/COMMIT: Baza kodu d2f4df3692a3e11905f6e4586649aca28f311d0c (kandydat 2e4fdff40). gra/src bez zmian. Zmieniony test: gra/tools/world-detail-coast-river-test.cjs. Nowe surowe wyniki w runs/<ID>/: obrona-land80-kont42.jsonl, obrona-main-land80-kont42.jsonl, obrona-default-assert.jsonl, obrona-hash-identity.log. Commit obejmuje ten plik, te cztery pliki i harness.

ODPOWIEDZI NA ZARZUTY:
1. PRZYJĘTE. Harness dostał asercje: naruszenie landTouchingSea, oceanRiver, badMain, badGaps albo brak monotoniczności płytkiej wody (low < medium < high, per typ i ziarno) zapisuje violation i kończy proces kodem 1 (process.exitCode). Linia podsumowania: {"summary":true,"violations":N,"details":[...]}. Dowód: default (ziarna 42,7 x kontynenty,pangea x undefined,low,medium,high = 16 przypadków) -> violations 0, rc=0 (obrona-default-assert.jsonl). Przy maksimum landFraction 0,80 test zwraca rc=1 (zarzut 6, niżej). Dodano parametry WD_LAND i WD_RIVERS (all uruchamia R.setRiverGenPhaseOverride('all')).
2. PRZYJĘTE CZĘŚCIOWO. river-sea-buffer-test, river-mouth-gap-enforce-test, world-density-test i map-gen-regression-sections NIE_ZMIERZONO w tej rundzie (nie przyjmują worldDetail; uruchomienie bez parametru dowodzi tylko poziomu medium = bazy). Ich invarianty oceanRiver, badMain i badGaps są sprawdzane przez nowy harness dla wszystkich poziomów (undefined/low/medium/high). Przedistniejące czerwone (map-coast-buffer-test 13 FAIL, takie same na origin/main wg Evaluatora) nie są nowym dowodem.
3. PRZYJĘTE i wykonane tutaj. tsc --noEmit -p gra: rc=0, bez wyjścia. map-gen-hash-identity-test: 20 linii OK, 0 FAIL, HASH-IDENTITY: PASS, rc=0 (obrona-hash-identity.log).
4. PRZYJĘTE. Werdykt wdrożeniowy niżej, jeden, z ryzykami.
5. PRZYJĘTE jako ograniczenie. Pomiar czasu zostaje jak w r1: sekwencyjny, n=1 na komórkę, maszyna z loadavg 4,9–6,6 na 4 rdzeniach. Nie powtarzano pomiaru (koszt ok. 40 s na przypadek, plus obciążenie). Wniosek jest tylko co do rzędu wielkości: różnice nie przekraczają 15%. NIE twierdzę nic o ułamkach procenta.
6. PRZYJĘTE CZĘŚCIOWO, pomiar wykonany. Maksimum landFraction = 0,80 (LAND_FRACTION_PERCENT_OPTS: 80…20; clamp 0,85). Zmierzono kontynenty, ziarno 42, Standardowy, gęstości Dużo, poziomy undefined/low/high, tryb rzek main+medium. NIE_ZMIERZONO: tryb rzek 'all' (koszt: kilka minut na przypadek) i rozmiary inne niż Standardowy. Jeśli 'all' ma być bramką, potrzebny osobny przebieg.

WYNIKI LAND=0,80 (kontynenty, ziarno 42; load 4,9–6,6):
- undefined: hash 22d4a214 (IDENTYCZNY z origin/main cc09f7c58 na tym samym ustawieniu: hash 22d4a214), cpu 199,9 s / 211,3 s (wall 265 s), landTouchingSea 0, oceanRiver 0, badMain 0, mainRivers 8, badGaps 1, worstGap 9 (limit 7), shallow 3261.
- low: hash db4ca997, cpu 208,7 s, wall 264,5 s, 0/0/0, badGaps 1, worstGap 9, shallow 2955.
- high: hash e42c3aef, cpu 207,4 s, wall 213,2 s, 0/0/0, badGaps 1, worstGap 9, shallow 3560.
- undefined jest poziomem bazowym dla medium (medium == undefined w hash-identity przy 0,30).
Interpretacja: naruszenie badGaps (luka ujść 9 > limit 7 na 1 masie) występuje także na origin/main przy tym samym ziarnie i tym samym hashu, więc NIE jest skutkiem worldDetail. Jest to przedistniejąca luka generatora przy dużym udziale lądu (zapisana jako ryzyko, nie blokuje WORLDDETAIL). Dla low i high ten sam obraz: 1 masa z luką 9, bez nowych naruszeń.

TESTY:
- tsc --noEmit -p gra: rc=0 (czysto).
- map-gen-hash-identity-test: 20/20 OK, HASH-IDENTITY: PASS, rc=0.
- world-detail-coast-river-test (asercje), default: ziarna 42,7 x kontynenty,pangea x 4 poziomy = 16 przypadków, violations 0, rc=0.
- world-detail-coast-river-test, LAND 0,80, kontynenty 42, 3 poziomy: violations 1 (badGaps=1 na każdym poziomie, ta sama masa), rc=1; ta sama wartość na origin/main -> przedistniejące.
- Z poprzedniej rundy (dane Operatora, 2e4fdff40, bez zmian): kontynenty 6 ziaren x 4 poziomy i pangea 2 ziarna x 4 poziomy, 0 naruszeń landTouchingSea/oceanRiver/badMain. Ta runda nie powtarzała tych pomiarów.
- NIE_ZMIERZONO: river-sea-buffer-test, river-mouth-gap-enforce-test, world-density-test, map-gen-regression-sections, pangea bboxFill, map-coast-buffer-test (przedistniejące 13 FAIL wg Evaluatora).

BLOKADY: brak blokad technicznych. Podpis commitów: bez zmian konfiguracji. Pomiar przy LAND 0,80 zajmuje ok. 4,5 min na przypadek (wall 213–265 s), dlatego ograniczono go do jednego ziarna.

RUNDY: 2/5 (r1 Operator, r2 obrona).

WERDYKT (zarzut 4): MOŻNA WDROŻYĆ WORLDDETAIL w zakresie zmierzonym (Standardowy, landFraction 0,30, rzeki main+medium, ziarna z r1 i r2): generowanie niska/wysoka nie wydłuża czasu o ponad 15% względem średniej; mapa średnia identyczna z bazą; zero naruszeń landTouchingSea/oceanRiver/badMain.
RYZYKA przed wdrożeniem / przy szerszym zakresie:
  a) Maksimum landFraction 0,80: luka ujść 9 > 7 (1 masa, wszystkie poziomy, także baza). Przedistniejące; wymaga osobnego tematu generatora.
  b) Tryb rzek 'all' NIE_ZMIERZONO.
  c) Cztery istniejące testy rzek/ujść/gęstości NIE_ZMIERZONO na kandydacie; ich czerwone stany są przedistniejące wg poprzednich raportów.
  d) Czas: n=1, bez powtórek, pod obciążeniem; różnice poniżej 15% nie są rozstrzygnięte co do ułamków procenta.
  e) Harness z asercjami zwraca rc=1 przy landFraction 0,80 (oczekiwane do czasu naprawy luki ujść).

NASTĘPNY KROK: Orkiestrator decyduje o Final Control dla WORLDDETAIL (kandydat 2e4fdff40 + ten commit). Zalecenie: FC na zakres 0,30 z notatką ryzyk a–e; tematy a) i b) jako osobne pozycje w rejestrze.
DEPLOY/PUSH: NIE WYKONANO
UWAGI-DLA-ORKIESTRATORA: brak nowych sesji ani zadań. Surowe wyniki w runs/<ID>/obrona-*.jsonl oraz obrona-hash-identity.log.
