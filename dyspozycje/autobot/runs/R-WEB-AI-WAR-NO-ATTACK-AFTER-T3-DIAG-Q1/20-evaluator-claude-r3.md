# R-WEB-AI-WAR-NO-ATTACK-AFTER-T3-DIAG-Q1 — Evaluator (Claude, Sonnet), runda 3/5

STATUS: FAIL
DOMAIN: GAME (diagnoza)
TEMAT: R-WEB-AI-WAR-NO-ATTACK-AFTER-T3-DIAG-Q1
GOAL: rozstrzygnąć (błąd AI / artefakt / zamierzone), czy AI nie przejmuje pustej stolicy gracza.
ZMIANY-COMMIT: oceniany kandydat 17f5f6be5 (baza a88a3be396a112362eef507d0f638e57a2da8e5b). Allowlista: `git diff --name-only` = runs/<ID>/10-operator-claude-r3.md, runs/<ID>/data/r3-*.json (3), gra/tools/ai-war-noattack-diag-live.cjs, gra/tools/ai-war-noattack-r3-patch-bundle.cjs — wszystko w allowliście. Zero zmian gra/src, gra/data (diff --stat pusty). Brak osłabionych testów (brak zmian testów).

TESTY (odtworzone samodzielnie na 17f5f6be5, npm ci --ignore-scripts w gra/):
- tsc --noEmit: exit 0
- logic-test: 213/213; tech-tree-test: 20 pass 0 fail; research-test: 33/33; unit-replace-test: 21/21; combat-test: 6/6; unit-power-test: 6 pass 0 fail; ai-test: 297 passed 0 failed.
- Bramki zielone trywialnie (kod gry = baza). Własna mutacja dla testów dowodowych: NIE DOTYCZY — kandydat nie zawiera żadnego testu ani naprawy (test ai-city-capture-in-place-test.cjs i poprawka 07cd17e72 zostały wycofane, nie ma ich w tipie).
- Pomiaru na żywo (Chromium) NIE powtarzałem; ocena danych z JSON-ów w repo (r3-scen-4242-base.json, r3-scen-777-base.json).

ZARZUTY
1. Kryterium binarne niespełnione: brak werdyktu błąd/zamierzone (raport sam: "Częściowy, bez rozstrzygnięcia binarnego", STATUS BLOCK). Miejsce: 10-operator-claude-r3.md §(3). Dowód: sekcja NIEROZSTRZYGNIĘTE — przyczyna nieemitowania rozkazu move+targetCityId w gałęzi planisty (4242 T5, dystans 1, puste miasto, wojna) niewskazana.
2. Brak pomiaru KONTROLI "gracz wchodzący w puste miasto AI" wymaganej dispatchem r3 pkt (2) (raport: "NIE ZMIERZONO"); parytet gracz/AI wnioskowany wyłącznie z kodu (main.ts:16572/50128/50644), nie z pomiaru.
3. Tabela "pusta stolica" dla 4242 oparta na JEDNYM przebiegu bazowym kończącym się na T9 (r3-scen-4242-base.json: ostatni wiersz T9 bez snapshotu; T10–T12 brak), a dla 777 na skończonej grze (T6 gameOver). Dispatch r1/r2 wymagał T3–T12 dla dwóch ziaren; nadal niepokryte. Kontrola naturalna (≥20 tur) nie została powtórzona w r3 (opiera się wyłącznie na r2: brak wojny, 0 ataków — kontrola nie odróżnia błędu AI od braku wojny).
4. Niespójność w raporcie operatora: tabela podaje, że w T5 jednostka AI jest "między zrzutem a fazą AI" wyrzucona z heksu miasta na (61,38), ale z danych nie wynika mechanizm tego przesunięcia (kto/co ją przesuwa); w r3-scen-4242-base.json w T5 aiCmds ma 28 wpisów, execLog 27 — raport nie wskazuje, które z nich dotyczą jednostek przy stolicy, a opis "planista wydaje move bez targetCityId" nie jest poparty wskazaniem gałęzi w ai.ts (przyznane w BLOKADY).
5. Raport twierdzi "Zero zmian ... Brak commita zmieniającego kod gry w tipie", ale ostatnie liczby bramek ("kod z naprawą próbną na dysku w chwili uruchomienia") dotyczą kodu WYCOFANEGO, nie kandydata; jako dowód są niewiążące (poglądowe, sam przyznaje). Odtworzone przeze mnie bramki na faktycznym tipie są zielone, więc to uwaga formalna, nie regresja.
6. Instrumentacja (ai-war-noattack-r3-patch-bundle.cjs) łata bundle esbuildem poza repo-owym buildem vite (dispatch: "bundle buduj skryptem z repo ... vite build"); raport: "esbuild, katalog w scratchpadzie" przez test-hook-setcitylimit-live-bundle.cjs. Zgodność z dispatchem r2 wątpliwa (nieistotna dla wyniku, odnotowana).
7. Poziom maksymalny: raport przyznaje, że mapa "Mała"/9 rywali NIE zmierzona jako maksimum; ustawienie przyjęte "jak w r2" bez nowego potwierdzenia generals-max-level.cjs w raporcie.

Pozytywne (nie są zarzutami): narzędzia i dane są zacommitowane; haki tylko-odczytowe (patch każdy wzorzec dokładnie raz); zakres ograniczony do allowlisty; ustalenia (a)–(b) o dystansie 1 vs 0 spójne z danymi (777: capLog applyCapture w T5/T6, meCities 0, gameOver; 4242: capOwner 0 przez T4–T8, brak capLog).

NASTĘPNY KROK: runda 4 — instrumentacja gałęzi planisty w ai.ts (lub test jednostkowy decideAITurn stanu 4242 T5) i werdykt; dopełnić kontrolę gracz→puste miasto AI.
DEPLOY/PUSH: NIE WYKONANO
