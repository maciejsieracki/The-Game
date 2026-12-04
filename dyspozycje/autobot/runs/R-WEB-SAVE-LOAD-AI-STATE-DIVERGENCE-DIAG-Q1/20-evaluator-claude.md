STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-SAVE-LOAD-AI-STATE-DIVERGENCE-DIAG-Q1
GOAL: ustalić, czy po wczytaniu zapisu AI zachowuje się inaczej niż bez zapisu (K3), które pola stanu AI nie są zapisywane, i potwierdzić przyczynę rozjazdu t27 mutacją; naprawa z testem czerwony->zielony albo dowód przez eliminację.
ZMIANY-COMMIT: Evaluator, runda 2/5, kandydat a0e8eb692 vs baza b6ace4dd55277a71d2fd93714d6a79a5673fdb1c. Ocena statyczna evidence + allowlisty; własnego przebiegu na żywo NIE wykonano (patrz TESTY).

ALLOWLISTA: git diff --name-only b6ace4dd5..a0e8eb692 = 11 plików, wszystkie pod runs/R-WEB-SAVE-LOAD-AI-STATE-DIVERGENCE-DIAG-Q1/ (10-operator-claude.md + evidence/*). `git diff --stat b6ace4dd5..a0e8eb692 -- gra` = puste: zero zmian gry, zero zmian testów (brak osłabionych testów, brak zmian logiki poza zakresem). OK.

TESTY / WERYFIKACJA:
- Evidence zweryfikowane z plików: r2-treasury-control-vs-save-t25-t31.txt: t27 owner 4: 936 vs 1010, owner 7: 260 vs 332 (zgodne z raportem); r2-save-...-raw.json.gz zawiera "1010" (2 trafienia); wartości surowe są w repo (kryterium 1 dispatchu spełnione).
- r3-ai-econ-trace-owner4-7.txt: t26 owner 4 i 7 wszystkie składniki równe (0 z 15 miast różnych); t27 owner 4 pieniadz 115 vs 189, pieniadzZTras 60 vs 134, praca/utrzymanie równe; różnica w 15/15 miastach obu właścicieli. Zgodne z raportem.
- r4-trade-routes: t25 85/85 i t26 88/88 identyczne (0 różnic); t27 90 tras, różni się 79; kontrola ma m.in. city100->city141 (owner 28->28, dystans 13), zapis city103->city10 (owner 4->7, dystans 32). Zgodne z raportem.
- r5/r7: relacje dyplomatyczne, technologia handlu, activeDeals = EQUAL w t25 i t26; mapa: różnią się tylko startPositions i mapGenTimings (nieobecne w zapisie).
- Bramki (tsc, logic 213, tech-tree 20, research 33, unit-replace, combat, unit-power, save-block 26/0, battle-save 8/0): NIE odtworzone przeze mnie. Powód: w worktree brak gra/node_modules (npm ci nie uruchamiano); kandydat nie zmienia żadnego pliku w gra/ (diff pusty), więc wynik = wynik bazy b6ace4dd5; wartości z raportu operatora (r1) nie są przeze mnie niezależnie potwierdzone. Operator w r2 też ich nie uruchomił (jawnie podał).
- Własna mutacja / odtworzenie rozjazdu na żywo (7-8 min na przebieg, Chromium + build vite): NIE wykonano w tej rundzie Evaluatora (NIE_ZMIERZONO); ocena opiera się na evidence w repo. Rozjazd był odtworzony przez operatora 2x (r1, r2) z identycznymi liczbami.

ZARZUTY:
1. KRYTERIUM BINARNE NIESPEŁNIONE: przyczyna rozjazdu t27 NIE jest potwierdzona mutacją (rozjazd nie znika w żadnej mutacji: M1, M3, M4, M5 z r1, M8 z r2) i nie ma naprawy ani testu czerwony->zielony. Dispatch r2 dopuszczał alternatywę "dowód przez eliminację: wskaż pole/kolejność/RNG, które nie jest w zapisie, z pomiarem" - raport sam przyznaje, że nie wskazano pola/kolejności/RNG ("NIEROZSTRZYGNIĘTE"). Miejsce: 10-operator-claude.md, sekcja RUNDA 2/5, "WERDYKT PRZYCZYNY t27: NIEPOTWIERDZONY".
2. Brak mutacji/zrzutu wejść refreshTradeRoutes: operator zlokalizował pierwszy różniący się składnik (lista tras -> pieniadzZTras w t26->t27; trasy w t26 identyczne), ale nie zrzucił ani nie zmutował wejść wywołania refreshTradeRoutes w tym ticku (params/incomeParams, prevTradeRoutes z polami, hasContact/hasTradeTech/isAtWar/hasTradeTreaty w momencie wywołania w t27, kolejność cities/citiesByOwner). Lista "do sprawdzenia" w raporcie to dokładnie praca niewykonana. Dowód: gra/src/game/trade-routes.ts:1274-1286 (sygnatura), raport "Pozostaje do sprawdzenia".
3. Wniosek P4 "wejścia identyczne" dotyczy tylko t25/t26 (EQUAL), nie momentu wywołania refresh w t27, a różnica tras powstaje właśnie wtedy (tylko zapis ma trasy 4->7; relacje/kontakt/wojna mogą różnić się po tickach 26->27). Eliminacja niewystarczająca. Dowód: r5-diplo-tradetech-deals-t25-t26.txt (tylko t25, t26) vs r4 (rozjazd w t27). Rekomendacja: zrzut diploPairs/hasContact/isAtWar w t27 tuż przed refreshTradeRoutes.
4. Brak patchy M1-M6 jako plików .patch (dispatch r2 pkt 1); w evidence jest tylko mutation-M8 oraz diag-hook; M1, M3, M4, M5 są udokumentowane wyłącznie wynikami maps-out-*/skarb-out-* i prozą - nieodtwarzalne z repo.
5. Niespójność dokumentacji: sekcja r1 w 10-operator-claude.md nadal twierdzi "w t26 wszystkie zrzucone pola AI są równe", a evidence r2-treasury (linia t26: różnice m.in. cities, aiGoldIncomeByOwner, aiFoodTickNetByOwner, citizenUpkeepByOwner...) temu przeczy; błąd r1 nie został sprostowany w pliku. Dodatkowo zdanie w UWAGACH ("1010/332 w kontroli: 936/260 jest wynikiem zapisu?") jest mylące - poprawnie: kontrola 936/260, zapis 1010/332.
6. Bramki gry nie uruchomione w r2 przez operatora (zadeklarowane); dla zmiany tylko evidence dopuszczalne, ale gdy runda 3 zmieni grę, komplet bramek jest wymagany (tsc, logic 213, tech-tree 20, research 33, unit-replace, combat, unit-power, save-block 26/0, battle-save 8/0).

WNIOSKI POZYTYWNE: zero zmian gry; surowe wartości 1010/332 w repo; wyizolowany pierwszy różniący się składnik (pieniadzZTras przez listę tras w t27; trasy t26 identyczne 88/88); wyeliminowane cache'e tury (M8: 7 map przywróconych PRE=POST, rozjazd bez zmian); wyeliminowane: dyplomacja/tech handlu/activeDeals (t25-t26), hash węzłów terytorium, heksy mapy; normalizator miast nie dotyczy owner 4/7.

BLOKADY: brak node_modules w worktree Evaluatora (bramki i mutacja własna nie uruchomione); brak własnego przebiegu na żywo.
RUNDY: Evaluator, ocena kandydata r2 operatora (runda 2/5).
NASTĘPNY KROK: runda 3 operatora (ten sam ID): hook w kopii main.ts zrzucający w t27 tuż przed refreshTradeRoutes pełne wejścia (params, incomeParams, prevTradeRoutes, relacje/kontakt/wojna/traktat 4<->7, kolejność cities), kontrola vs zapis; mutacja wskazanego wejścia (rozjazd znika = potwierdzone) -> naprawa minimalna + test żywy egipt s4242 T25 (oczekiwane 936/260 w t27) + bramki. Patche wszystkich mutacji do evidence.
DEPLOY-PUSH: NIE WYKONANO
