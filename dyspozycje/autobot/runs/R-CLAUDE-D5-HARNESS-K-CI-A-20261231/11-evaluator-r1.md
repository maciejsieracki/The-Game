STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-K-CI-A-20261231
GOAL: Harnessy run-k01a…run-k05b (spis w src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json) biegną w CI, a ich wyjątki są usunięte.
ZMIANY/COMMIT: ocena commita f6b64790fc (gałąź claude-wip/d5-harness-ka; kod w 0e048d337e, raport operatora w f6b64790fc). Ewaluator nic nie zmienił ani nie commitował. Zakres diffu względem bazy efba908e7: .github/workflows/frontend-v2.yml (+22), src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json (-5 zielonych wyjątków, 10 czerwonych z powodem), tools/bramki-przed-push.map.json (nowa bramka frontend-v2-harnesy-k, 5 rozbieżności), katalog runu (00-dispatch, 10-operator-r1). Allowlista zachowana. package.json nietknięty. gra/ nietknięte.
TESTY:
  K1 (świeży worktree @ f6b64790fc, Node 22.24.0, npm ci w src-tauri/frontend-v2, pin edb8fb56 z git archive gra/src gra/data):
    run-k03 (bez pinu) rc=0; run-k02-breakdown rc=0; run-k02-units rc=0; run-k04-units rc=0; run-k04-units-b2 rc=0 (zgodne z raportem operatora).
    Czerwone, rc zgodne z raportem: run-k01a rc=2 (wymagane --sel-pin-dir); run-k01b rc=1 (F FAIL, roznice 35, ADAPT-2 32, 19 s); run-k02-styles rc=1 (asercji=14 roznic=4, CSS 1. i 2. wywołaniu); run-k03-units rc=1 (asercji=34 roznic=11); run-k04b-units rc=1 (98/94/4); run-k04c-units rc=1 (84/80/4); run-k04d-units rc=1 (80/79/1); run-k05a-units rc=2 (esbuild, brak loadera .svg?raw); run-k05b-dto rc=2 (TypeError font_scale); run-k05b-units rc=1 (pin cities.ts:552 != HANDEL_PCT_STEP).
  K1 powody wyjątków: każdy powód zawiera linię błędu zgodną z moim lokalnym runem (sprawdzone pozycja po pozycji, łącznie z liczbami 14/4, 34/11, 98/94/4, 84/80/4, 80/79/1, 35/32, brandAssets.ts:18:26 i scienceOwlIcon.ts:6:25).
  K2 (symulacja kroku CI z probe'ami NODE_OPTIONS, CI_PATHS_PROBE_LOG, CI_WEB_PINS_PROBE_LOG): 5 harnessów rc=0 we wszystkich; check-frontend-ci-paths --dynamic: 54 odczytów poza frontend-v2, 0 niepokrytych, ok; check-web-pins-ci --job frontend-v2: 0 naming a pin, ok.
  check-dom-harness-ci.mjs: ok (harness files reached from CI 18; run-*.mjs poza CI z wpisem 53). Jego test: pass 15 fail 0.
  actionlint .github/workflows/frontend-v2.yml: rc 0.
  node --test tools/*.test.mjs tools/i18n/*.test.mjs (src-tauri/frontend-v2): tests 207, pass 202, fail 0, skipped 5.
  node --test tools/check-frontend-ci-paths.test.mjs tools/check-web-pins-ci.test.mjs: pass 11 + 9 (zgodnie z raportem; łącznie fail 0).
  node --test tools/bramki-przed-push.test.mjs: pass 66 fail 0.
  check-new-code-en.mjs --base efba908e7198d4899d14549e9e9d1bf1f01650b8 (z korzenia repo): 0 hit, 22 linii w zakresie, mode=error, rc 0.
  git diff --check dla zakresu: rc 0. JSON exceptions i map: parsują się.
  Pin: web-pins.tsv, wpis pin-manifest = edb8fb56115e9dec0a58614dfb23ca6173d60c9a, job frontend-v2 (zgodny z krokiem CI i z lokalną bramką).
  K3 (czas): krok na moim pomiarze 5 poleceń sekwencyjnie: 0,62 + 0,78 + 1,33 + 0,17 + 0,07 s real (około 3 s bez narzutu git archive); raport operatora 3,68 s real w CI-like. Timeout kroku 3 min, timeout joba bez zmian (25 min). Czas na ubuntu-latest niezweryfikowany, zgodnie z raportem.
  Bramki gra/: nie uruchamiano npm run build/dev, cargo nie użyto, natywnej aplikacji nie uruchamiano.
BLOKADY: brak. Worktree ewaluatora usunięty (git worktree prune), katalog pinu w scratchpad usunięty.
RUNDY: 1/10.
NASTĘPNY KROK: Final Control (tryb weryfikacji po Evaluatorze). Po READY_FOR_DEPLOY integracja i push tylko po osobnej autoryzacji właściciela. Notatka dla integracji: pierwszy realny run CI (po autoryzowanym push) powinien potwierdzić czas kroku K-series na runnerze.
DEPLOY/PUSH: NIE WYKONANO

FINDINGS (uwagi bez wady blokującej, zakres tematu):
1. Brak wady w zakresie tematu: kryteria K1-K4 i allowlista spełnione, wyjątki czerwone zostały bez zmian progów i oczekiwań.
2. Czas K3 zmierzony lokalnie na boksie współdzielonym (4 rdzenie, inne tematy) i raz; CI-like 3,68 s. Dla kroku z limitem 3 min zapas jest duży, ale potwierdzenie wymaga pierwszego runu CI.
3. Liczba odczytów w check-frontend-ci-paths (54) różni się od raportu (57). To różnica środowiskowa (zestaw odczytów testów zależy od stanu środowiska), nie błąd; guard zwraca 0 niepokrytych.
4. Pin edb8fb56 jest jedynym pinem zgodnym z nagłówkami 5 zielonych harnessów. Dwa czerwone (run-k01b, run-k02-styles) są zielone przy 9b019a7d8, ale to inny pin niż ich nagłówek; zostawienie ich jako wyjątków jest zgodne z dispatchem (zakaz zmiany oczekiwań). Decyzja o pinie należy do właściciela tylko jako osobny temat, nie w tym temacie.
