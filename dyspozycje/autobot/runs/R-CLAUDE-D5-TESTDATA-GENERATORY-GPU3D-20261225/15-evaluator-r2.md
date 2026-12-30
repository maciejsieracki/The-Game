# 15-evaluator-r2 — R-CLAUDE-D5-TESTDATA-GENERATORY-GPU3D-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTDATA-GENERATORY-GPU3D-20261225
GOAL: Nieaktualny plik danych testów 3D czerwieni CI z nazwą pliku i poleceniem, które go odtwarza.
ZMIANY/COMMIT: Evaluator nie zmieniał kodu i niczego nie commitował. Oceniany commit: 691c5c2369698e54259c23c1221243aa5d442cc4 (HEAD gałęzi claude-wip/d5-testdata-gen, tree zgodny z dispatchem). Świeży worktree oceny (detached 691c5c2369) usunięty po pomiarach. Wip origin/rust-port-wip/civ3-claude-20261220 = f30e1aed915e9312b5f6280be4de196fbe885f09, zgodny ze scaleniem 2d45e9d1f4 (wip nie przesunął się w trakcie rundy).

Zakres (commity operatora na temat, bez merge'y wip, każdy plik sprawdzony z allowlistą):
- e13699af05 dispatch; d7e5be4cdf raport operatora r1; d5fc80b05e obrona r1; 4ce0b646dc raporty E/FC r1; 0841934ce5 dopisek rundy 2; 691c5c2369 raport operatora r2: wyłącznie katalog runu. Allowlista tak.
- 883ded8fbe (r1): `.github/workflows/frontend-v2.yml` (wyjątek allowlisty, patrz niżej), `tools/bramki-przed-push.map.json`, `src-tauri/frontend-v2/tools/testdata-gen.registry.json`, `src-tauri/frontend-v2/tools/testdata-gen.test.mjs`. Allowlista tak.
- d5fc80b05e (r1) i 6daf910dec (r2): registry i test. Allowlista tak.
- Runda 2 względem e5fad4d3f (wip): zmienione tylko registry, test i katalog runu; yml i mapa bez zmian w tej rundzie (zgodnie z raportem operatora).
- Diff względem bazy 525a321574 (168 plików, +14490/-191) zawiera scalenia wip (2fbd05a402 = e5fad4d3f, 2d45e9d1f4 = f30e1aed9). Pliki spoza allowlisty w tym diffie pochodzą z wip, nie z pracy tematu: `dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md` (f30e1aed9), `.github/scripts/web-pins.tsv` (ba6c4d64cf, D5 WEB-COMPARE-CHECKOUT), `src-tauri/src/gpu3d/testdata/gen-battle-minimap.cjs` i `battle-minimap.json` (0ac4cda1df, 28b68b3d5a, D2-52B). Zmiany w `gra/` i `WERSJE.md`: 0. Wyjątek `frontend-v2.yml` (warunek „tylko gdy test nie wchodzi do CI sam”) był już zaakceptowany w FC r1 (ODDAL, 13-final-control-r1.md); w tej rundzie nie zmieniony.
- `git diff --check 525a321574..691c5c2369`: rc=0.

TESTY (świeży worktree, Node v22.24.0, `npm ci` w src-tauri/frontend-v2, bez cargo):
- `node --test tools/testdata-gen.test.mjs`, tryb domyślny: 14 testów, 10 pass, 4 skip (z powodem), 0 fail, 3,2 s.
- Tryb zewnętrzny `CIV_TESTDATA_EXTERNAL=1` z three@0.169.0 i playwright@1.63.0 (zainstalowane w katalogu scratch poza repo, Chromium z `playwright install chromium`): 14 testów, 12 pass, 2 skip (battle-panels i minimap, excluded), 0 fail, 32,5 s realnie / 11,6 s user. battle-bars i mouse-buttons odtwarzają się bajt w bajt.
- Pełna lista CI (`find src tools -name '*.test.mjs' | sort`, 86 plików), `node --test`, bez probe'ów: 810 testów, 805 pass, 0 fail, 5 skip (4 testdata-gen + 1 „measurement on demand”, pre-existing), rc=0, 201,7 s. Zgodne z raportem operatora (810/805).
- Ten sam test z probe'ami CI (`NODE_OPTIONS=--import=...check-frontend-ci-paths.probe.mjs --import=...check-web-pins-ci.probe.mjs`, `CI_PATHS_PROBE_LOG`, `CI_WEB_PINS_PROBE_LOG`), oba tryby zielone. Potem:
  - `node tools/check-frontend-ci-paths.mjs --dynamic <log>`: 36 plików repo czytanych poza frontend-v2, 0 niepokrytych przez paths, ok, rc=0.
  - `node tools/check-web-pins-ci.mjs --job frontend-v2 --log <log>`: 2 procesy node, 1 wywołanie git, pin 07d2fbd72 wymieniony na liście dla frontend-v2, ok, rc=0.
  - `node --test tools/check-frontend-ci-paths.test.mjs`: 11 pass.
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs` (D7): 483 pass, 0 fail, rc=0.
- `node --test tools/bramki-przed-push.test.mjs`: 65 pass, 0 fail.
- `actionlint .github/workflows/frontend-v2.yml`: rc=0.
- KOD-EN `node tools/i18n/check-new-code-en.mjs --mode error --base 525a321574d84f10c7cab20baa1c4208eae16d1f`: 0 trafień, rc=0.
- Mutacje (tryb domyślny, każda cofnięta przez `cp` z kopii, `git status` czysty po wszystkich):
  - M1: pierwsza liczba w `battle-mouse.json` zmieniona na 424242 → test 7 czerwony, komunikat z bajtem 35 (linia 2, kolumna 34) i poleceniem odtworzenia.
  - M2: znak `deltaY` w `public/map3d/input.js:117` odwrócony → czerwone trzy generatory: battle-mouse (bajt 18415), map-drag (bajt 26749), map3d-input.
  - M3: `gen-map-drag.cjs` usunięty z rejestru → testy 1 i 2 czerwone, komunikat z szablonem wpisu.
  - M4: nowy `gen-zz-new.cjs` bez wpisu → test 1 czerwony, komunikat z szablonem wpisu, trybami i przykładem.
  - M5: `gen-map-drag.cjs` usunięty z dysku, wpis zostaje → testy 1, 3 i 10 czerwone.
  - M6: osierocony `zz-orphan.json` → test 2 czerwony („must be the output of exactly one generator or a manual entry (0 found); add it to the registry”).
  - M7: w `battle-minimap.json` zmiana `gestures` (101.2 → 102.2) → test 13 (partial) czerwony. Potwierdza raport operatora.
- Brak zapisów poza `os.tmpdir()`: po testach nie zostały katalogi `/tmp/testdata-gen-*`, a `git status` repo jest czysty.

Weryfikacja pytań Q1–Q5 z dopisku działu (rzeczywiste pomiary powyżej):
- Q1 (minimap): wpis excluded z `writer` i `partial` zgodny z kodem. Klucze window/map/gestures sprawdzane w node przeciw committed JSON (test 13, zielony, czerwony po M7). Klucz `storms` nie jest sprawdzany bez cargo; pilnuje go Rust `the_minimap_shows_what_the_web_draws` (siege_tests.rs:2676, zapis przez CIV_BATTLE_MINIMAP_WRITE w siege_tests.rs:2772). Cargo nie uruchamiano (plan D7 go nie wymaga). Odpowiada wyjątkowi z reason.
- Q2 (katalog): 9 generatorów (gen-*.cjs) i 24 JSON = 9 wyjść + 15 wpisów manual; test rejestru 1 i 2 zielony. Względem bazy zmiana w katalogu testdata to tylko para gen-battle-minimap.cjs / battle-minimap.json (z wip). Pełny przegląd zapisów Rust dla 15 plików manual nie był powtórzony; grep objął czytelników, a zapisy pochodzą tylko z CIV_SIEGE_END_WRITE, CIV_BATTLE_PANELS_WRITE i CIV_BATTLE_MINIMAP_WRITE w siege_tests.rs.
- Q3 (pełny frontend-v2): 810 / 805 pass / 0 fail na 691c5c2369 (wip nie przesunięty względem scalenia). Zielone.
- Q4 (komunikat): nowy gen bez wpisu wskazuje plik rejestru (ścieżka pełna), mówi, że wpis dodaje autor generatora, podaje szablon obiektu (gen, out, mode, reads, command), tryby, wymagania dla excluded (reason, writer) i webPin, oraz przykład. Komunikat jest po angielsku (zgodnie z regułą komentarzy), patrz ustalenie 1.
- Q5 (D7 ponownie): wszystkie bramki z D7 zielone, patrz TESTY.

BLOKADY:
1. Brak wad blokujących w zakresie tematu.
2. Klucz `storms` battle-minimap.json nie jest sprawdzany w node (wejście z cargo). Cargo test nie był uruchamiany, to poza planem D7; pilnuje go test Rust.
3. Wyjątek allowlisty dla `frontend-v2.yml` (warunek „test nie wchodzi do CI sam”) nadal opiera się na akceptacji FC r1, nie na nowym uzasadnieniu. Test wchodzi do CI krokiem „Testy frontend-v2” (find), a krok generatorów jest potrzebny tylko dla trybów three i browser (CIV_TESTDATA_EXTERNAL). Uzasadnienie jest w raporcie r1 i w komentarzu yml.

RUNDY: 2/5; ostatni werdykt operatora r2: PASS-WITH-NOTES; decyzja właściciela: nie wymagana.

USTALENIA:
1. [nit] `src-tauri/frontend-v2/tools/testdata-gen.test.mjs`, test „registry: every JSON…” (komunikat dla osieroconego JSON, linia asercji z `owners`): komunikat kończy się na „add it to the registry” bez formatu wpisu `manual` (`{"file": "...", "reason": "..."}`). Oczekiwana poprawka: dodać szablon wpisu, tak jak dla generatora (M6). Nie blokuje.
2. [nit, proces] Diff względem bazy 525a321574 obejmuje 168 plików, z czego pliki spoza allowlisty pochodzą z wip (ZADANIA-DZIALOW.md, web-pins.tsv, gen-battle-minimap.cjs, battle-minimap.json). Ocena zakresu tematu musi iść po liście commitów (jak w sekcji ZMIANY/COMMIT), a nie po diffie do bazy. Bez zmiany kodu.

NASTĘPNY KROK: Final Control R2 na HEAD gałęzi claude-wip/d5-testdata-gen (691c5c2369) z tym raportem; integracja i READY_FOR_DEPLOY wyłącznie przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO.
