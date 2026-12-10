STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-MEASURE-AI-COALITION-MEMORY-INSTRUMENTED-Q1
GOAL: pomiar z instrumentacją — czy koalicja AI przeciw liderowi jest ŻYWA czy MARTWA (tabela powodów).
ZMIANY-COMMIT: oceniany kandydat 575b4c741 (baza ca94c35bf). Allowlista: `git diff --name-only ca94c35bf 575b4c741` = tylko runs/<ID>/10-operator-claude.md (OK, zero zmian gra/, brak osłabionych testów).
TESTY (własne, odtworzone):
- node gra/tools/diplomacy-coalition-test.cjs na 575b4c741: 28 PASS / 0 FAIL (exit 0) — zgodne z raportem operatora.
- tsc i 5 bramek referencyjnych: nie uruchamiane — kandydat nie zmienia kodu.
- Mutacja własna: nie dotyczy — kandydat nie dodaje testów dowodowych.
- /home/user/vb-meas-inst nie istnieje (instrumentacja nie zbudowana); brak instrument.patch, pomiar/, dane/.
ZARZUTY:
1. Brak kroku (1) GOAL: nie dostarczono instrumentacji (instrument.patch), liczników powodów nieutworzenia koalicji ani rekordów per tura. Dowód: diff kandydata = 1 plik raportu; /home/user/vb-meas-inst nie istnieje.
2. Brak kroku (2): zero przebiegów 100 tur (ziarna 4242 i 7, Trudny, 8 cywilizacji, max ustawienia). Brak danych.
3. Brak kroku (3) scenariusza lidera i kroku (4) round-trip: ani wykonane, ani uzasadnione technicznie — jedyny powód to „zakres nie mieści się w rundzie".
4. Naruszenie wprost zakazu dispatchu: „NIGDY BLOCK z powodu «zakres nie mieści się w rundzie» — zrób część i zacommituj". Operator odmówił zrobienia części („nie wykonano częściowo"), choć środowisko (vb-meas-run/-base/-cand, dysk ~8 GB) było dostępne wg DODATKU.
5. Brak kroku (5): werdykt ŻYWA/MARTWA nieobecny (NIE ZMIERZONO); tabela powodów to analiza statyczna kodu, nie pomiar.
6. Status operatora PASS-WITH-NOTES zawyżony: przy 0 z 5 kroków GOAL wykonanych właściwy status to BLOCK/FAIL.
7. Wątpliwość symetrii (playerSila vs sila kandydata) zgłoszona przez operatora jako „do sprawdzenia", niesprawdzona. Z kodu main.ts:12886-12889: playerSila = min po AI z diploMilitarySideOf(me,o).sila, kandydat = diploMilitarySideOf(o,me).sila — strony tej samej pary, każda liczona z własnej perspektywy; wygląda na zasadne, ale bez dowodu pomiarowego.
Uznane za poprawne: opis bramek (wylaczona, poziom, lider, brak_uczestnikow, suma_sil, ok), test jednostkowy 28/0, zachowanie zakresu (brak zmian gra/).
BLOKADY: brak udokumentowanych blokad infrastrukturalnych.
RUNDY: ocena r1 z 5
NASTĘPNY KROK: r2 Operatora — wykonać część pomiarową (patch instrumentacji w kopii, przebieg ziarna 4242, histogram powodów), commit po każdej grupie.
DEPLOY-PUSH: NIE WYKONANO
