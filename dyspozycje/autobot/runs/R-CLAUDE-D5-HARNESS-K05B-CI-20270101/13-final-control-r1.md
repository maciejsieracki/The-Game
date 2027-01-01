STATUS: PASS
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-K05B-CI-20270101
GOAL: Poz. 225: wpiąć harnessy K05B (dto, units, copies) w CI (frontend-v2) i lokalną bramkę.
ZMIANY/COMMIT: stan ea2846041f84e5ff1f9c98e7fac982473f898e92 (gałąź claude-wip/d5-k5ci), baza 0643efaac2351bed4008dba49d67c360999d00c0 (merge-base z origin/rust-port-wip/civ3-claude-20261220 = baza). Commity tematu: f951b7416b (CI + bramka), a76f6ce53d (dispatch), ea2846041f (dopisek do dispatchu). Zakres diff (3 pliki kodu + katalog runu):
  - .github/workflows/frontend-v2.yml (+20): krok "K05B harnesses" z pin repin-r4-07d2fbd7 (web-pins.sh sha, git archive gra/src gra/data)
  - src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json (-2): usunięte wyjątki run-k05b-dto.mjs i run-k05b-units.mjs
  - tools/bramki-przed-push.map.json (+28 / -1): bramka frontend-v2-harnesy-kc, wpis w "lokalne", rozbieżności dla kroku CI
  - dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-K05B-CI-20270101/00-dispatch.md (katalog runu)
  Allowlista (.github/**, tools/**, src-tauri/frontend-v2/tools/**, katalog runu): zachowana. Brak zmian w gra/. Brak zmian w web-pins.tsv (pin repin-r4-07d2fbd7 już jest w nim dla frontend-v2, linia 9). git diff --check 0643efaa..HEAD: czysto (exit 0). Brak merge, push, PR.
TESTY:
  Worktree przeglądu: /tmp/claude-0/s/978716030049/scratchpad/fc-HARNESS-K05B-CI-20270101-r1 (detached na ea2846041f, usunięty po przeglądzie). npm ci --ignore-scripts w src-tauri/frontend-v2 (rc 0). Cargo nieuruchamiany (zmiana nie dotyka Rust), CARGO_TARGET_DIR nie użyty.
  Tabela kryteriów końca (K1-K3 z dispatchu; dopisek r1 nie dodaje kryteriów):

  | kryterium | pomiar (polecenie i wynik) | wynik |
  |---|---|---|
  | K1a: pin 07d2fbd72 zgodnie z web-pins.tsv | `bash .github/scripts/web-pins.sh sha repin-r4-07d2fbd7` -> 07d2fbd72f758705f8e1d59cc4968027ffbafe75, rc 0; tsv linia 9: repin-r4-07d2fbd7 \| frontend-v2,rust-engine,web-compare | spełnione |
  | K1b: kroki CI uruchamiają dto, units, copies | frontend-v2.yml linie 331-348: run-logged.sh dom-k05b-dto node tools/dom-harness/run-k05b-dto.mjs; dom-k05b-units ... run-k05b-units.mjs --pin-dir "$pin_dir"; verify-k05b-copies ... --pin-dir "$pin_dir"; `actionlint .github/workflows/frontend-v2.yml` -> rc 0 | spełnione |
  | K1c: run-k05b-dto na stanie | `node tools/dom-harness/run-k05b-dto.mjs` -> "DTO K05A: sprawdzeń 16, błędów 0", EXIT 0 | spełnione |
  | K1d: run-k05b-units na pinie | `node tools/dom-harness/run-k05b-units.mjs --pin-dir <pin 07d2fbd72>` -> "comparisons 384, differences 0, trivial 0, registry folds 40", EXIT 0 | spełnione |
  | K1e: verify-k05b-copies na pinie | `node tools/dom-harness/verify-k05b-copies.mjs --pin-dir <pin>` -> "VERIFY K05B: OK", testy NEG FAIL/OK zgodne, EXIT 0 | spełnione |
  | K1f: przestarzałe wyjątki usunięte | diff: dom-harness-ci-exceptions.json -2 (run-k05b-dto, run-k05b-units); brak wpisu dla run-k05b-copies (nie był wyjątkiem) | spełnione |
  | K1g: kontrola negatywna (czerwień łapie regresję) | `node tools/dom-harness/mutate-k05b-dto.mjs` -> mutantów 8, zabitych 8, przeżytych 0, EXIT 0; `node tools/dom-harness/mutate-k05b-units.mjs --pin-dir <pin>` -> mutantów 91, zabitych 91, przeżytych 0, EXIT 0; NEG w verify-k05b-copies (usunięty komentarz, podwójny export, B-2 new difference) -> FAIL | spełnione |
  | K2a: lokalna bramka w mapie odpowiada krokom CI | map: frontend-v2-harnesy-kc, polecenia: run-k05b-dto bez pinu, run-k05b-units i verify-k05b-copies z --pin-dir (git archive 07d2fbd72), te same straże (check-web-pins-ci, check-frontend-ci-paths --dynamic); JSON poprawny (`node -e JSON.parse` ok); `node tools/bramki-przed-push.test.mjs` -> 89 ok, 0 not ok, BP_EXIT 0 (czas ~568 s) | spełnione |
  | K2b: długość bramki (reguła D5-165, nie osłabiać) | kc ma "szybka": true, bez Chromium i bez Playwright; `node tools/bramki-dlugie.test.mjs` w zestawie tools/*.test.mjs -> rc 0 | spełnione |
  | K2c: mutanty nie muszą być w CI | mutate-k05b-* nie występują w frontend-v2.yml ani w wpisie kc | spełnione (wymóg negatywny) |
  | K3a: WSZYSTKIE tools/*.test.mjs zielone osobno | pętla `node <plik>` po tools/*.test.mjs, tools/i18n/*.test.mjs, src-tauri/frontend-v2/tools/*.test.mjs (w tym check-web-pins*, check-frontend-ci-paths*): 0 FAIL. Jedyny wynik rc 124 (timeout 300 s) dotyczył tools/bramki-przed-push.test.mjs; po przedłużeniu limitu do 900 s: rc 0, 89 ok. Jest to czas testu (~9,5 min), nie czerwień | spełnione |
  | K3b: testy strażników frontendu | check-web-pins-ci.test.mjs, check-frontend-ci-paths.test.mjs, web-pins.test.sh zawarte w zestawie powyżej; zielone | spełnione |
  | K3c: actionlint 0 | `actionlint .github/workflows/frontend-v2.yml` -> rc 0 | spełnione |
  | K3d: git diff --check czysto | `git diff --check 0643efaa..ea2846041f` -> rc 0 | spełnione |
  | K3e: bramka języka 0 trafień | `node tools/i18n/check-new-code-en.mjs --base 0643efaac2351bed4008dba49d67c360999d00c0 --head ea2846041f84e5ff1f9c98e7fac982473f898e92` -> "new-code-en: 0 hit(s); 0 warning(s); 20 in-scope added line(s) in 1 file(s) checked", EXIT 0 | spełnione |

  Kryteria niemierzalne: brak. Ciąg uruchomienia CI (GitHub Actions) nie został odpalony — zgodnie z dispatchem agenci nie uruchamiają rerunów CI; zgodność z CI oceniona przez odtworzenie kroków lokalnie i przez actionlint.

BLOKADY: brak. Uwaga środowiskowa (nie blokada): tools/bramki-przed-push.test.mjs trwa ~9,5 min i przekracza domyślny limit 300 s narzędzia; to nie jest wada tematu.
ZARZUTY / ODPOWIEDZI: brak zarzutów (dispatch: "brak"); brak odpowiedzi (zarzut bez odpowiedzi = PRZYJMUJĘ, brak takich pozycji). Orzeczenia per zarzut: nie dotyczy.
UWAGI NIEBLOKUJĄCE: dopisek r1 pkt 1 (gałąź kc) — zmiana map dodaje frontend-v2-harnesy-kc do "lokalne"; zgodnie z dopiskiem kc działa jak kb. Nie jest to wada, bez poprawki.
RUNDY: 1/10
NASTĘPNY KROK: integracja orkiestratora (poza Final Control) na podstawie tego raportu; PASS nie jest READY_FOR_DEPLOY.
DEPLOY/PUSH: NIE WYKONANO
