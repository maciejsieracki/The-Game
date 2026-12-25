# 12-obrona-r1 — R-CLAUDE-D5-TESTDATA-GENERATORY-GPU3D-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTDATA-GENERATORY-GPU3D-20261225
GOAL: Nieaktualny plik danych testów 3D czerwieni CI z nazwą pliku i poleceniem, które go odtwarza.
ZMIANY/COMMIT:
- Baza kodu: d7e5be4cdfc5ccc8f23c4272e5aff3453904331f (raport operatora r1). Commit poprawki Obrony r1: HEAD gałęzi `claude-wip/d5-testdata-gen` po tym raporcie (SHA w polu `commit` wyniku).
- Allowlista (zmienione pliki poprawki):
  - `src-tauri/frontend-v2/tools/testdata-gen.test.mjs` (funkcja `skipReason`, linie 152-161: pomijanie `excluded` z powodem z rejestru; usunięta gałąź „excluded” z ciała testu),
  - `src-tauri/frontend-v2/tools/testdata-gen.registry.json` (`webPin` dla `gen-battle-mouse.cjs` i `gen-key-layouts.cjs`; opis `about` i `reads` gen-map3d-input),
  - `dyspozycje/autobot/runs/R-CLAUDE-D5-TESTDATA-GENERATORY-GPU3D-20261225/10-operator-r1.md` (dopisana linia RUNDY),
  - `dyspozycje/autobot/runs/R-CLAUDE-D5-TESTDATA-GENERATORY-GPU3D-20261225/12-obrona-r1.md` (ten raport).
- Nie zmieniano: `.github/workflows/frontend-v2.yml` (patrz wyjątek w BLOKADY), żadnego generatora ani JSON-a w `src-tauri/src/gpu3d/` (mutacja gen-battle-mouse.cjs cofnięta kopią, `cmp` zgodne), `src-tauri/frontend-v2/public/`, `gra/`, `package.json`, `package-lock.json`, `tools/bramki-przed-push.map.json`.
- Niezatwierdzony w tym commicie, nieśledzony plik: `11-evaluator-r1.md` (nie dodawany do commita).
- Commit: `git -c user.name=Claude -c user.email=noreply@anthropic.com commit`; `git add` tylko wymienionych plików.

