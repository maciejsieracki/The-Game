# R-WEB-DIAG-BATTLE-DEFEAT-SURVIVOR-RETREAT-RED-ON-B7-Q1 — Final Control, runda 2/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza; zero zmian w gra/ i w tescie)
TEMAT: R-WEB-DIAG-BATTLE-DEFEAT-SURVIVOR-RETREAT-RED-ON-B7-Q1
GOAL: rozstrzygnąć, czy czerwień testu „przegrani odchodzą 2 heksy dalej" na B7 (ebfb05805) to zamierzony skutek Q107=A, czy regresja; zmierzyć skalę baza (886a4736a) vs B7.
ZMIANY/COMMIT: kandydat 95b535458 (integration_sha). `git merge-base --is-ancestor ebfb05805 95b535458` = TAK. `git diff --stat ebfb05805 95b535458`: 106 plików, +9270, WYŁĄCZNIE pod dyspozycje/autobot/runs/R-WEB-DIAG-BATTLE-DEFEAT-SURVIVOR-RETREAT-RED-ON-B7-Q1/ (10-operator, 30-obrona, pomiary/*). `git diff ebfb05805 95b535458 -- gra` = pusty. Allowlista zachowana, brak zmian gry/testu, brak git add -A (nie weryfikowalne wprost, diff czysty).

## Własne bramki (gra/ identyczne z ebfb05805; node_modules z kopii vb-lakes-base, tylko zależności)
- tsc --noEmit (5.9.3): 1 błąd TS2488 src/ui/eventViewport.ts(38,24) — ten sam błąd jest w logach bazy i B7 (/home/user/vb-eval-base-tsc.log, vb-eval-b7-tsc.log), gra/ niezmienione przez kandydata → przedistniejący, nie z tego tematu (kandydat do osobnego drobnego tematu: brak lib DOM.Iterable lub zmiana pętli).
- logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; unit-power 6/0 — wszystkie rc=0 (surowe wyjście).
- Pełnego testu battle-defeat-survivor-retreat-browser-test.cjs nie uruchamiałem (dysk wolny ~2 GB, build vite; kandydat nie zmienia gra/). Zamiast tego niezależnie przeliczyłem surowe JSON z pomiary/ (skrypt node, agregacja po etykietach).

## Niezależna agregacja surowych JSON (liczby z plików, nie z raportów)
| zestaw | n | ocaleli łącznie | bitew z ocalałym | remisów | odległość odwrotu | zabici wciąż na mapie |
|---|---|---|---|---|---|---|
| base3 / r3base (pole, skip) | 10 / 10 | 3 / 3 | 3 / 3 | 0 | 2 | 0 |
| b7 / r3b7 (pole, skip) | 10 / 10 | 14 / 14 | 4 / 4 | 0 | 2 | 0 |
| base-auto (pole) | 10 | 6 | 4 | 0 | 2 | 0 |
| b7-auto (pole) | 10 | 15 | 6 | 0 | 2 | 0 |
| base2-skip-s1 / base-skip-s1 (oblężenie) | 10 / 10 | 0 | 0 | 6 / 6 | — | 0 |
| b7-skip-s1 (oblężenie) | 10 | 0 | 0 | 10 | — | 0 |
Wynik zgodny z raportem Operatora i obrony; przebiegi r1 i r3 pola identyczne (powtarzalność potwierdzona na 20 plikach na wersję).

## Ocena zarzutów Evaluatora (bez etykiet ról)
1. Dwa czyste przebiegi 10 ziaren + load average — ODDAL (uwaga rozstrzygnięta): obrona wykonała dwa sekwencyjne przebiegi (r3base/r3b7), identyczne z pierwszymi; load average zapisany w 30-obrona (3,99→4,97; 4,73→5,98). „0/10 w obronie r2" nie reprodukuje się, źródło niewyjaśnione — nie wpływa na wniosek, bo dwie serie + moja agregacja są zgodne.
2. Przyczyny zgonów/morale, oblężenie w AUTO/cap/instant — ODDAL jako luka zakresu, NIE ZMIERZONO. Nie blokuje werdyktu diagnozy pola, ale blokuje ustalenie przyczyny stallu oblężenia (patrz niżej).
3. Brak pola rounds w base-auto — ODDAL: porównywalne są zwycięzca i ocaleli; liczby rund bazy nieporównywalne (uczciwie oznaczone).
4. Konkretna asercja — ODDAL (naprawione w obronie): ziarno 1 = loserSurvivorsExported===0 && loserOnMap===0 && loserDeadStillOnMap===0; potwierdzone moją agregacją (ziarno 1: 0 ocalałych na bazie i B7 w obu seriach).
5. Poziom maksymalny — ODDAL jako notka: scenariusz testu nie ma suwaków; oblężenie z atkhp=1/defhp=0.04 to parametry testu. Uznaję je za jedyny dostępny poziom; NIE ROZSTRZYGNIĘTE czy istnieje wyższy.
Zarzutów do NAPRAW (FAIL): brak.

## Wnioski
- Pole (skip/AUTO, siege=false): ZAMIERZONY skutek co do skali. Ocalali przegranej armii: baza 3 z 280 (ok. 1%) → B7 14 z 280 (ok. 5%); w AUTO 6 → 15. Większość przegranych nadal ginie — „zwykle ginie" (Q107=A) zachowane; odległość odwrotu zawsze 2. Czerwień testu to nieaktualne oczekiwanie przypadku ziarna 1 (0 ocalałych na obu wersjach; komentarz „1 ocalały po PURSUIT_REPLAN" się nie reprodukuje), nie zmiana zachowania. Rekomendacja (a): zmienić oczekiwanie ziarna 1 jak w pkt 4 — osobna runda, za zgodą orkiestratora.
- Oblężenie (siege=1, skip): KANDYDAT BŁĘDU GRY, NIEROZSTRZYGNIĘTY. Baza: 4/10 kończy się po 34 rundach eliminacją przegranego, 6/10 limit 150 rund; B7: 10/10 limit 150 rund bez rozstrzygnięcia. Zastój istnieje już na bazie (6/10), na B7 się domyka do 10/10. Przyczyna (B2/B3/B4) NIE ZMIERZONO. Test tego nie łapie (gałąź isDraw akceptuje remis). Dla gracza: oblężenia zamiast kończyć się zwycięstwem mogą ciągnąć się do limitu rund.
- Pytanie ABC do właściciela: niepotrzebne teraz; dopiero gdy zastój okaże się zamierzony.

BLOKADY: brak (poza przedistniejącym błędem tsc wyżej).
RUNDY: 2/5 użyte (FC po rundzie 2).
NASTĘPNY KROK: orkiestrator — (1) runda 3 tego ID: instrumentacja zgonów/rund oblężenia (ziarna 1 i 5, baza vs B7) + bisect B2→B4 dla stallu, (2) osobna drobna runda: zmiana oczekiwania ziarna 1 w teście; (3) opcjonalnie drobny temat tsc TS2488.
UWAGI-DLA-ORKIESTRATORA: przedistniejący błąd tsc TS2488 w eventViewport.ts:38 (baza i B7); nowych sesji nie zakładałem.
DEPLOY/PUSH: NIE WYKONANO
