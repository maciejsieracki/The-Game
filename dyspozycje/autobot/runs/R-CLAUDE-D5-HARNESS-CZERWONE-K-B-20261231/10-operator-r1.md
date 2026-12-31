STATUS: BLOCK
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231
GOAL: Poz. 145: to samo co poz. 144 dla run-k06a..k09b i run-tile-yield (czerwone na liście wyjątków dom-harness): naprawić, wpiąć do CI krokiem pin repin-ui3-9b019a7d, usunąć wyjątki; czerwień z różnicy zachowania portu opisać plik:linia, nie ukrywać.
ZMIANY/COMMIT: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-hkb, gałąź claude-wip/d5-hkb, baza 741eb94f04. Commit: SHA w polu commit wyniku.
  Allowlista (zachowana): src-tauri/frontend-v2/tools/** (run-k06a-units.mjs, run-k06a-wiring.mjs, run-k06b-units.mjs, mutate-k06a-units.mjs, dom-harness-ci-exceptions.json, nowy esbuild-vite-plugins.mjs), .github/workflows/frontend-v2.yml, katalog runu. Brak zmian w gra/, src/, package.json.
  Zmiany:
  - tools/dom-harness/esbuild-vite-plugins.mjs (nowy): rawPlugin (`*.svg?raw` jako tekst) i brandGlobPlugin (import.meta.glob('./brand/**/*.svg') w src/ui/icons/brandAssets.ts zamieniony na literał z treścią plików SVG, jak eager glob Vite).
  - run-k06a-units.mjs, run-k06a-wiring.mjs, run-k06b-units.mjs: wpięte powyższe wtyczki (K06B dodatkowo stub uiParams z JSON pinu, jak K06A).
  - mutate-k06a-units.mjs: mutant nav-tie-name miał wzorzec `localeCompare(b.name, 'pl')`, którego już nie ma w src/ui/cityPanel/k06a-fundament.ts:310 (teraz currentLocale()); wzorzec zaktualizowany. Bez tego mutacja kończyła EXIT 1 (NIE_ZMIERZONO).
  - .github/workflows/frontend-v2.yml, krok „K-series harnesses B” (pin repin-ui3-9b019a7d): dopisane 5 harnessów z --pin-dir "$pin_dir": run-k06a-units, run-k08b-rail, run-k08b-title, run-k08b-title-pin, run-k08d-religia-pin.
  - tools/dom-harness-ci-exceptions.json: usunięte wpisy 6 harnessów wpiętych (k06a-units, k07a-units*, k08b-rail, k08b-title, k08b-title-pin, k08d-religia-pin); *k07a-units nie został wpięty, wpis wrócił z aktualnym powodem (patrz K1). Zaktualizowane powody pozostałych wyjątków (przyczyny przy pinie 9b019a7d8).