TESTY:
- Przed poprawką (Evaluator R1, te same pliki): default 10 pass / 2 skip; zewnętrzny 12 pass / 0 skip.
- Po poprawce, tryb domyślny (`node --test tools/testdata-gen.test.mjs`, bez zmiennych): 12 testów: 9 pass, 3 skip, 0 fail, real 1,20 s, user 1,27 s. Skip: battle-bars (three), mouse-buttons (Chromium), battle-panels (excluded, z powodem z rejestru).
- Po poprawce, tryb zewnętrzny (`CIV_TESTDATA_EXTERNAL=1`, `CIV_THREE_DIR` = three@0.169.0 z katalogu scratch, `PLAYWRIGHT_DIR` = playwright@1.61.0 z katalogu scratch, `CHROMIUM=/usr/bin/google-chrome`): 12 testów: 11 pass, 1 skip (battle-panels), 0 fail, real 28,18 s, user 7,13 s, sys 1,65 s. Uwaga: Playwright 1.61.0, nie 1.63 jak w pomiarze operatora (w scratchu nie było 1.63).
- Mutacja tripwire (webPin): w `gen-battle-mouse.cjs` zamieniono `07d2fbd72` na `07d2fbd00`; test `registry: a generator that fetches a web pin...` czerwony: `gen-battle-mouse.cjs: does not use the pin 07d2fbd72 of repin-r4-07d2fbd7`. Plik przywrócony z kopii, `cmp` zgodne, `git status` nie pokazuje zmiany generatora.
- Root `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 356 pass, 0 fail.
- `node tools/i18n/check-new-code-en.mjs --base 525a321574d84f10c7cab20baa1c4208eae16d1f`: 0 trafień, mode=error.
- `git diff --check`: kod 0. `JSON.parse` rejestru: ok.
- Nie uruchamiano cargo (nie było potrzebne; nie tworzono `.target`).

BLOKADY:
1. WYJĄTEK ALLOWLISTY (zarzut 1): `.github/workflows/frontend-v2.yml:204` (`"three@0.169.0"` dopisane do istniejącego `npm install` kroku pw-tool) i `:218-225` (nowy krok „Generatory danych testow gpu3d (three, Chromium)”, `CIV_TESTDATA_EXTERNAL=1`, `CIV_THREE_DIR`, `PLAYWRIGHT_DIR`, `run: node --test tools/testdata-gen.test.mjs`).
   - Powód wyjątku: dispatch wymaga D4 (generatory działają w CI w istniejącym jobie `frontend-v2`), a dwa generatory (battle-bars: three; mouse-buttons: Chromium) nie mogą działać w zwykłym kroku „Testy frontend-v2” bez `CIV_TESTDATA_EXTERNAL=1` (skip w `testdata-gen.test.mjs:153-155`). Bez zmiany workflow te dwa generatory nie biegną w CI nigdzie. Literalny warunek allowlisty („tylko gdy test nie wchodzi do CI sam”) nie jest spełniony, bo test wchodzi sam tylko w części node.
   - Zakres zmiany jest najmniejszy możliwy przy D4: jedna dopisana paczka do istniejącej linii instalacji i jeden krok uruchamiający ten sam plik z trzema zmiennymi.
   - Decyzja: Final Control akceptuje ten wyjątek albo zawęża zmianę. Do czasu decyzji nie wchodzić do integracji.
2. LUKA: `battle-panels` (mode `excluded`) nie jest porównywany przez node. Wejściem jest storms.json z testu cargo `the_panels_show_what_the_web_counts` (`siege_tests.rs`, `CIV_BATTLE_PANELS_WRITE`). Edycja `gen-battle-panels.cjs` nie czerwieni żadnego testu node. Test cargo porównuje zapisany JSON z silnikiem, nie uruchamia generatora. Test raportuje to jako SKIP z powodem z rejestru, a nie jako zaliczony.
3. LUKA: kopie kodu webu w generatorach `gen-battle-mouse.cjs` (klasa Web, stałe pan/zoom), `gen-key-layouts.cjs` (stałe z camera.ts i battleScene.ts) nie są porównywane bajt po bajcie z pinem `07d2fbd72`. Strażnik to tylko tripwire: zmiana wiersza `repin-r4-07d2fbd7` w `web-pins.tsv` czerwieni test rejestru, więc kopie trzeba sprawdzić ręcznie. Zmiana webu bez repinu nie wpływa na kopie, bo SHA jest niezmienne.
4. LUKA: `battle-city-keys` czyta ręczny `city-panel.json`. Zgodność z grą sprawdza tylko Rust (`map_click.rs`), jak w raporcie operatora.
5. Generatory three i Chromium w zwykłym biegu node są pomijane (`# SKIP`). Lokalna bramka `testdata-gen-testy` bez `CIV_TESTDATA_EXTERNAL=1` ich nie uruchamia.
6. Atrybucja commitu: dispatch podaje `Co-Authored-By: Claude <noreply@anthropic.com>`, reguła systemowa wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Użyto linii z reguły systemowej. Linia `Claude-Session` jest taka sama.
7. Dispatch mówi „siedem generatorów”; w repo jest osiem (bez zmiany, zgodnie z raportem operatora).
8. Pomiar zewnętrzny na Playwright 1.61.0 (patrz TESTY); czasy porównywane tylko w tych samych warunkach z tym samym biegiem.

RUNDY: 1/5 (Obrona r1 = poprawka rundy 1). Ostatni werdykt: PASS-WITH-NOTES (Evaluator R1, `11-evaluator-r1.md`). Po tej poprawce wymagana ponowna ocena Evaluatora.

