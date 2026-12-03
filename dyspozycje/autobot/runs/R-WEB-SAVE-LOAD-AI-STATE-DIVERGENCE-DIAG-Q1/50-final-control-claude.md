STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-SAVE-LOAD-AI-STATE-DIVERGENCE-DIAG-Q1
GOAL: ustalic przyczyne rozjazdu AI po wczytaniu zapisu (K3, egipt s4242 T25, skarb AI wlascicieli 4 i 7 od t27), potwierdzic mutacja; naprawa dopiero po potwierdzeniu.
ZMIANY/COMMIT: kandydat b6ace4dd55277a71d2fd93714d6a79a5673fdb1c; merge-base --is-ancestor dc4149b70 -> TAK. git diff --stat: 16 plikow, +584; poza runs/<ID>/** tylko gra/tools/{ai-save-diff-cities,ai-save-diff-maps,saveload-matrix-q2-runner}.cjs (w allowliscie). gra/src i gra/data bez zmian (diff pusty).
TESTY: kod gry nietkniety wzgledem bazy dc4149b70, wiec bramki (tsc, logic 213, tech-tree 20, research 33, unit-replace, combat, unit-power, save-block 26/0, battle-save 8/0) NIE uruchamiane ponownie - wynik bazy bez zmian; zgloszone przez Operatora wyniki zielone nie sa zweryfikowane niezaleznie. Weryfikacja zarzutow: grep -lE "1010|332" evidence/* = 0 plikow; skarb-out-m5.txt zawiera t27 tylko z 936/260 (zarzut 2 prawdziwy). Raport Operatora opisuje M1-M5, evidence ma M6 (zarzut 3 prawdziwy). Brak patchy M1-M6 (zarzut 6 prawdziwy). Obrona przyznaje zarzuty 1-6 i nie dostarcza poprawek (tylko plan rundy 3).
BLOKADY: kryterium binarne (przyczyna potwierdzona mutacja + naprawa z testem czerwony->zielony albo dowod artefaktu) niespelnione; pierwszy rozniacy sie skladnik ekonomii AI (T26, owner 4/7) nieizolowany; brak tabeli pol zapisywane/niezapisywane x rowne/rozne; liczby 1010/332 bez artefaktu w repo; mutacje bez patchy.
RUNDY: 2/5 zuzyte (operator+obrona), werdykt FC: FAIL; wraca do Operatora tego samego ID.
NASTEPNY KROK: runda 3 Operatora: (1) patche M1-M6 do evidence; (2) tabela pol AI; (3) instrumentacja ticku AI T26 - rozbicie sumEconomyForOwner i zakupow dla owner 4 i 7, test H1 (aiPurchaseReserveInputs {} przy undefined po wczytaniu - kontrola vs zapis); (4) mutacja + naprawa z testem czerwony->zielony; surowe wyniki (1010/332) do evidence; bramki po zmianie gry.
UWAGI-DLA-ORKIESTRATORA: dane z t25/t26 (cities, aiGoldIncome/aiFoodTickNet roznia sie przy rownych skarbach) wskazuja, ze rozjazd zaczyna sie przed t27 - przyczyna prawdopodobnie w ekonomii T26, nie w skarbie t27.
DEPLOY/PUSH: NIE WYKONANO
