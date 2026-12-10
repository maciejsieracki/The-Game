# R-WEB-DIAG-BATTLE-DEFEAT-SURVIVOR-RETREAT-RED-ON-B7-Q1 — raport Evaluatora (Claude), runda 2/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza)
TEMAT: R-WEB-DIAG-BATTLE-DEFEAT-SURVIVOR-RETREAT-RED-ON-B7-Q1
GOAL: niezależna ocena kandydata 980c882d6 (baza ebfb05805): czy pomiary skali i wnioski r2 są prawdziwe.
ZMIANY/COMMIT: oceniany diff `git diff --name-only ebfb05805..980c882d6` = wyłącznie runs/<ID>/ (10-operator-claude.md, pomiary/*, drive.cjs, summary.txt). Zero zmian w gra/ — allowlista zachowana, żaden test nie osłabiony, logika gry nietknięta.

## Własne odtworzenie (kopie poza repo: /home/user/vb-eval-b7 = git archive ebfb05805, /home/user/vb-eval-base = 886a4736a; npm ci --ignore-scripts)
- tsc --noEmit: identyczny błąd na bazie i B7 (src/ui/eventViewport.ts(38,24) TS2488), rc=2 w obu; przedistniejący, poza zakresem (kandydat nie dotyka gra/).
- Prawdziwy test `battle-defeat-survivor-retreat-browser-test.cjs` na ebfb05805: BROWSER FAIL 1, tylko case {field, skip, seed 1}; DIAG 4/10 bitew z ocalałym. Zgodne z raportem Operatora.
- Ten sam (nowy) test + entry wgrany do kopii bazy 886a4736a (porównanie jabłka z jabłkami): TAKŻE FAIL na ziarnie 1 (0 ocalałych, dist []), DIAG 3/10. Czerwień seed 1 NIE wynika więc ze zmiany zachowania B7 (baza daje to samo); oczekiwanie testu (komentarz „ziarno 1 -> 1 ocalały po PURSUIT_REPLAN") jest nieosiągalne także na bazie. Potwierdza wniosek Operatora, mocniej niż jego uzasadnienie.
- Pole/skip ziarna 1–10, moje przebiegi = tabela Operatora co do komórki (baza: ocalali tylko ziarna 3,8,9 po 1; B7: ziarna 2,3,6,7 = 3,3,5,3; sumy 3 vs 14 z 280). Z JSON przeliczone AUTO: baza 4/10 bitew, 6 ocalałych; B7 6/10, 15 ocalałych — zgodne.
- Oblężenie (własny przebieg drive.cjs, skip, siege=1): baza ziarna 1,3,5 = atakujący wygrywa po 34 rundach, 28 poległych; B7 ziarna 1,3,5,2 = remis 150 rund, 0 poległych (atak 28, obrona 27). Baza ziarno 2 = remis. Teza „regresja oblężenia 4/10 → 0/10" POTWIERDZONA. Przypadek oblężenia w teście używa ziarna domyślnego 12345 i na bazie też daje remis 150 — dlatego test tego nie łapie (jak pisze Operator).
- Własna mutacja: nie dotyczy (kandydat to pomiary, bez testów dowodowych); zamiast tego niezależne powtórzenie pomiarów.

## Zarzuty (numerowane)
1. [pomiary/ + 10-operator §Metoda] Dispatch K1 wymagał DWÓCH czystych, niezależnych przebiegów 10 ziaren (baza i B7) oraz load average. W repo jest po jednym przebiegu 10 ziaren na wariant + powtórka tylko ziaren 2 i 6 (b7rep). Load average nigdzie nie zapisany. Rozbieżność „0/10 w obronie r2" niewyjaśniona (Operator sam to przyznaje). Mój pomiar zgadza się z Operatorem, więc skutek merytoryczny mały, ale wymaganie niespełnione.
2. [10-operator §Czego NIE zmierzono] Dispatch pkt 4 (mechanizm zgonów: zwarcie/salwa/pościg + morale) NIE wykonany; kluczowy dla „zwykle ginie" i dla wskazania, czy stall oblężenia to B3/B4. Oblężenie w AUTO/cap/instant — NIE ZMIERZONO. Operator uczciwie oznaczył; do dokończenia w r3.
3. [10-operator tabela AUTO] Wpisy base-auto bez pola `rounds` (entry bazy sprzed poprawki) — mieszany harness między wariantami; zwycięzca/ocalali porównywalne, rundy nie.
4. [10-operator §Rekomendacja a] Rekomendacja zmiany asercji seed 1 jest dobrze ugruntowana (moja kontrola na bazie to potwierdza), ale nie podaje konkretnej nowej asercji, o którą prosił K5 (np. dla ziarna 1 wymagać spójności zamiast >0 ocalałych).
5. [10-operator §Czego NIE zmierzono] Zasada testowania na maksimum: poziom maksymalny nierozstrzygnięty; siege użyto atkhp=1/defhp=0.04 z testu, innych skal armii nie mierzono. Notka, nie blokada.

Brak zarzutów o: allowlistę, osłabione testy, zmiany gra/, fałszywe liczby (liczby zweryfikowane niezależnie).

## BLOKADY
Brak (proxy blokował tylko android.clients.google.com — bez wpływu).

## RUNDY
Evaluator, runda 2/5.

## NASTĘPNY KROK
Final Control; r3 tego samego ID: instrumentacja zgonów (oblężenie ziarna 1/5 baza vs B7, bisect B2→B4), oblężenie AUTO; temat naprawczy oblężenia (kandydat błędu gry) po wskazaniu commita.

DEPLOY/PUSH: NIE WYKONANO
