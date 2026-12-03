# 50-final-control-claude (runda 5/5) — R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1
GOAL: niezależny końcowy werdykt dla kandydata 839d7e7de (baza 46aac1e4a) po rundzie 5/5.
ZMIANY/COMMIT: kandydat 839d7e7de; `git merge-base --is-ancestor 46aac1e4a 839d7e7de` = TAK. Różnica względem 46aac1e4a w gra/: wyłącznie gra/tools/{river-chromium-shot,river-coast-streams-q47b-test,river-farthest-land,river-network-sections}.cjs (4 pliki, +262/-1); gra/src BEZ zmian (kod gry = 46aac1e4a); reszta to dyspozycje/. Allowlista zachowana (brak gra/data, WERSJE.md, gra-robocza/, rust-port/). Względem Q40=C (f6befb250) w gra/src/map różni się tylko kodem wariantu B/Q53 (gen-helpers +43, generator +4, riverGenSwitch +16).
TESTY (własny przebieg FC; worktree z npm ci --ignore-scripts; liczby z surowego wyjścia):
- tsc --noEmit: 0 błędów
- logic-test 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; unit-power 6 pass/0 fail
- river-tree-proportion-test --quick: 68 pass / 0 fail (mutacja czerwona)
- river-mouth-gap-enforce-test: 4 pass / 0 fail (pangea s7: worst 7)
- river-coast-streams-q47b-test: 12 pass / 0 fail (A, B, B2, C, C2, D, E determinizm, F mutacja, G 0 sierot na 3 mapach 168x120, G0=78)
- Dowód mutacyjny G (11/1, sieroty 1120) i tabela 40 map: przejrzane w evidence; NIE powtarzane przez FC (ok. 8 min na przebieg) — NIE_ZMIERZONO przez FC.
- Poziom: rivers=high tam, gdzie dotyczy (maksimum generatora); testy bramkowe wg własnych parametrów.

OCENA ZARZUTÓW (NAPRAW = FAIL, ODDAL = uwaga):
1. B-wył. różni się od bazy 4aadd3f01: ODDAL. Punkt odniesienia dla B-wył. to Q40=C (kod w kandydacie); obrona wykazała B-wył. = Q40=C identycznie w 6/6 wierszy; różnica w kodzie kandydata względem f6befb250 to tylko B/Q53. Operator nie nazwał tego wprost — uwaga.
2. rivers=high B-wył. NIE_ZMIERZONO: ODDAL (medium 20/20 zero sierot; r4 8 map zero; B-wył. to ścieżka nieprodukcyjna).
3. Zrzuty Chromium poza maksimum: ODDAL (ograniczenie haka, opisane; oceniają czytelność, nie identyfikują strumieni B).
4. Mniej ścieżek na wyspach: ODDAL. Obrona wykazała, że przyczyna to Q40=C (nie B); Q40=C jest decyzją właściciela. Skutek do świadomej decyzji (UWAGI).
5. Czas testu ~8 min: ODDAL (nie błąd; Q54=A).
6. Pangea nieregularna FAIL 4/5: ODDAL. Przedistniejące — jsonl baza vs kandydat identyczne (metryki kształtu lądu, rzeki ich nie zmieniają).
7. Pokrycie wnętrz lądów: ODDAL jako informacja dla właściciela (Ziemia s7: najdalej 9 heksów, 357 pól = 11,6% lądu >5 heksów od rzeki, wobec 68 w r2) — skutek zatrzymania pętli B po osiągnięciu limitu 7, bez osłabiania limitu.
Żaden zarzut nie kwalifikuje się jako NAPRAW; kod gry niezmieniony w r5, bramki zielone.

BLOKADY: brak blokad technicznych. NIE_ZMIERZONO: powtórzenie mutacji G i tabeli 40 map przez FC; rivers=high z B wył.; zrzuty w maksimum; rygorystyczny czas generowania.
UWAGI-DLA-ORKIESTRATORA:
- DECYZJA WŁAŚCICIELA przed wdrożeniem (ABC, język gry): (a) na mapach wysp przy najwyższej gęstości rzek Q40=C zostawia tylko krótkie rzeki (brak głównych/średnich/dopływów; pola rzek ~900 -> ~150-160; B dodaje 53-62 krótkich) — czy akceptowane; (b) wnętrza dużych lądów częściej bez rzeki (11,6% lądu Ziemi leży >5 heksów od rzeki).
- Stare zapisy bez mapSnapshot dostają inną sieć rzek (#282).
- "Pangea nieregularna" czerwona na bazie i kandydacie — osobny temat albo decyzja o progu; map-gen-regression-test >30 min (#281).
- Przyczyna w kodzie Q40=C ograniczenia wysp nierozstrzygnięta (kandydat tematu diagnostycznego).
RUNDY: 5/5 (limit; werdykt FC: PASS-WITH-NOTES).
NASTĘPNY KROK: integracja orkiestratora (sprawdź merge-base i diff --stat; kod gry = 46aac1e4a + narzędzia), pytanie ABC do właściciela o (a)/(b) przed deployem na ROBOCZĄ.
DEPLOY/PUSH: NIE WYKONANO
