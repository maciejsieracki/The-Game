STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-K-CI-A-20261231
GOAL: Harnessy run-k01a…run-k05b (spis w src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json) biegną w CI, a ich wyjątki są usunięte.
ZMIANY/COMMIT: commit 0e048d337e (gałąź claude-wip/d5-harness-ka, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-harness-ka), baza efba908e.
  Allowlista: .github/workflows/frontend-v2.yml (+22: nowy krok "K-series harnesses (jsdom, pin-manifest)"),
  src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json (-5 wpisów zielonych, 10 wpisów czerwonych z powodem i linią błędu),
  tools/bramki-przed-push.map.json (nowa bramka frontend-v2-harnesy-k, lokalne polecenie, 5 rozbieżności dla poleceń node kroku CI),
  katalog runu (ten raport). package.json bez zmian (nie był potrzebny). gra/ nietknięte, bez npm run build/dev, bez push/PR/merge.
  Pinów: nie dodawano (web-pins.tsv poza allowlistą); krok używa pin-manifest (edb8fb56) z listy pinów jobu frontend-v2.

K1 PRZED (lokalnie, pin nagłówka harnessu edb8fb56, Node 22, kod wyjścia i czas wall; pomiar na 4-rdzeniowym boksie z innymi tematami):
  run-k02-breakdown   rc=0  0,8 s   ZIELONY
  run-k02-units       rc=0  1,3 s   ZIELONY
  run-k03 (bez pinu)  rc=0  0,6 s   ZIELONY
  run-k04-units       rc=0  0,2 s   ZIELONY
  run-k04-units-b2    rc=0  0,1 s   ZIELONY
  run-k01a            rc=2  0,4 s   CZERWONY: markery 86d510c66, harness wymaga --sel-pin-dir; pin 86d510c66 + sel edb8fb56: rc=1 (bramki A 82 rozbieżności, S, E: __k01a_pin_ref.ts:280:10 Expected ")" but found ">=")
  run-k01b            rc=1 19,1 s   CZERWONY: bramka F FAIL (roznice 35, ADAPT-2 rozliczone 32)
  run-k02-styles      rc=1 1,3 s    CZERWONY: asercji=14 roznic=4, dlugosc CSS pin=103530 v2=105748
  run-k03-units       rc=1 1,0 s    CZERWONY: asercji=34 roznic=11 (np. buildGrowthProgressTooltipCard: nakarmione, tempo > 0)
  run-k04b-units      rc=1 0,7 s    CZERWONY: PRZYPADKI=98 OK=94 ROZNICA=4
  run-k04c-units      rc=1 0,9 s    CZERWONY: wektory=84 zielone=80 bledne=4 (kult:brak-religii i inne)
  run-k04d-units      rc=1 0,8 s    CZERWONY: wektory=80 zielone=79 bledne=1 (kult:granice)
  run-k05a-units      rc=2 0,1 s    CZERWONY (EXIT 2): esbuild brak loadera .svg?raw w src/ui/icons/brandAssets.ts:18:26 i scienceOwlIcon.ts:6:25
  run-k05b-dto        rc=2 0,2 s    CZERWONY (EXIT 2): TypeError Cannot read properties of undefined (reading 'font_scale')
  run-k05b-units      rc=1 0,8 s    CZERWONY: Error pin cities.ts:552 != HANDEL_PCT_STEP
  Logi PRZED: /tmp/claude-0/s/978716030049/scratchpad/k-pre/ (summary-edb.txt i logi per harness).
  Uwaga do K1: przy pinach 86d510c66 i 9b019a7d8 zielone są także run-k01b, run-k02-styles i run-k03-units (9b: k01b rc=0, k02-styles rc=0), a run-k02-breakdown/k02-units/k04-units/k04-units-b2 zielone przy wszystkich trzech pinach. Nie wykorzystano tego do zmiany pinu harnessu: harness porównuje z pinem z nagłówka (edb8fb56), a zmiana pinu to zmiana oczekiwań, czego zakaz ma w dispatchu.

