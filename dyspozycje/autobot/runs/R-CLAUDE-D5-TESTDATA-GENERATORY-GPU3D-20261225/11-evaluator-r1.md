# 11-evaluator-r1 — R-CLAUDE-D5-TESTDATA-GENERATORY-GPU3D-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTDATA-GENERATORY-GPU3D-20261225
GOAL: Nieaktualny plik danych testów 3D czerwieni CI z nazwą pliku i poleceniem, które go odtwarza.
ZMIANY/COMMIT: oceniany commit d7e5be4cdfc5ccc8f23c4272e5aff3453904331f (gałąź claude-wip/d5-testdata-gen), baza 525a321574d84f10c7cab20baa1c4208eae16d1f. Zmienione pliki względem bazy (6):
- `src-tauri/frontend-v2/tools/testdata-gen.test.mjs` (nowy, 175 linii): allowlista tak (katalog tools/).
- `src-tauri/frontend-v2/tools/testdata-gen.registry.json` (nowy): allowlista tak (katalog tools/).
- `tools/bramki-przed-push.map.json` (+17 linii, bramka `testdata-gen-testy`, reguła wzorców, wpis w `lokalne` frontend-v2.yml): allowlista tak. Test `tools/bramki-przed-push.test.mjs` nie zmieniony.
- `.github/workflows/frontend-v2.yml` (14 linii): allowlista warunkowa, patrz ustalenie 1.
- `dyspozycje/autobot/runs/R-CLAUDE-D5-TESTDATA-GENERATORY-GPU3D-20261225/00-dispatch.md` i `10-operator-r1.md` (katalog runu): allowlista tak.
- Brak zmian w `src-tauri/src/gpu3d/` (także generatorów i JSON-ów), `src-tauri/frontend-v2/public/`, `gra/`, `package.json`, `package-lock.json`. Brak zmian w kodzie w tej rundzie (Evaluator nie modyfikuje kodu; mutacje cofnięte, `cmp` potwierdzone).
- Commity: e13699af0 (dispatch, orkiestrator), 883ded8fb (kod i testy), d7e5be4cd (raport operatora). Trailery Co-Authored-By i Claude-Session zgodne z regułą systemową.

TESTY (wykonane przez Evaluatora we własnym worktree `/tmp/claude-0/s/978716030049/scratchpad/eval-ENERATORY-GPU3D-20261225-r1` na d7e5be4cd, po `npm ci` w src-tauri/frontend-v2; worktree usunięty na końcu):
- `node --test tools/testdata-gen.test.mjs`, bez zmiennych: 10 pass, 2 skip (battle-bars, mouse-buttons), 2,1 s real.
- To samo z CIV_TESTDATA_EXTERNAL=1, CIV_THREE_DIR = three@0.169.0 i PLAYWRIGHT_DIR = playwright@1.63.0 (instalacja w katalogu scratch poza repo), CHROMIUM=/usr/bin/google-chrome (Chrome 159): 12 pass, 0 skip, 31,4 s real, 8,2 s user.
- Odtwarzanie bajt w bajt (D2): battle-bars, battle-city-keys, battle-mouse, map-drag, key-layouts, map3d-input, mouse-buttons (Chrome) identyczne z repo. battle-panels: `gen-battle-panels.cjs` uruchomiony na storms.json (13 845 B, `/tmp/claude-0/s/978716030049/scratchpad/td/pred/storms.json`, ten sam rozmiar co w raporcie operatora) daje plik identyczny z repo (`cmp`). Nie regenerowałem storms.json przez cargo (poza planem D7). Różnic danych: 0.
- Deterministyczność (D1): dwa niezależne przebiegi testu (bez zmiennych i z zewnętrznymi) dają ten sam wynik dla każdego generatora.
- Mutacje (D6), każda cofnięta kopią i potwierdzona `cmp`:
  - M1: `map3d-input.json` linia 5, `"x": 150` → `151`: czerwony test `gen-map3d-input.cjs -> map3d-input.json`, komunikat „First difference at byte 52 (line 5, column 10)” plus polecenie odtworzenia. Zgodne z wymaganiem D3.
  - M2: `public/map3d/input.js` linia 117, `deltaY: e.deltaY` → `-e.deltaY`: czerwone trzy testy (battle-mouse, map-drag, map3d-input), 9 pass / 3 fail.
  - M3: usunięty wpis `gen-map3d-input.cjs` z rejestru: czerwone testy rejestru nr 1 (generator bez wpisu) i nr 2 (JSON bez właściciela).
  - Mutacji battle-panels nie robiono (wejście z cargo, node nie uruchamia tego generatora).
