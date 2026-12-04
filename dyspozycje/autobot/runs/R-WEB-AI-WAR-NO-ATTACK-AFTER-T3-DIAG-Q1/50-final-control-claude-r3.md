# R-WEB-AI-WAR-NO-ATTACK-AFTER-T3-DIAG-Q1 — Final Control, runda 3/5

STATUS: FAIL
DOMAIN: GAME (diagnoza)
TEMAT: R-WEB-AI-WAR-NO-ATTACK-AFTER-T3-DIAG-Q1
GOAL: rozstrzygnąć binarnie: błąd gry (AI nie przejmuje pustej stolicy gracza) czy zamierzone.
ZMIANY/COMMIT: kandydat 0381db0230ab62d559a94945d6c97ee549f9a51d; baza a88a3be39 jest jego przodkiem (merge-base --is-ancestor: tak). Diff: 7 plików (raporty, 3 pliki danych JSON, gra/tools/ai-war-noattack-*.cjs); zero zmian gra/src i gra/data. Allowlista zachowana.
TESTY (własne, na tipie, surowe wyniki): tsc --noEmit exit 0; logic-test 213/213; tech-tree-test 20 pass 0 fail; research-test 33/33; unit-replace-test 21/21; combat-test 6/6; unit-power-test 6 pass 0 fail; ai-test 297 passed 0 failed. (Do zarzutu 5: bramki operatora dotyczyły stanu z próbną naprawą; moje na faktycznym tipie są zielone.)

## Ocena zarzutów (NAPRAW = powód FAIL, ODDAL = uwaga)
1. Brak werdyktu binarnego, przyczyna nieemitowania rozkazu (4242 T5) niewskazana: NAPRAW. Kryterium binarne dispatchu r3 niespełnione; raport operatora sam jest BLOCK.
2. Brak kontroli „gracz wchodzący w puste miasto AI”: NAPRAW (wymagane dispatchem r3 pkt 2; parytet tylko z lektury kodu).
3. Pokrycie tur (4242 do T9, 777 gameOver T6, brak kontroli naturalnej r3): ODDAL. 777 kończy się gameOver z natury scenariusza, kontrola naturalna z r2 pozostaje w mocy; luka T10-T12 do uzupełnienia razem z NAPRAW 1.
4. Mechanizm przesunięcia jednostki z heksu stolicy i brak wskazanej gałęzi ai.ts emitującej move bez targetCityId: NAPRAW (rdzeń diagnozy; wymaga instrumentacji ai.ts lub testu jednostkowego decideAITurn ze stanem 4242 T5).
5. Bramki operatora na stanie z próbną naprawą: ODDAL (moje bramki na tipie zielone).
6. Bundle esbuild zamiast vite build: ODDAL jako uwaga procesowa; wpływ niezmierzony.
7. Poziom maksymalny niepotwierdzony (mapa/rywale): ODDAL jako uwaga; jawnie opisać w r4.

## Werdykt
FAIL: kryterium binarne (werdykt błąd/zamierzone z dowodem) niespełnione; diagnoza częściowa, uczciwie zaraportowana jako BLOCK. Ustalenia zmierzone: w 4242 jednostka AI jest już na dystansie 1 w chwili decyzji, więc hipoteza dystansu 0 odpada; w 777 ścieżka przejęcia pustego miasta działa, gdy planista wyda move z targetCityId; reguła „atak polowy nie przejmuje miasta" jest zamierzona. Nie integrować (brak zmian kodu gry); dane i narzędzia zachować w refs/keep.
BLOKADY: przyczyna braku rozkazu przejęcia w 4242 T5 (ai.ts gałąź 4b 4736-4750, engageableEnemyCities, applyWarAllInCapitalToCommands); kontrola gracz -> puste miasto AI.
RUNDY: 3/5 (po FC). Następna: r4, ten sam ID (Sonnet uzasadniony; tani wariant: test jednostkowy decideAITurn odtwarzający stan 4242 T5, bez bundla).
NASTĘPNY KROK: r4.
UWAGI-DLA-ORKIESTRATORA: worktree wymaga `npm ci` w gra/ (2 s) przed bramkami.
DEPLOY/PUSH: NIE WYKONANO