ODPOWIEDZI NA ZARZUTY EVALUATORA R1:
1. PRZYJMUJĘ — literalny warunek allowlisty nie jest spełniony, więc zapisano wyjątek z powodem w BLOKADY pkt 1 (workflow `:204`, `:218-225`). Zawężenie nie zachowuje D4, więc zmiana w workflow zostaje do decyzji Final Control. Dowód: `frontend-v2.yml:204` (`three@0.169.0`), `:218-225` (krok), `testdata-gen.test.mjs:153-155` (skip bez zmiennych).
2. PRZYJMUJĘ — poprawka: `testdata-gen.test.mjs:152-161`. `skipReason` zwraca dla `excluded` tekst „not run here, its input comes from a cargo test: <reason z rejestru>”, a ciało testu nie ma już gałęzi „return po existsSync”. Dowód z wytworu: `node --test tools/testdata-gen.test.mjs` daje `ok 7 - gen-battle-panels.cjs -> battle-panels.json ... # SKIP not run here, its input comes from a cargo test: ...`. Luka zapisana w BLOKADY pkt 2. Istnienie pliku `battle-panels.json` i jego wpis w rejestrze pilnują testy rejestru nr 1 i 2 (`testdata-gen.test.mjs:94-135`).
3. PRZYJMUJĘ z uzupełnieniem (część o dpr: ODRZUCAM).
   - Zakres: dodano `webPin: "repin-r4-07d2fbd7"` do `gen-battle-mouse.cjs` i `gen-key-layouts.cjs` w `testdata-gen.registry.json` (wiersze 37 i 62). Test rejestru nr 3 wymaga, by kod generatora zawierał SHA wiersza, więc repin czerwieni test. Mutacja potwierdziła to (patrz TESTY). Luka zapisana w BLOKADY pkt 3. Wyjaśniono też opis `about` (wiersz 3) i `reads` w rejestrze.
   - Weryfikacja kopii przy pinie `07d2fbd72` (`git show`, zgodność): `TILE_S = 1.0` (battleScene.ts:755); `camDist = playSpan * 0.92` (:3440); `camDistMin = max(2, playSpan*0.07)` (:3442); `camDistMax = fieldSpan*1.65` (:3443); zoom `exp(deltaY*0.0012)` (:10797); ease `*0.18` (:10788); margines clamp `camDist*0.28` (:10837); pan `camDist*1.2/h` i `stepPx = 14` (:10857-10858; drugi wariant w :12286). Stałe z generatora są zgodne z tym pinem.
   - Część dotycząca dpr: ODRZUCAM. `gen-map3d-input.cjs:12` (`const dpr = 1.5;`) i `:58` (`m.toWindowInput(t, e, dpr)`) to parametr wejścia, nie kopia wartości z webu. Funkcja `toWindowInput(type, e, dpr)` jest w `frontend-v2/public/map3d/input.js:100`. Web czyta `window.devicePixelRatio` w `battleScene.ts:3414` (wartość runtime, nie stała). Dlatego `gen-map3d-input` nie dostał `webPin`. Rejestr opisuje to w `reads` (wiersz 88).
4. PRZYJMUJĘ — dopisano linię `RUNDY: 1/5; ostatni werdykt: PASS-WITH-NOTES (Evaluator R1, 11-evaluator-r1.md); ...` w `10-operator-r1.md:117`. Dowód: `grep -n "^RUNDY" 10-operator-r1.md` zwraca linię 117.
5. ODRZUCAM — dowód: krok `:225` uruchamia cały plik, a nie wybrane generatory. Koszt powtórki to około 1,4 s (pomiar operatora, „krok node około 1,4 s”) przy kroku zewnętrznym około 28 s. Zawężenie przez `--test-name-pattern` wpisałoby do workflow nazwy dwóch generatorów i po dodaniu nowego generatora three/browser cicho wyłączyłoby go z CI. Ta cena jest większa niż 1,4 s. Zmiana pozostaje opcjonalna, do decyzji Final Control.

NASTĘPNY KROK: Evaluator R2 (ponowna ocena commita poprawki: test, rejestr, raporty), następnie Final Control: decyzja o wyjątku allowlisty workflow (BLOKADY pkt 1) i o lukach zakresu (pkt 2-4). Bez integracji, deployu i pusha przed decyzją Final Control.
DEPLOY/PUSH: NIE WYKONANO
