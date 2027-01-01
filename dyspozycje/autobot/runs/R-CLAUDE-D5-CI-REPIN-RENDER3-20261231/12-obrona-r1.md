# 12-obrona-r1 — R-CLAUDE-D5-CI-REPIN-RENDER3-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-REPIN-RENDER3-20261231
GOAL: Wpiąć verify:repin-render3 (+ :mutate) w job frontend-v2 z pobraniem refów webu (d1-render3-scope jest już na wip).
ZMIANY/COMMIT: poprawka rundy 1 w worktree /tmp/claude-0/s/978716030049/scratchpad/wt-ren3 (gałąź claude-wip/d5-ren3), baza 5c8ecc50ea. SHA: patrz pole commit w StructuredOutput (commit na gałęzi tematu, bez push).
  Allowlista: .github/workflows/frontend-v2.yml (paths pull_request i push, nagłówek komentarza); tools/bramki-przed-push.map.json (jedna reguła, patrz zarzut 1). Nie zmieniano gra/, package.json, testów.
  Pliki poza commitem: 11-evaluator-r1.md (cudzy raport, nieśledzony, nie dodawany).

## Odpowiedzi na zarzuty Evaluatora (runda 1)

1. PRZYJMUJĘ — brak wpisów `paths:` dla odczytów kroku "Weryfikator repin render-3".
   Dowód defektu przed poprawką: symulacja probe'a (NODE_OPTIONS=--import=src-tauri/frontend-v2/tools/check-frontend-ci-paths.probe.mjs, CI_PATHS_PROBE_LOG=<log>) dla `npm run verify:repin-render3 -- --require-web` w worktree: rc 0 i log 1336 wpisów; `check-frontend-ci-paths.mjs --dynamic <log>` przed poprawką: "repo files read outside frontend-v2: 406; not covered by paths: 324", rc 1. Wszystkie 324 czyta tools/verify-repin-render3-scope.mjs.
   Poprawka: w `pull_request.paths` (linie 37-42) i w `push.paths` (linie 69-74) dopisano identycznie sześć wzorców: "rust-port/renderer/src/**", "rust-port/client/src/**", "rust-port/i18n/src/**", "rust-port/view-model/src/**", "rust-port/spike-gpu-embed/src/**", "src-tauri/src/**". Nagłówek (linie 15-16) opisuje, po co są te wpisy.
   Dowód po poprawce: ten sam przebieg probe'a, `check-frontend-ci-paths.mjs --dynamic` → "repo files read outside frontend-v2: 406; not covered by paths: 0", "check-frontend-ci-paths: ok", rc 0. `node --test src-tauri/frontend-v2/tools/check-frontend-ci-paths.test.mjs`: 11/11 pass.
   Uwagi do zakresu: map_style.rs i merge_decor.rs nie są dopisane osobno, bo są objęte przez "rust-port/renderer/src/**" (guard daje 0 niepokrytych z samymi katalogami). Dopisanie ich byłoby zbędne.
   Uwaga: wpisy rozszerzają wyzwalacz workflow na zmiany w tych katalogach. To zamierzony skutek (Evaluator też to wskazał).
   Dodatkowo, poza zarzutem: po dopisaniu `paths` test K2 w tools/bramki-przed-push.test.mjs padał (2 przypadki: "every path of every workflow selects one of its local gates" i "the paths guard gate is selected for every path of its paths list"). Naprawa: w tools/bramki-przed-push.map.json, sekcja "reguly", nowa reguła (linie ~539-544): wzorce = te sześć globów, "ogolna": true, bramki = ["frontend-v2-repin-render3", "frontend-ci-sciezki-testy"]. "ogolna": true jest potrzebne, żeby reguła nie zmieniała rozstrzygnięcia "bez bramki kodowej" dla rust-port/spike-gpu-embed (test K5 i plan "only code files without gate" tego wymagają; pierwsza wersja bez "ogolna" psuła je, naprawiono i to).
   Wynik: tools/bramki-przed-push.test.mjs 73/73 pass.

2. PRZYJMUJĘ — brak dowodu strażnika odczytów w raporcie Operatora.
   Dowód dodany w tym raporcie: wynik `check-frontend-ci-paths.mjs --dynamic` rc 0 na logu probe'a kroku "Weryfikator repin render-3" (punkt 1, 0 niepokrytych z 406 odczytów). Log był lokalny (ścieżka: /tmp/claude-0/s/978716030049/scratchpad/ren3-r1-reads.log), nie z runnera CI.

## TESTY (po poprawce, w worktree)

- `git diff --check`: rc 0.
- actionlint (/usr/local/bin/actionlint -no-color .github/workflows/frontend-v2.yml): rc 0.
- JSON mapy: `python3 -m json.tool tools/bramki-przed-push.map.json`: OK.
- `node --test tools/bramki-przed-push.test.mjs`: 73/73 pass (przed poprawką reguły: 71 pass, 2 fail).
- `node --test tools/check-dom-harness-ci.test.mjs tools/workflows-node24.test.mjs tools/workflows-sha-pin.test.mjs tools/check-web-pins-ci.test.mjs tools/ci-logi.test.mjs tools/ci-persist-credentials.test.mjs tools/ci-cancel-wip.test.mjs`: 62/62 pass.
- `node --test tools/*.test.mjs` (cały katalog tools): 769/769 pass.
- `node --test tools/check-frontend-ci-paths.test.mjs tools/verify-repin-render3*.test.mjs` w src-tauri/frontend-v2: 11/11 pass.
- `npm run verify:repin-render3 -- --require-web` (src-tauri/frontend-v2): rc 0, "OK (9 plików webu, 3 kotwic Rust)".
- `npm run verify:repin-render3:mutate`: rc 0, "self-test: 30/30 zabitych, negatywy 6/6".
- `node tools/bramki-przed-push.mjs --plan`: nic nie uruchomiono, rc 0.
- Cargo: nie uruchamiany (temat nie dotyka crate). Nie uruchomiono natywnej aplikacji Tauri. Nie tworzono CARGO_TARGET_DIR.

## BLOKADY

- Pełny dowód K1 (krok przechodzi w runnerze GitHub, czysty płytki klon z pobranymi pinami) wymaga runu CI po pushu. Push jest poza tym tematem, nie wykonano.
- Dowody lokalne są symulacją: probe ustawiony przez NODE_OPTIONS i CI_PATHS_PROBE_LOG, nie przebieg w CI.

## RUNDY

1/10 (ta odpowiedź to obrona rundy 1; kolejny etap: Evaluator, potem Final Control).

## NASTĘPNY KROK

Evaluator ponownie na gałęzi claude-wip/d5-ren3 (commit obrony, ID bez zmian), następnie Final Control. Integracja dopiero po READY_FOR_DEPLOY; push tylko po osobnej autoryzacji.

DEPLOY/PUSH: NIE WYKONANO
