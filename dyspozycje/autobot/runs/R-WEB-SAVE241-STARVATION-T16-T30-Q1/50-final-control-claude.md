# R-WEB-SAVE241-STARVATION-T16-T30-Q1 — Final Control (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-SAVE241-STARVATION-T16-T30-Q1
GOAL: zapis/wczytanie przez menu w turach 16/20/25/30 przy głodującym państwie; raport pokazuje, co zmierzone, a czego nie.
ZMIANY/COMMIT: kandydat 1fd5f27d293cd94bdc3f77655e14df94cf0729fe; `git merge-base --is-ancestor d6752ee5c 1fd5f27d2` = TAK. Diff vs baza: 7 plików, +1921 (gra/tools/save241-starvation-t16-t30.cjs, runs/<ID>/{10,30,*.json,3 PNG}). Allowlista OK; `git diff --name-only d6752ee5c HEAD -- gra/src gra/data` = 0 plików.

## Werdykty zarzutów Evaluatora (obrona PRZYJĘŁA wszystkie 5)
1. Brak odczytu ludności miast i zdrowia: ODDAL (uwaga). Kryterium dispatchu pokryte częściowo; jawnie NIE ZMIERZONO w nagłówku runnera i raporcie. Wymaga osobnego tematu z hakiem odczytu w gra/src.
2. T16 przed głodem (granary 15; komunikat od T17): ODDAL (uwaga). Opisane w nagłówku; głód realny T20/T25/T30 (granary 0). Zweryfikowano w JSON.
3. Hak zapisuje stan (7x grantPlayerGold, setPlayerGranary, spawnAiUnits): ODDAL (uwaga), granica jawnie opisana w nagłówku runnera. Decyzja o akceptacji należy do orkiestratora; zmiany haka dotyczą skarbca, nie żywności, więc teza „koniec tury nie blokowany żywnością” pozostaje wiarygodna.
4. Scenariusz sztuczny (+40 jednostek); T30 inny reżim (humanUnits 3): ODDAL (uwaga). Naturalny głód NIE ZMIERZONO.
5. Drobne (SHA bundla, barbarzyńcy/civTypes/rivers=9, maks. miasta-państwa): ODDAL (uwaga); NIE ZMIERZONO.
Żaden zarzut nie podważa wyniku binarnego -> brak NAPRAW.

## Własna weryfikacja (surowe wyjście)
- result-army40-pass.json: 4 punkty kontrolne, savedAt == loadedState w każdym (T16 granary15/skarb27/units42; T20 0/1419/42; T25 0/183/42; T30 0/1798/3), loadedEqual true x4; pageErrors [], unexpected404 [], outcome PASS.
- node --check runnera: OK.
- tsc --noEmit (npm ci w worktree, TS projektu): 0 błędów (brak wyjścia).
- logic-test 213/213; tech-tree 20/0; research ALL GREEN; unit-replace 21/21; combat sanity passed; unit-power 6/0. (Kod gry niezmieniony względem bazy, więc bramki identyczne z bazą.)
- Poziom maksymalny: Trudny, koszty Wysoki, kultura/dyplomacja trudne (odczytane); barbarzyńcy/civTypes/rivers nie odczytane zwrotnie (rivers=9 przyjęto jako tier High — NIEJEDNOZNACZNE).
- NIE URUCHOMIONO: własnego przebiegu runnera w przeglądarce (nowy build+Chromium); polegam na artefaktach Operatora i niezależnym odtworzeniu przez Evaluatora (wyniki identyczne wg zarzutu 5).

BLOKADY: brak. UWAGI-DLA-ORKIESTRATORA: (a) okno bitwy barbarzyńskiej przysłania Zapisz w otwartym Menu (kandydat błędu UI, Operator uwaga 1; niepotwierdzony); (b) komunikat NNS myląco wymienia spichlerz; (c) temat z hakiem odczytu ludności/zdrowia i wariantem naturalnego głodu; (d) deficyt złota ~-600/turę przy 41 jednostkach blokuje koniec tury (pytanie ABC do właściciela, jeśli gra).
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora (dokumentacja + narzędzie testowe, bez zmian gra/src; deploy N/A).
DEPLOY/PUSH: NIE WYKONANO