TESTY:
  PRZED (pin B = 9b019a7d8 podany przez --pin-dir, jak krok CI; czas = CPU user, środowisko współdzielone z innymi tematami):
  - run-k06a-units: EXIT 2 (esbuild: No loader for .svg?raw, brandAssets.ts import.meta.glob). CPU 0.08 s.
  - run-k06a-wiring: EXIT 2 (ten sam błąd esbuild). CPU 0.08 s.
  - run-k06b-units: EXIT 2 (esbuild .svg?raw). CPU 0.68 s.
  - run-k07a-units: EXIT 0 (0 rozbieżności). CPU 0.34 s.
  - run-k07b-units: EXIT 1 (1 rozbieżność z 353). CPU 1.40 s.
  - run-k08b-rail: EXIT 0 (87 porównań, 0 różnic). CPU 0.74 s.
  - run-k08b-title-pin: EXIT 0 (65/65). CPU 0.69 s.
  - run-k08b-title: EXIT 0 (34/34). CPU 0.69 s.
  - run-k08c-owned-purchase-pin: EXIT 0 (24/24). CPU 0.72 s.
  - run-k08c-praca-pin: EXIT 1 (20/25). CPU 0.81 s.
  - run-k08d-handel-pin: EXIT 1 (30/36). CPU 0.90 s.
  - run-k08d-religia-pin: EXIT 0 (34/34). CPU 0.82 s.
  - run-k08d-wealth-pin: EXIT 1 (45/53). CPU 1.01 s.
  - run-k08e-pin: EXIT 1 (41/54). CPU 1.00 s.
  - run-k09a-pin: EXIT 1 (72/73). CPU 4.71 s.
  - run-k09b-wiring: EXIT 0 (36/36) — już w CI przed tym tematem.
  - run-tile-yield: EXIT 0 („panel rows 6, icons 13 x 16px, errors 0”), uruchomiony lokalnym Playwright (PLAYWRIGHT_DIR=/opt/node-tools/node_modules/playwright). Już w CI przed tym tematem, nie jest na liście wyjątków; bez zmian.
  PO (po zmianach, ten sam pin B):
  - run-k06a-units: EXIT 0 (1323 porównania, 0 różnic, 12 jednostek).
  - run-k06a-wiring: EXIT 0 (9/9).
  - run-k06b-units: EXIT 1 (4 rozbieżności, patrz K1). CPU nie mierzony osobno.
  - pozostałe: wyniki jak PRZED (k07b 1 rozb., k08c-praca 20/25, k08d-handel 30/36, k08d-wealth 45/53, k08e 41/54, k09a 72/73).
  Mutacje (wpięte harnessy muszą mieć czerwień):
  - mutate-k06a-units (pin B): 29 mutantów, 29 zabitych, 0 przeżyło, 0 niezmierzonych (po poprawce wzorca nav-tie-name). EXIT 0.
  - mutate-k08b-rail (pin B): 23 mutacje, 22 zabite, 1 równoważna, 0 nieoczekiwanych. EXIT 0.
  - mutate-k08b-title (pin B): 11/11 zabite, nieoczekiwane 0. EXIT 0.
  - mutate-k08d-religia (pin B): 10/10 zabite. EXIT 0.
  - mutate-k07a-units (pin B): 67 mutantów, 64 zabite, PRZEŻYŁY ad-format-mp i eq-null-return, NIE_ZMIERZONO rs-manpower-order. EXIT 1 — dlatego k07a NIE wpięty.
  Bramki:
  - npm ci w src-tauri/frontend-v2 (worktree): EXIT 0.
  - node tools/check-dom-harness-ci.mjs: ok (harness z CI: 43; run-*.mjs poza CI z wpisem: 35).
  - node --test tools/check-dom-harness-ci.test.mjs: pass 22, fail 0.
  - npm run check: EXIT 0 (verify-pin-copies, verify-repin-ui2/ui3/r4, verify-port-completeness: bez_wpisu=0).
  - node --test tools/*.test.mjs: tests 215, pass 210, fail 0 (jak w poprzednim przebiegu zespołu).
  - actionlint .github/workflows/frontend-v2.yml: EXIT 0.
  - git diff --check: EXIT 0.
  - npm run build/dev w gra/: NIE uruchamiano. Tauri: NIE uruchamiano. Cargo: NIE używany (brak katalogu .target do usunięcia).
K1 — przyczyny czerwieni pozostałych harnessów (pin 9b019a7d8; plik:linia wg wyjścia harnessów):
  - run-k06b-units: 4 rozbieżności w buildGarnizonDetailCard (#3: port „Prawo % do 100% (limit)” vs web „PrawPct do 100% (cap)”; #4: port „— (brak danych)” vs web „— (brak hooka silnika)”) i buildOkolicaDetailCard (#5/#6: po obu stronach TypeError „reading 'trim'”, różne wyjście log@29). Miejsce w porcie: src/ui/cityPanel/k06b-*.ts (poza allowlistą). Różnica tekstu/zachowania portu.
  - run-k07b-units: 1 rozbieżność z 353, renderSpoleczenstwo [bunt], pole html (log@17 pin/v2 = null; różnica w HTML). Port: src/ui/cityPanel/k07b*.ts.
  - run-k08c-praca-pin: FAIL exec.praca.noView, exec.praca.view, exec.praca.targowisko, exec.top.noMap, exec.top.sumCities (outerHTML). Port: src/ui/cityPanel/k08c-praca.ts:28 (buildPracaDetailCard).
  - run-k08d-handel-pin: FAIL exec.handel.noView/view.plain/mennicaAktywna/mennicaSpi/mennicaBezWaluty/trasy.toCity (HTML). Port: src/ui/cityPanel/k08d-handel.ts:53 (buildHandelDetailCard).
  - run-k08d-wealth-pin: FAIL exec.card.mid/cap/noView (outerHTML buildWealthDetailCard) i exec.wealth.*.closure. Port: src/ui/cityPanel/k08d-wealth.ts:80.
  - run-k08e-pin: FAIL growth.fedNoCap (RÓŻNICA @399, dc-note), magazyn.view/detailHover/noFoodTick, racje.full/nullInputs, zywnosc.full/nullTick, ludnosc.full, kultura.full (pin „+undefined pierścieni”), porzadek.band/revolt. Port: src/ui/cityPanel/k08e-magazyn.ts:84 (renderMagazyn), :357 (buildRacjeWzrostDetailCard); k08e-topbar.ts.
  - run-k09a-pin: FAIL exec.right.praca.noHook (pin „Podział pracy niedostępny (brak hooka silnika).”, port inaczej). Port: src/ui/cityPanel/k09a-paint.ts:141 (showCityPanel) i wpięcie praca.
  Wszystkie powyższe to różnice zachowania/tekstu portu wobec web (pin 9b019a7d8 = wzorzec). Naprawa wymaga zmian w src/ui/cityPanel (poza allowlistą tematu). Harnessy nie zmieniały oczekiwań.
  - run-k06a-wiring i run-k08c-owned-purchase-pin: zielone przy pinie B, ale nie wpięte: brak skryptu mutacji (wymóg K2). Pozostają w wyjątkach z tym powodem.
  - run-k07a-units: zielony przy pinie B, ale nie wpięty: mutacja 64/67 (2 przeżyły, 1 niezmierzony).
  - run-tile-yield: zielony, już w CI, poza wyjątkami.
K2 — wiring i mutacja: 5 harnessów wpiętych w krok CI „K-series harnesses B” (pin B), każdy z mutacją czerwoną (patrz TESTY). Wyjątki usunięte dla tych 5 (plus k07a w wyniku przebiegu wrócił do wyjątków).
K3 — brak wyjątku dla wpiętych: tak (sprawdzone przez check-dom-harness-ci.mjs, ok).
BLOKADY:
1. Temat NIE jest zamknięty: 9 z 15 czerwonych wyjątków nadal czerwonych lub niewpiętych (k06b, k07b, k08c-praca, k08d-handel, k08d-wealth, k08e, k09a — różnice portu wobec web w src/ui/cityPanel, poza allowlistą; k06a-wiring, k08c-owned-purchase, k07a — zielone, bez pełnej mutacji). Do decyzji: osobny temat na naprawę portu (src/) albo rozszerzenie allowlisty; dla k07a — uzupełnienie testów mutacji (ad-format-mp, eq-null-return).
2. Wpis run-k07a-units i run-k06a-wiring / run-k08c-owned-purchase-pin wymaga decyzji, czy mutacje mają być dopisane w tym temacie (wymóg K2).
3. Pomiary PO dla części harnessów nie mają osobnego CPU (tylko wynik EXIT).
RUNDY: 1/10
NASTĘPNY KROK: Evaluator (ten sam ID): zweryfikować pin B dla pięciu wpiętych harnessów, mutacje (mutate-k06a-units po poprawce wzorca nav-tie-name), rozstrzygnąć blokadę 1. Operator w rundzie 2 dopisze mutacje dla k06a-wiring i k08c-owned-purchase-pin albo wyjaśni brak, i rozbije k07b/k06b/k08* na plik:linia do poprawki portu po zatwierdzeniu allowlisty.
DEPLOY/PUSH: NIE WYKONANO