K2 PO:
  Zielone (5) biegną w jobie frontend-v2 jako jawne polecenia node w kroku "K-series harnesses (jsdom, pin-manifest)": run-k03 bez pinu, run-k02-breakdown, run-k02-units, run-k04-units, run-k04-units-b2 z --pin-dir (git archive pin-manifest). Wyjątki tych 5 usunięte.
  Czerwone (10) zostają w wyjątkach z powodem i linią błędu (tabela wyżej). Progi ani oczekiwania nie zmienione.
  Guard: node tools/check-dom-harness-ci.mjs → ok; harness files reached from CI: 18; run-*.mjs poza CI z wpisem: 53.

K3 czas:
  Krok CI-like (zmierzony skryptem z tą samą kolejnością poleceń i pin-dir): real 3,68 s, user 3,98 s, sys 0,54 s (w tym git archive pin-manifest i probe'y CI).
  Limit kroku: timeout-minutes 3. Limit joba: bez zmian (25 min); dodany czas ok. 4 s jest mały względem limitu.
  Nie zweryfikowano na ubuntu-latest (2 vCPU); dokładny czas trzeba odczytać z pierwszego runu CI.

K4 bramki (wszystkie zielone po commicie 0e048d337e):
  node tools/check-dom-harness-ci.mjs: rc 0. node --test tools/check-dom-harness-ci.test.mjs: pass 15 fail 0.
  actionlint .github/workflows/frontend-v2.yml: rc 0.
  node --test tools/*.test.mjs tools/i18n/*.test.mjs (w src-tauri/frontend-v2): tests 207, pass 202, fail 0 (5 pominiętych, jak wcześniej).
  node --test tools/bramki-przed-push.test.mjs: pass 66 fail 0 (po dodaniu bramki i rozbieżności; przed zmianą była jedna czerwona K2).
  node tools/i18n/check-new-code-en.mjs --base efba908e7198d4899d14549e9e9d1bf1f01650b8: 0 trafień, 22 linie w zakresie, mode=error.
  git diff --check: rc 0.
  npm run check (src-tauri/frontend-v2): rc 0.
  Testy strażników: check-frontend-ci-paths.test.mjs pass 11 fail 0; check-web-pins-ci.test.mjs pass 9 fail 0.
  Symulacja kroku CI z probe'ami: pins guard "0 naming a pin", paths guard "repo files read outside frontend-v2: 57; not covered: 0".
  Cargo nie użyto, katalog CARGO_TARGET_DIR nie powstał (nic do usunięcia). Nie uruchamiano natywnej aplikacji Tauri.

TESTY: patrz K1-K4 powyżej. Wszystkie wyniki z tego worktree, Node 22.24.0.
BLOKADY: brak. Brak realnego runu CI (to zrobi pierwszy push po autoryzacji); czas joba na runnerze nieweryfikowany.
RUNDY: 1/10.
NASTĘPNY KROK: Evaluator (weryfikacja K1-K4 na commicie 0e048d337e i tym raporcie), potem Final Control. Integracja i push tylko po READY_FOR_DEPLOY i osobnej autoryzacji.
DEPLOY/PUSH: NIE WYKONANO

NOTES dla Evaluatora:
  1. Pin: 5 zielonych wiąże się z pin-manifest (edb8fb56), zgodnie z nagłówkami harnessów. Dwa harnessy (k01b, k02-styles) są zielone przy 9b019a7d8, ale to inny pin niż ich nagłówek, więc zostają czerwone. To jest decyzja do potwierdzenia.
  2. Powody wyjątków dla k01a…k05b zawierają linie błędów z lokalnego runu; po zmianie pinu lub harnessu trzeba je odświeżyć.
  3. Opisy w bramki-przed-push.map.json i powody wyjątków są po polsku, jak reszta mapy; check-new-code-en nie znajduje w nich trafień.
