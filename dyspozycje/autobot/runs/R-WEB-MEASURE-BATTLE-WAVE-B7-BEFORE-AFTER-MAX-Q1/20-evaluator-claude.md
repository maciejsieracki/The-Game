STATUS: FAIL
DOMAIN: GAME (pomiar na kopiach; zero zmian w gra/)
TEMAT: R-WEB-MEASURE-BATTLE-WAVE-B7-BEFORE-AFTER-MAX-Q1
GOAL: liczbowo pokazac, jak fala bitewna zmienia bitwe (S1-S7, baza 1a571aee1 vs kandydat ed46bfefe, poziom maksymalny)
ZMIANY/COMMIT: oceniany kandydat 8fdaef870 (baza ed46bfefe). `git diff --name-only ed46bfefe 8fdaef870` = 4 pliki, wszystkie w runs/R-WEB-MEASURE-BATTLE-WAVE-B7-BEFORE-AFTER-MAX-Q1/ (10-operator-claude.md, pomiary/auto-base-bitwa-duza-idx9.json, pomiary/auto-cand-bitwa-duza-idx9.json, pomiary/measure-auto.cjs). Allowlista OK; zero zmian w gra/, WERSJE.md, rust-port/; brak osłabionych testów (nie ma żadnych zmian testów).

TESTY (własne, z surowych JSON):
- Przeliczyłem oba JSON (8 ziaren 1-8, 0 błędów, 0 pageerror). Baza: atakujący 1/8, mediana rund 16,5, mediana czasu wirt. 2285568 ms, obrońca-zwycięzca 7: ocalali śr. 16,71, straty 11,29; mediana ścienna 11,35 s. Kandydat: atakujący 4/8, mediana rund 26,5, wirt. 2801664 ms, obrońca 4: ocalali 14,0 straty 14,0; atakujący 4: ocalali 16,5 straty 11,5; ścienna 14,14 s. Liczby z raportu operatora ZGADZAJĄ SIĘ z surowymi danymi.
- Dodatkowo (nie ma w raporcie): ocalali obrony we WSZYSTKICH bitwach: baza 14,6/28, kandydat 7,0/28.
- tsc i 5 bramek referencyjnych: NIE URUCHOMIONE — gra/ w kandydacie jest identyczna z ed46bfefe (diff pusty), a worktree nie ma node_modules; wynik bramek = wynik bazy, nie jest to świeży pomiar. Dispatch tematu (pomiar) nie definiuje własnych testów. Własna mutacja: nie dotyczy (brak testów dowodowych w zmianie); zamiast tego niezależnie przeliczyłem metryki z JSON.
- Pomiaru bitwy NIE powtórzyłem (brak kopii vb-bmeas-*, usunięte; harness ma na sztywno ścieżkę do playwright z /home/user/vb-bmeas-cand).

ZARZUTY:
1. (zakres, GOAL) Zmierzono 1 scenariusz (playtest „bitwa-duza", skład nieznany operatorowi) zamiast S1-S7. S1 lustro piechoty, S2 hybrydy, S3 dystansowi, S4 konnica/rydwany, S5 zasadzka Q98, S6 oblężenie, S7 bitwa ręczna: NIE ZMIERZONO. Dodatek orkiestratora wskazywał gotowe źródła (gra/tools/battle-*-browser-entry.js: hybrid-salvo, cavalry-melee, ambush-deploy), z których nie skorzystano. Dowód: 10-operator-claude.md BLOKADY (a),(b).
2. (brakujące dostawy) Brak K1-harness.md, brak tabeli K4 (scenariusz × baza/kandydat z odsetkiem zwycięstw, ocalałymi, stratami, rozrzutem), brak K5 „wniosek w języku gry". Dispatch wymagał pierwszego commita z K1-harness.md i S1 w 40 min.
3. (zasada maksimum, stała właściciela 2026-11-26) Nie ustawiono maksymalnej trudności („domyślne ustawienia sceny"), nie zmierzono trybu skip, nie zmierzono ręcznego. Operator sam to przyznaje, ale to niespełnienie wymogu poziomu maksymalnego. Nie zapisano też, który poziom uznano za maksymalny i dlaczego (wymóg przy niejednoznaczności; speedIdx 9 = speedMul 512 vs „8" z dispatchu — rozbieżność zgłoszona, nierozstrzygnięta; nie wpływa na wynik logiczny przy zegarze wirtualnym).
4. (dane surowe) JSON nie zawierają load average (wymóg K3) ani identyfikatora dist/MD5 buildów baza/kandydat, więc nie da się dowieść, że baza = 1a571aee1, a kandydat = ed46bfefe; pochodzenie tylko z deklaracji w raporcie.
5. (powtarzalność) measure-auto.cjs zawiera twardą ścieżkę /home/user/vb-bmeas-cand/gra/node_modules/playwright; kopie mają być usunięte → skrypt w repo nie uruchomi się bez rekonstrukcji.
6. (wniosek ponad dane) UWAGI-DLA-ORKIESTRATORA łączą 4/8 vs 1/8 i 26,5 vs 16,5 rundy z „przeniesieniem ruchu do pościgu i zwarcia" — mechanizm niezmierzony; przy n=8 i rozrzucie rund 13-31 różnica zwycięstw atakującego (1/8 vs 4/8) nie jest istotna statystycznie. Operator to częściowo zastrzega; w raporcie dla właściciela nie wolno tego użyć jako wniosku o fali. Zauważenie: pojedyncza zmierzona mediana rund wzrosła o ok. 61%, a średni odsetek ocalałych obrony spadł z 14,6 do 7,0 na 28 — to rzeczywiste, zmierzone tylko dla tego jednego scenariusza.

BLOKADY: brak blokad technicznych; niekompletność zakresu (zarzuty 1-3).
RUNDY: ocena rundy 1/5 Operatora.
NASTĘPNY KROK: runda 2 Operatora (ten sam ID): K1-harness.md, parametryzacja S1-S5 z istniejących battle-*-browser-entry, S7 jeśli możliwe, maksimum trudności, ≥4 ziarna, tabela K4 i K5, load average w JSON.
DEPLOY/PUSH: NIE WYKONANO
