# R-WEB-TEST-BATTLE-DEFEAT-SURVIVOR-SEED1-ASSERTION-UPDATE-Q1 — obrona Operatora (runda 2)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME-TEST (zmiana tylko testu; zero zmian w gra/src)
TEMAT: R-WEB-TEST-BATTLE-DEFEAT-SURVIVOR-SEED1-ASSERTION-UPDATE-Q1
GOAL: test zielony na bazie i nadal wykrywa regresję (mutacja) na ziarnie 1.
ZMIANY/COMMIT: gra/tools/battle-defeat-survivor-retreat-browser-test.cjs (jedyny plik zmieniony w obronie). Commit: czubek gałęzi obrony (SHA w polu sha raportu wywołania).

## Odpowiedzi na zarzuty Evaluatora (c4be1786f)

1. Nieaktualne komentarze w nagłówku testu — PRZYJMUJĘ.
   Komentarz "ziarno 1 -> 1 ocalaly" był sprzeczny z aktualnym wynikiem 0 ocalalych. Przepisane: ziarno 1 daje 0 ocalalych na bazie d12fdc95e (bez regresji), a asercja "ocalali > 0" zostaje ostra dla instant/cap i dla pozostałych ziaren pola (6/10 ziaren ma >=1 ocalalego, pomiar r3).

2. Krucha asercja `loserSurvivorsExported === 0` na ziarnie 1 — PRZYJMUJĘ.
   Dowód, że sztywne `===0` jest kruche: ta sama asercja była jedynym warunkiem na ziarnie 1, więc każda zmiana dająca jednego ocalałego czerwieniłaby test bez regresji. Zmieniono gałąź `c.zeroSurvOk` na asercję spójności (identyczną z gałęzią `survAgg`):
   `loserOnMap === loserSurvivorsExported && loserDeadStillOnMap === 0 && loserRetreatDistances.every(d => d === 2)`.
   Zero ocalałych nadal przechodzi (0 === 0). Nie osłabiono asercji dla innych ziaren (2..10 i pozostałe przypadki bez zmian).

3. Mutacja w post-battle-map.ts zamiast battleScene.ts — PRZYJMUJĘ (informacyjnie).
   Potwierdzono: logika usuwania/odwrotu przegranego jest w gra/src/game/post-battle-map.ts. Mutacja wykonana tam (patrz TESTY).

## TESTY (surowe wyniki)

Przygotowanie: `npm ci` w gra/ (71 pakietów; zależności nie były zainstalowane w worktree, node_modules poza repo, nie commitowane). Chromium: CHROMIUM_PATH=/usr/bin/google-chrome, HOTSEAT_CHROME_PATH=/usr/bin/google-chrome.

- Po zmianie (test zmieniony, kod gry bez zmian): `node tools/battle-defeat-survivor-retreat-browser-test.cjs` → BROWSER PASS. Wszystkie 14 przypadków: timedOut=false, errors=[]. Ziarno 1 (pierwszy przypadek field/skip): winner=obronca, atkOnMap=0, zachowana spójność. DIAG: bitew z ocalałym przegranego na ziarnach 1..10 = 4/10 (diagnostyka, nie bramka).
- Mutacja (kopia pliku post-battle-map.ts, linia 648 `applyManualSurvivors(input);` zakomentowana): `node tools/battle-defeat-survivor-retreat-browser-test.cjs` → BROWSER FAIL 12. Zaczerwienił się m.in. `field/skip seed 1` (FAIL case { seed: 1, zeroSurvOk: true }) — nowa asercja nadal wykrywa mutację na ziarnie 1. Pozostałe czerwone: seed 2..10, siege/skip, instant (jak w mutacji poprzedniej rundy).
- Plik gra/src/game/post-battle-map.ts przywrócony z kopii; sprawdzone `cmp` (identyczny z wersją z commita). Brak `git checkout` użytego do przywracania.
- tsc --noEmit i logic-test: NIE ZMIERZONO w tej rundzie (zmiana dotyczy wyłącznie pliku testu przeglądarkowego .cjs, nie modułów TS).

## BLOKADY
brak (poza NIE ZMIERZONO wyżej).

## RUNDY
2/5 (obrona po FC z zarzutami). Ostatni werdykt: Evaluator zarzuty 1–3 (nie blokujące).

## UWAGI-DLA-ORKIESTRATORA
- Brak node_modules w worktree przed `npm ci` — przy kolejnych rundach tego tematu wymagane ponowne `npm ci` w gra/.
- Komunikat z pierwszego "ostrzeżenia" Vite CJS API jest nieszkodliwy (deprecation).

## NASTĘPNY KROK
Evaluator: ponowna weryfikacja commita obrony (diff tylko w gra/tools/battle-defeat-survivor-retreat-browser-test.cjs + ten raport), potem Final Control.

DEPLOY/PUSH: NIE WYKONANO