- Root `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 356 pass, 0 fail (zgodnie z raportem operatora).
- `node --test tools/bramki-przed-push.test.mjs`: 63 pass, 0 fail.
- `src-tauri/frontend-v2`: `tools/check-frontend-ci-paths.test.mjs` 11/11, `tools/check-dom-harness-ci.test.mjs` 15/15.
- `actionlint .github/workflows/frontend-v2.yml`: kod 0.
- `git diff --check 525a321574d84f10c7cab20baa1c4208eae16d1f d7e5be4cdfc5ccc8f23c4272e5aff3453904331f`: kod 0.
- `node tools/i18n/check-new-code-en.mjs --base 525a3215...`: 0 trafień, 188 dodanych linii w 2 plikach, mode=error.
- Nie powtórzono (poza moim zakresem tej rundy): `check-frontend-ci-paths.mjs --dynamic` na logu probe (operator: 34 pliki spoza frontend-v2, 0 bez pokrycia), `check-web-pins-ci.mjs --job frontend-v2` (operator: pin na liście joba), cargo `the_panels_show_what_the_web_counts`. Statyczna zgodność ścieżek: krok zewnętrzny czyta `public/map3d/input.js` i `gpu3d/testdata/*`, oba objęte `paths` (`src-tauri/frontend-v2/**`, `src-tauri/src/gpu3d/**`); krok `Testy frontend-v2` (`find src tools`, linia 136) zabiera nowy plik sam.
- Weryfikacja reguły „nie samooszukuj się”: sprawdzono grepem, że pliki z listy `manual` nie mają pisarza w gpu3d (`fs::write` w runtime.rs:1567 zapisuje `gpu3d-report.json`, w state_event.rs:155 `state.json`/`render.json`); zgodne z reasons w rejestrze.

BLOKADY: brak blokad technicznych ani granic §9 (brak `npm run build/dev` w gra/, brak `git add -A`, brak sekretów, brak zmian WERSJE.md, brak deployu/pusha). Ustalenia poniżej wymagają decyzji Obrony/Final Control, nie blokują oceny.

RUNDY: 1/5. Ostatni werdykt: PASS-WITH-NOTES. Decyzja właściciela: nie wymagana.

Ustalenia:

1. [allowlista] `.github/workflows/frontend-v2.yml:204` (dopisanie `"three@0.169.0"` do istniejącego `npm install` w kroku pw-tool) i `:218-225` (nowy krok „Generatory danych testow gpu3d (three, Chromium)”). Dispatch dopuszcza workflow „tylko gdy test nie wchodzi do CI sam”. Test wchodzi do CI sam (krok „Testy frontend-v2”, `:136`, `find src tools -name '*.test.mjs'`), więc zmiana workflow wykracza poza literalny warunek allowlisty. Uzasadnienie operatora (dwa generatory three/Chromium są pomijane bez `CIV_TESTDATA_EXTERNAL=1`, a D4 wymaga działania w CI) jest rzeczowe, ale nie zostało zapisane jako wyjątek w BLOKADY. Oczekiwana poprawka: Obrona zapisuje jawny wyjątek z powodem w raporcie i Final Control go akceptuje, albo zawęża zmianę do minimum. Bez tej decyzji nie wchodzić do integracji.

2. [test, zawyżone pokrycie] `src-tauri/frontend-v2/tools/testdata-gen.test.mjs:156-158`. Dla `mode: "excluded"` (battle-panels) ciało testu wykonuje tylko `existsSync` i kończy się `return`, a runner raportuje to jako `ok`. Stąd „12 z 12 zaliczonych” zawiera test bez porównania bajtów. Skutki: jedyny generator bez porównania nie jest widoczny jako pominięty, a edycja `gen-battle-panels.cjs` nie jest wykrywana przez żaden test node (test Rust `the_panels_show_what_the_web_counts` czyta zapisany JSON, nie uruchamia generatora). Oczekiwana poprawka: dla `mode: "excluded"` zwracać `skip` z powodem z rejestru (jak dla three/browser, `:152`), z jawnym wpisem tej luki w BLOKADY. Spełnienie D3 („test uruchamia każdy generator”) wymaga, aby wyjątek był nazwany, a nie liczony jako zaliczony.

3. [samooszukiwanie, niezgłoszone] `src-tauri/src/gpu3d/testdata/gen-battle-mouse.cjs:4-16` (klasa `Web` skopiowana z battleScene.ts @07d2fbd72), `gen-key-layouts.cjs:7` (stałe z camera.ts:222-281 i battleScene.ts:10802-10811 skopiowane do skryptu), `gen-map3d-input.cjs:12` (`dpr = 1.5`). Oczekiwania tych generatorów pochodzą z kopii kodu webu, nie z pinu odczytywanego w runtime. W rejestrze nie mają pola `webPin`, więc zmiana pinu `repin-r4-07d2fbd7` albo zmiana zachowania webu nie czerwieni testu, a JSON pozostaje zielony. Raport operatora w sekcji „Reguła przeciw samooszukiwaniu” opisuje tylko battle-city-keys i battle-panels. Oczekiwana poprawka: dopisać te trzy przypadki do reguły w raporcie i do BLOKADY jako znaną lukę z uzasadnieniem, albo dodać strażnik porównujący skopiowany blok z `git show 07d2fbd72:<ścieżka>` dla wierszy cytowanych w komentarzach. Decyzja zakresu: Obrona/Final Control.

4. [kontrakt raportu] `dyspozycje/autobot/runs/R-CLAUDE-D5-TESTDATA-GENERATORY-GPU3D-20261225/10-operator-r1.md`: brak wymaganej linii `RUNDY:` (kontrakt minimalny z CLAUDE.md). Oczekiwana poprawka: dodać `RUNDY: 1/5` z ostatnim werdyktem.

5. [nit] `.github/workflows/frontend-v2.yml:225`: nowy krok uruchamia cały `testdata-gen.test.mjs` drugi raz, więc 10 testów (około 1,4 s) powtarza krok „Testy frontend-v2”. Koszt niewielki. Opcjonalnie: uruchamiać nowy krok tylko z zewnętrznymi generatorami (np. filtr `--test-name-pattern` albo osobna lista).

NASTĘPNY KROK: Obrona (poprawki 2, 3, 4; decyzja dla 1 i 3 po stronie Final Control), potem ponowna ocena Evaluatorem przy zmianie kodu. Integracja i deploy wyłącznie po Final Control i osobnej autoryzacji właściciela.
DEPLOY/PUSH: NIE WYKONANO
