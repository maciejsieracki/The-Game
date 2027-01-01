# 11-evaluator-r1 — R-CLAUDE-D5-PARTIA10-BRAMKA-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-PARTIA10-BRAMKA-20261231
GOAL: Partia 10 ma czerwony test tools/bramki-przed-push.test.mjs (K2, nr 50) po scaleniu kroków z f6f6ab21b. Każdy krok CI ma lokalną bramkę albo udokumentowaną różnicę; bez osłabiania testu.
ZMIANY/COMMIT: Oceniany commit `0e01c4b9c98889f277198b0c2d2117f2daff0b17` (gałąź claude-wip/d5-p10). Nie zmieniano kodu, nie commitowano. Świeży worktree `/tmp/claude-0/s/978716030049/scratchpad/eval-PARTIA10-BRAMKA-20261231-r1` (detached) użyty do pomiarów i usunięty po bramkach.
  Diff względem bazy 2aed559019 (16 plików, wszystkie w allowliście lub w katalogach runów tematu i z merge):
  - `tools/bramki-przed-push.map.json` (tools/**): gate `frontend-v2-harnesy-kb` +3 harnessy; +3 wpisy `rozbieznosci` dla frontend-v2.yml.
  - `.github/workflows/frontend-v2.yml` (z merge f6f6ab21b): nowe kroki run-k01b, run-k02-styles, run-k05a-units z `--pin-dir "$pin_dir"`, pin 9b019a7d (zgodny z `web-pins.sh sha repin-ui3-9b019a7d`).
  - `src-tauri/frontend-v2/tools/**` (z merge): run-k01b/k02-styles/k05a-units, mutate-*, dom-harness-ci-exceptions.json (usunięte 3 wpisy, bo harnessy są już w CI).
  - `dyspozycje/autobot/runs/R-CLAUDE-D5-PARTIA10-BRAMKA-20261231/` (dispatch, operator) oraz katalogi runów z merge (R-CLAUDE-D5-HARNESS-CZERWONE-K-A-20261231).
  - Brak zmian w `gra/`. Brak zmian w `frontend-v2.yml` poza krokami z merge.
TESTY:
- K1 (czerwień po merge bez poprawki mapy): w ba52f82f23 z mapą z bazy `node --test tools/bramki-przed-push.test.mjs` = 68 pass, 1 fail (K2, „frontend-v2.yml: job frontend-v2 runs node tools/dom-harness/run-k01b.mjs --pin-dir "$pin_dir" … no local gate … and no documented difference”). Sonda nazw skryptów `node tools/…` w frontend-v2.yml względem mapy (stan po merge) wypisała dokładnie trzy brakujące kroki: run-k01b, run-k02-styles, run-k05a-units. Lista operatora jest kompletna.
- K2 w HEAD: `tools/bramki-przed-push.test.mjs` 69/69 pass.
- K3 testy: `node --test tools/*.test.mjs tools/i18n/*.test.mjs` = 868/868 pass. `src-tauri/frontend-v2`: `node --test tools/*.test.mjs tools/dom-harness/*.test.mjs` = 316 tests, 311 pass, 5 skipped (skip z kodu, 0 fail), w tym check-dom-harness-ci.test.mjs. `node tools/check-dom-harness-ci.mjs` rc=0.
- actionlint `.github/workflows/*.yml`: rc=0. `git diff --check` (tools, .github): rc=0.
- Lokalna bramka `frontend-v2-harnesy-kb` (polecenie z mapy, cwd src-tauri/frontend-v2, pin git archive 9b019a7d): rc=0. run-k01b: WYNIK ZIELONE (X, E, F wartości+DOM roznice 0 przy 1707 przypadkach, N, P, J). run-k02-styles: asercji 14, różnic 0. run-k05a-units: porównań 6136, różnic 0. Pozostałe harnessy łańcucha (k08a…k09b) zielone.
- Mutacja 1 (usunięcie wpisu `rozbieznosci` run-k01b z mapy): K2 CZERWONE („no local gate of this workflow and no documented difference” dla run-k01b). Plik przywrócony z kopii, cmp OK, 69/69.
- Mutacja 2 (usunięcie `&& node tools/dom-harness/run-k05a-units.mjs --pin-dir …` z łańcucha bramki frontend-v2-harnesy-kb, wpis rozbieznosci zostaje): K2 ZIELONE, 69/69. Patrz ustalenie 1. Plik przywrócony z kopii, cmp OK.
- Cargo: nie uruchamiano, nie dotyczy zmian (brak zmian w Rust; CARGO_TARGET_DIR nie powstał).
- Nie uruchamiano natywnej aplikacji Tauri ani harnesów przeglądarkowych.

USTALENIA (sprawdzone sceptycznie, zakres tematu):
1. `tools/bramki-przed-push.map.json` ok. linii 720–722 (wpisy rozbieznosci run-k01b / run-k02-styles / run-k05a-units) oraz pole `polecenia` bramki `frontend-v2-harnesy-kb` (ok. linia 264): każdy z trzech harnessów ma ZARÓWNO lokalną bramkę, JAK I wpis odstępstwa. Odstępstwo samo wystarcza K2, więc usunięcie harnessu z łańcucha bramki (mutacja 2) nie czerwieni testu. Dispatch K2 preferuje lokalną bramkę, a K3 wymaga, by usunięta bramka/wpis czerwieniły test. Oczekiwana poprawka: albo usunąć trzy zduplikowane wpisy rozbieznosci (bramka pokrywa te kroki), albo dodać strażnik w bramki-przed-push.test.mjs, który wymusza obecność każdego kroku CI z `--pin-dir` w łańcuchu bramki. Wybór należy do Obrony. Uwaga: ta sama konwencja podwójnego pokrycia jest już w partii B dla run-k09a-deps/wiring/k09b (precedens), więc to nie jest błąd operatora, tylko luka w egzekwowaniu K3.
2. Uwaga niska (bez poprawki wymaganej): krok CI „K-series harnesses B” ustawia NODE_OPTIONS z READ_PROBE i WEB_PINS_PROBE; lokalna bramka tego nie odtwarza. Lokalny rc=0 nie dowodzi więc zachowania pod sondami. Nie jest to wada operatora: taka sama różnica dotyczy istniejących bramek partii B.
3. Uwaga niska (nie zweryfikowano): czas kroku w CI (limit timeout-minutes: 3, 8 harnessów z pinem w jednym kroku, w tym 3 nowe). Operator mierzył ok. 22 s dla run-k01b na tej maszynie, w CI (2 vCPU) nie zmierzono. Ryzyko przekroczenia limitu jest możliwe, ale nie jest to czerwień.
4. Atrybucja commita operatora: użyto `Co-Authored-By: Claude Haiku 5.5` zgodnie z regułą sesji (różni się od dispatchu). Zgodne z instrukcją atrybucji sesji, nie wada.
5. Zgodność z allowlistą: wszystkie zmienione pliki kodu mieszczą się w tools/**, .github/workflows/frontend-v2.yml, src-tauri/frontend-v2/tools/** lub w katalogach runów. Brak zmian w gra/, WERSJE.md, PR, push, merge do wip.

BLOKADY: Brak blokad technicznych. Ustalenie 1 jest luką w egzekwowaniu K3 (nie blokuje zielonej bramki).
RUNDY: 1/10.
NASTĘPNY KROK: Obrona (runda 1) — rozstrzygnąć ustalenie 1 (usunąć zduplikowane wpisy rozbieznosci albo dodać strażnik testowy), potem ponowny Evaluator z tym samym ID. Po Final Control i integracji orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
