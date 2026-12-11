STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-INTEG-LAKES-ON-RIVERS-FALA992-Q1
GOAL: niezalezna ocena kandydata ee3aa8271 (merge a22c45d98 = main 118dbc683 + LAKES5 25d8c2cd3 + odswiezone wzorce hash-identity).
ZMIANY-COMMIT: ocena kandydata ee3aa8271; commit tylko tego raportu. Kandydat: rodzice ee3aa8271 = a22c45d98; a22c45d98 = (118dbc683, 25d8c2cd3); oba przodkowie sprawdzeni. Poza kandydatem: ee3aa8271 dotyka tylko map-gen-hash-identity-test.cjs + runs/<ID>/ (allowlista OK); reszta rozniczki to pliki LAKES5 (0 konfliktow).
TESTY (wlasne, w worktree na ee3aa8271, npm ci --ignore-scripts):
- tsc --noEmit exit 0
- logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6
- map-lakes-no-ships 40/0; naval-water-access-gate 40/0; water-access-port-vs-mill ALL PASS; freshwater-access 37/0; river-sea-buffer 9/0; fishing-boats-666 26/0; trade-sea-bonus-requires-port 30/0; barbarians 213/0; map-field-battle 24/0
- map-lakes-end-test: 22 PASS / 3 FAIL, exit 1 (rzeki: 3287 vs baza 2844; 497 vs 704; f43965fd vs 2cefeb92)
- map-gen-hash-identity-test: PASS 20/20 (wlasny przebieg)
- world-density-test: main 118dbc683 = 30 pass/1 fail (rzeki sum low=1066 med=1324 high=1341); kandydat = identycznie (ta sama czerwien)
- vite build --outDir /home/user/vb-evall-out: exit 0
WLASNA WERYFIKACJA HASH-IDENTITY: na osobnym worktree main 118dbc683 zrobilem --capture; porownanie z REF_HASHES kandydata: 8 konfiguracji identycznych z main (kontynenty-Maly x2, kontynenty-Std rzNormalnie/rzDuzo-s42/wdLow/wdHigh, ziemia-Maly x2) = zgodne z tabela Operatora (0 zmian); 12 roznych = zgodne z tabela (konfiguracje z >0 zmienionych heksow). Dodatkowo heks po heksie main vs kandydat dla pangea-Maly-rzNormalnie (13), pangea-Maly-rzDuzo (16), ziemia-Std-rzDuzo (4): kazda zmiana = teren->morze, rzeki/nakladka/wioska bez zmian (13/13, 16/16, 4/4 zgodne z tabela). Rzeki main = kandydat (3287/497/f43965fd).
MUTACJA WLASNA: freshwater.ts isOpenSeaHex -> `return true` (jezioro = morze otwarte): map-lakes-no-ships-test czerwony (5+ FAIL: m.in. „jezioro NIE jest morzem otwartym”, „miasto nad jeziorem NIE jest nadmorskie”, obozy morskie na jeziorze); naval-water-access-gate (pinuje zrodlo przez delegacje) pozostaje 40/0 — nie wykrywa tej mutacji, ale wykrywa ja no-ships-test. Zmiana cofnieta (git checkout).
ZARZUTY:
1. map-lakes-end-test.cjs (gra/tools, linia 40: BASE_RIVER = 2844/704/2cefeb92, asercje l.358-360) jest CZERWONY w kandydacie (22/3). Stala to stan sprzed FALI 992; rzeki main 118dbc683 i wyniku scalenia = 3287/497/f43965fd (zmierzone przeze mnie), a wiec test nie broni jezior, tylko przestarzalej stalej. Kandydat zostawia w repo nowo wprowadzony czerwony test (plik z LAKES5, nie istnial na main) — kryterium dispatchu „komplet zielony poza world-density” niespelnione. Operator sam zglosil BLOCK i nie poprawil (poza allowlista). Naprawa = aktualizacja BASE_RIVER do 3287/497/f43965fd (+ komentarz) po decyzji orkiestratora o rozszerzeniu allowlisty; bez tego nie integrowac.
2. (uwaga, nie blokuje samodzielnie) naval-water-access-gate-test nie wykrywa mutacji isOpenSeaHex->true (tylko piny zrodlowe); pokrycie behawioralne dostarcza map-lakes-no-ships-test — OK, ale ten drugi jest jedyna siatka.
BLOKADY: zarzut 1.
RUNDY: ocena Evaluatora do rundy 1/5
NASTEPNY KROK: runda 2 Operatora: tylko aktualizacja BASE_RIVER w gra/tools/map-lakes-end-test.cjs (nie wiaze logiki gry) + powtorka map-lakes-end-test (oczekiwane 25/0) i tsc; reszta bramek zielona, nie wymaga zmian. Werdyktu koncowego nie wydaje.
DEPLOY-PUSH: NIE WYKONANO
