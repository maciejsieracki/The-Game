STATUS: FAIL
DOMAIN: GAME (pomiar)
TEMAT: R-WEB-MEASURE-AI-COALITION-MEMORY-INSTRUMENTED-Q1
GOAL: ustalic, czy koalicja AI przeciw graczowi-liderowi jest ZYWA czy MARTWA (pomiar instrumentowany, maksimum ustawien)
ZMIANY/COMMIT: oceniany kandydat 33a1fd73cd8b5baa3b7d1c4c83c7db5b479da407 (rodzic f9d97307d, NIE baza 1852caac6). Evaluator dodaje tylko ten plik.
TESTY (wlasne, z surowego wyjscia):
- git diff --name-only 1852caac6..33a1fd73c = 28 plikow, w tym gra/src/game/diplomacy-coalition.ts (-356), shared-war-memory.ts (-159), save.ts, main.ts (-163), 2 testy, 2 pliki params, wikiBundle.json, docs/*, 3 cudze katalogi runs/ oraz pomiar/instrument.patch (usuniety). Przyczyna: merge-base(1852caac6, cand) = f9d97307d = rodzic kandydata; kandydat nie zawiera 1852caac6 (is-ancestor: nie).
- git diff --name-only f9d97307d..33a1fd73c = 6 plikow, wszystkie w runs/<ID>/ (10-operator-claude.md, pomiar/agg-coaldbg.cjs, harness-coaldbg.patch, dane/seed4242/{coaldbg.jsonl,seed4242.summary.json,wojny-per-tura.json}); zero zmian gra/ wzgledem rodzica.
- Agregator przeliczony na zacommitowanych danych: 99 wierszy, t2-t100, histogram {lider:99}, max kandydatow z Zaufaniem<=0 = 1 (t41), max stosunek 165,821 (t77) - zgodne z raportem operatora.
- wojny-per-tura.json: 0 wojen t2-t39; t40 16 (1 z graczem, 15 AI-AI); od t78 withPlayer=0; max active = 18 (t94, t95, t96, t98), raport pisze "12-17".
- tsc / 5 bramek / testy: dispatch pomiarowy nie definiuje bramek kodu; kandydat nie zmienia gra/ wzgledem rodzica, wiec nie uruchamialem. Pelnego przebiegu live (2470 s) nie powtarzalem: NIE ZMIERZONO przez Evaluatora; dane zweryfikowane tylko spojnoscia wewnetrzna.
- Mutacja wlasna dla testow dowodowych: nie dotyczy (brak testow w kandydacie; dowodem jest agregator + jsonl).
ZARZUTY:
1. BAZA/LINIA: kandydat 33a1fd73c jest potomkiem f9d97307d, a nie dispatchowej bazy 1852caac6; raport operatora twierdzi "baza 1852caac6". Wzgledem bazy kandydat kasuje caly kod ALLY3/ALLY2 (diplomacy-coalition.ts, shared-war-memory.ts, testy, main.ts, save.ts, wiki) - integracja merge/FF "tak jak jest" cofnelaby kod gry. Wymagane: cherry-pick samych 6 plikow runs/ na 1852caac6 (lub nowszy main) albo rebase.
2. UTRATA DOWODU: pomiar/instrument.patch (obecny w bazie 1852caac6, jest podstawa pomiaru) nie istnieje w drzewie kandydata (skutek zarzutu 1); wynik pomiaru nie jest odtwarzalny z samego kandydata.
3. MAKSIMUM USTAWIEN BEZ READBACKU: operator sam przyznaje, ze nie zweryfikowal diplomacyWarLevel='trudna' ani poziomu trudnosci; stala zasada testowania wymaga maksimum z potwierdzeniem. "Trudny" w raporcie to zalozenie. Posrednio: powod 'poziom' = 0 (poziom dopuszczony przez poziomyTrudnosci, bo check poziomu poprzedza 'lider' w decideCoalition) - to wspiera, ale nie dowodzi, Trudnego.
4. SPRZECZNOSC LICZBY CYWILIZACJI: dispatch/raport mowia "8 cywilizacji", a w coaldbg.jsonl kazdy wiersz ma 13 kandydatow AI (ids 1,4,...,37 co 3) = 14 cywilizacji z graczem. Raport tego nie wyjasnia.
5. NIEKOMPLETNOSC GOAL: zmierzony tylko seed 4242 w warunkach pasywnego gracza (siła gracza 92,5 = remis z AI w t2, potem AI uciekaja do 7000 vs 0). Niewykonane: ziarno 7, scenariusz lidera (krok 3), round-trip zapisu sharedWarMemory/diploCoalition (krok 4), rekordy stanu koalicji i sharedWarMemory per tura (krok 1), readback. Werdykt ZYWA/MARTWA (krok 5) nie wydany - raport sam pisze "NIE ZMIERZONO". "Martwa" wolno stwierdzic co najwyzej dla gracza pasywnego, nie ogolnie; wniosek o bramce 'lider' jest tautologiczny przy tym warunku. Status PASS-WITH-NOTES w raporcie operatora jest zawyzony wobec dispatchu (6 z 7 elementow GOAL niewykonanych).
6. POMINIETY FAKT: od t78 siła gracza = 0 i withPlayer = 0 (t64 spadek 152,5 -> 70) - gracz najprawdopodobniej stracil wojsko/miasta; raport nie opisuje tego, a stosunek 165,8 jest przez to bezwartosciowy (przyznane w UWAGACH, ale nie w metryce).
7. DROBNE: raport "12-17 wojen AI-AI" vs dane max 18 (t94-t98); instrumentacja loguje wiersz tylko gdy prev===null (brak danych dla trwajacej koalicji); harness-coaldbg.patch zawiera absolutna sciezke /home/user/vb-meas-run/coal4242 i nie jest przenosny.
BLOKADY: brak (Evaluator nie powtarzal 41-minutowego przebiegu live; nie dotyczy bramek kodu).
RUNDY: ocena Evaluatora do rundy 2/5
NASTEPNY KROK: Operator r3: najpierw przebazowac commit na 1852caac6 (zarzut 1-2), potem kroki 3-5 i readback; Evaluator nie wydaje werdyktu koncowego.
DEPLOY/PUSH: NIE WYKONANO
UWAGI-DLA-ORKIESTRATORA: NIE integrowac 33a1fd73c merge'em/FF (zarzut 1); jesli integracja - tylko cherry-pick plikow runs/.
