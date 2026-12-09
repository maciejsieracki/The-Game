STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-BEST-EFFORT-NO-ALL-OR-NOTHING-Q1
GOAL: niezależny końcowy werdykt dla kandydata 7b314562a (baza 025be28ce7bd71f9253e28b267d19c043b50afaa), runda 2/5: zmiana generatora wg DODATKU R2 (punkty 2-6 i zasada ujścia) + test dowodowy.
ZMIANY/COMMIT: merge-base --is-ancestor 025be28ce 7b314562a = TAK. git diff --stat 025be28ce..7b314562a: 3 pliki (10-operator-claude.md, 30-obrona-claude.md, gra/tools/river-best-effort-no-all-or-nothing-test.cjs; +170/-71). Zero plików gra/src/** — generator NIE zmieniony. Allowlista zachowana (brak naruszeń zakazów).
TESTY (własne uruchomienie na 7b314562a, npm ci --ignore-scripts, surowe wyjście): river-best-effort-no-all-or-nothing-test.cjs = 10 pass / 1 fail. PASS: koniec dolny poza morzem/rzeką = 0 z 147 ścieżek; PASS: determinizm (różnic=0). FAIL: "ujście: żadna rzeka nie ma obu końców na pustyni (naruszeń=16)" (kontynent+pustynia 24x24: ziarna 42/7/123 = 5/5/6). tsc i 5 bramek referencyjnych: NIE_ZMIERZONO (kod gry niezmieniony; werdykt FAIL niezależny od nich).
OCENA ZARZUTÓW (bez etykiet ról):
 1. Czerwony test na kandydacie, generator bez zmian, zasada ujścia nieegzekwowana — ZASADNY. NAPRAW.
 2. Test słabszy niż niezmiennik (koniec dolny nierozpoznawany) — obrona poprawiła (koniec dolny per rodzaj: 0/147 PASS). ODDAL; reszta zależy od generatora.
 3. Pokrycie map (realny generator Kontynenty/Wyspy/Pangea, DUŻO, Standardowy) — ZASADNY, nadal tylko syntetyczne fixture 14x14 i 24x24, brak Pangei. NAPRAW.
 4. Brak RIVER_MAX_ATTEMPTS i testu limitu prób — ZASADNY (stała nie istnieje). NAPRAW.
 5. Brak jawnego "czerwony na bazie": obrona uzupełniła (baza r1 = ten sam wynik, 16 naruszeń, bo kod identyczny). ODDAL.
 6. Brak końcowego sprawdzenia ujścia po potoku i punktów 2-6 R2 — ZASADNY. NAPRAW.
Wniosek: dispatch R2 wymaga zmiany generatora (pkt 2-6: schemat najlepszy-wynik w jednym przebiegu zamiast shortPass, usunięcie progów 3/6/2 przy zachowaniu >=2 pola, skracanie wyłącznie od źródła, limit prób jako jedna stała RIVER_MAX_ATTEMPTS=3, końcowy walidator ujścia). Nic z tego nie powstało; kandydat to tylko czerwony test. Czerwony test jako "dowód" nie spełnia GOAL rundy.
BLOKADY: generator niezmieniony; pkt 7 pomiary NIE_ZMIERZONO; bramki referencyjne NIE_ZMIERZONO.
RUNDY: 2/5 (po FAIL -> runda 3/5, to samo ID)
NASTĘPNY KROK: Operator rundy 3: wprowadzić zmiany w gen-helpers.ts/generator.ts (pkt 2-6 R2 + walidator ujścia), dopiero potem testy na realnym generatorze (ziarna 42/7/123 x Kontynenty/Wyspy/Pangea, DUŻO, Standardowy), test limitu prób, determinizm, pomiary. Test z 7b314562a zachować jako punkt wyjścia (asercja pustyni ma się zazielenić).
UWAGI-DLA-ORKIESTRATORA: zadanie wymaga pracy kodowej na dużym pliku gen-helpers.ts; rozważyć zasadę Sonnet na Operatorze po dwóch nieudanych rundach Haiku tego samego tematu (z pisemnym uzasadnieniem w dispatchu).
DEPLOY/PUSH: NIE WYKONANO
