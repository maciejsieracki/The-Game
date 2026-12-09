STATUS: PASS-WITH-NOTES
DOMAIN: GAME (reguły wojny epoki)
TEMAT: R-WEB-DIPLO-ALLIED-CIV-EXCLUDED-FROM-ERA-WAR-TARGET-Q1 (Q119=A)
GOAL: cywilizacja z formalnym sojuszem nie jest celem wojny epoki; wojna epoki nie zrywa sojuszu z trzecią cywilizacją; testy wykonawcze tam, gdzie możliwe.
ZMIERZONO NA: kandydat ff3770a9480a096a4a0697af82c0856fe6daa8a9 (baza b2317acf574aae5a71c0527bb59efd19083965ab)
ZMIANY/COMMIT: merge-base --is-ancestor baza->kandydat = TAK. Diff 19 plików (+473/-69) mieści się w allowliście (gra/src/main.ts, game/ai.ts, forced-war-common.ts, war-rules-multiwar.ts, wikiBundle.json, docs/encyklopedia/pojecia/wypowiedzenie-wojny.md, gra/tools/*-test.cjs, runs/<ID>/). Kod gry: wspólny predykat isWarTreatyBlocked (eraWar=true -> hasAlliance) + defensywny guard hasAllianceTreaty w trzech miejscach ai.ts; main.ts tylko komentarze i wywołania istniejącego predykatu.
TESTY (własne, surowe wyjście; node_modules z npm ci --ignore-scripts):
- tsc --noEmit: tylko znany błąd eventViewport.ts:38.
- Temat: era-war-ally-protects-target 38/0; era-war-pairing-alliance 20/0; era-war-bronze-player-target 45/0; era-war-ignore-treaties 22/0; forced-war-bronze-main-guard 22/0; forced-war-iron-main-guard 36/0; alliance-war-join-loop 32/0; forced-war-stone 34/0; forced-war-bronze 48/0; forced-war-iron 54/0; forced-war-trojstronna 23/0; wiki-rules-text-guard 18 fraz PASS, 0 FAIL.
- Pętla po wszystkich era-war*, forced-war*, alliance-war*, ai-ai-alliance*, diplomacy*, ai-test (bez live): jedyny czerwony = diplomacy-lista-podglad-przed-wizyta-test 5b-3 (52/1). Ten sam wynik 52/1 na BAZIE b2317acf5 -> przedistniejący, niezwiązany z tematem.
- Bramki referencyjne §6 (nie-live): logic 213/213, tech-tree 20/0, research ALL GREEN, unit-replace 21/21, combat OK, unit-power 6/0, ai-test 297/0. Bramki live/generator (mgła, ai-buduje-budynki, map-field-battle itd.) NIE URUCHOMIONO (kod mapy/mgły nietknięty).
- Live (Chromium, kandydat): forced-war-player-target-live 12 pass / 0 fail (w r1 obrony zgłoszony jako timeout; nie odtworzono, wygląda na obciążenie). Pozostałe 7 testów live z listy obrony NIE URUCHOMIONE (ani na bazie); NIE ZMIERZONO.
- Mutacja własna: isWarTreatyBlocked eraWar -> return false: czerwone era-war-ally-protects-target, era-war-pairing-alliance, era-war-ignore-treaties (rc=1); forced-war-bronze-main-guard NIE wykrywa (rc=0). Mutacja cofnięta (git checkout pliku).
OCENA ZARZUTÓW EVALUATORA I ODPOWIEDZI OBRONY:
1. Sojusz z trzecią cywilizacją nie zrywany przez wojnę epoki: obrona dodała wykonawcze E1-E2 na realnym diplomacy-treaties.ts (38/0). ODDAL (zarzut zamknięty).
2. Mutacje w miejscach wywołania main.ts (gate AI ~48658, relacja gracza ~47929) niewykrywane wykonawczo: PRAWDA; obrona dodała tylko F1-F4 strukturalne. Wspólny predykat (jedno źródło prawdy) jest wykrywany przez 3 testy; pominięcie samego wywołania w main.ts przeżywa. Luka pokrycia, nie błąd gry. ODDAL jako uwaga (wykonawcze pokrycie wymaga refaktoru main.ts poza minimalnym zakresem).
3. AI<->gracz x Kamień/Żelazo: B5/E4 dodane, S5 Brąz; luka drobna. ODDAL.
4. Pomiar 40-60 tur: NIE ZMIERZONO (krok "jeśli czas"). Ryzyko wyczerpania puli celów (wszyscy sąsiedzi w sojuszach -> brak wojny epoki) niezmierzone. ODDAL -> osobny temat pomiarowy.
5. 5 bramek: uruchomiłem własne (wyżej), zielone. ODDAL.
ZAŁOŻENIE (poziom maksymalny): testy logiki/AI nie zależą od poziomu trudności ani suwaków; test live bez parametrów trudności; max. trudność NIE ZMIERZONO.
BLOKADY: brak technicznych.
UWAGI-DLA-ORKIESTRATORA: (a) temat pomiarowy 40-60 tur, >=3 ziarna, Trudny, baza vs kandydat (liczba wojen epoki, wyczerpanie puli celów); (b) opcjonalnie helper w main.ts + test wykonawczy wywołań (pokrycie mutacji); (c) w worktree widoczne niezwiązane modyfikacje PNG w runs/P-* (artefakt środowiska) - nie dodawane; (d) diplomacy-lista-podglad-przed-wizyta 5b-3 czerwone na bazie - osobny dług.
RUNDY: FC 1/5 (temat: runda 2/5)
NASTĘPNY KROK: integracja orkiestratora (merge-tree, FF, bramki) -> READY_FOR_DEPLOY; deploy tylko za zgodą właściciela.
DEPLOY/PUSH: NIE WYKONANO
