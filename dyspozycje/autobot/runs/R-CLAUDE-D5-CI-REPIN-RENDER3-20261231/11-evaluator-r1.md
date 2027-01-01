# 11-evaluator-r1 — R-CLAUDE-D5-CI-REPIN-RENDER3-20261231

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-REPIN-RENDER3-20261231
GOAL: Wpiąć verify:repin-render3 (+ :mutate) w job frontend-v2 z pobraniem refów webu (d1-render3-scope jest już na wip).
ZMIANY/COMMIT: ocenione 5c8ecc50ea0d9c8c510ce2d5a8ebd6af80ed974f (gałąź claude-wip/d5-ren3), baza 41ff601ac5. Diff względem bazy: 5 plików. Allowlista: OK (.github/workflows/frontend-v2.yml; src-tauri/frontend-v2/tools/verify-repin-render3-scope.mjs; tools/bramki-przed-push.map.json; katalog runu: 00-dispatch.md, 10-operator-r1.md). Brak zmian w gra/ i w package.json. Commit 5c8ecc50ea dodaje tylko 10-operator-r1.md; zmiany kodu są w 6378e4e7a5 (też w bazie 5c8ecc50ea).
TESTY (własny świeży worktree eval-I-REPIN-RENDER3-20261231-r1 na 5c8ecc50ea, usunięty; klon płytki file:// bez pinów, usunięty):
  - K1, przebieg lokalny: w pełnym worktree `npm run verify:repin-render3 -- --require-web` rc 0 ("OK (9 plików webu, 3 kotwic Rust)"); `npm run verify:repin-render3:mutate` rc 0 ("30/30 zabitych, negatywy 6/6").
  - K1, płytki klon BEZ pobrania pinów: bez flagi SKIP C2, rc 0 (tryb historyczny); z `--require-web` "FAIL C2 ... (--require-web: SKIP = FAIL)", rc 1; mutate rc 2 (wymaga czystego przebiegu bazowego). Czerwieni się, nie pomija — zgodnie z dispatchem.
  - K1, płytki klon po `bash .github/scripts/web-pins.sh fetch frontend-v2` (5 pinów, w tym 86d510c66 i 9b019a7d8): verify --require-web rc 0, mutate rc 0.
  - K1, strażnik pinów (symulacja CI): probe `check-web-pins-ci.probe.mjs` + `check-web-pins-ci.mjs --job frontend-v2 --log`: 25 wywołań git, 24 nazywających pin, wszystkie wpisane dla frontend-v2, rc 0.
  - K2: `node --test tools/bramki-przed-push.test.mjs` 73/73; `check-web-pins-ci.test.mjs` i pozostałe testy tools/ z 10-operator-r1 (62 testy) 62/62 pass (zgodnie z operatorem; nie powtarzane w pełni); `src-tauri/frontend-v2`: `check-frontend-ci-paths.test.mjs`, `verify-repin-r4-exclusions.test.mjs`, `verify-repin-ui3-copies.test.mjs` 90/90 pass (po `npm ci` w worktree); `npm run check` rc 0.
  - K3: actionlint rc 0; `git diff --check 41ff601ac5 5c8ecc50ea` rc 0; `git merge-tree --write-tree HEAD origin/rust-port-wip/civ3-claude-20261220` rc 0 (0 konfliktów); self-test mutacji 30/30 zabitych.
  - K2 strażnik ścieżek w CI (`check-frontend-ci-paths.mjs --dynamic <log>`, krok ostatni, `if: always()`, workflow linia ~441): symulacja probe'a odczytów (`check-frontend-ci-paths.probe.mjs`) dla nowego kroku daje rc 1: "repo files read outside frontend-v2: 406; not covered by paths: 324". Wszystkie 324 naruszenia pochodzą z `verify-repin-render3-scope.mjs` (skrypt czyta przez listowanie katalogów i odczyty pliki w rust-port/renderer/src, rust-port/client/src, rust-port/i18n/src, rust-port/view-model/src, rust-port/spike-gpu-embed/src, src-tauri/src). Brak ich w `paths:` (pull_request i push) frontend-v2.yml.
BLOKADY:
  - Defekt 1 (poniżej) sprawia, że job frontend-v2 kończy się czerwono w CI na ostatnim kroku strażnika ścieżek. Operator nie uruchomił `check-frontend-ci-paths.mjs --dynamic` na logu nowego kroku (w raporcie 10-operator-r1 brak tego dowodu).
  - Pełny dowód K1 w runnerze GitHub wymaga runu CI po pushu (poza zakresem; nie wykonano).
RUNDY: 1/10
NASTĘPNY KROK: Operator (ta sama gałąź claude-wip/d5-ren3, ID bez zmian) — naprawić defekt 1 w .github/workflows/frontend-v2.yml (paths: pull_request i push identycznie), potem ponowna ocena przez Evaluatora i Final Control.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia (do naprawy)

1. `.github/workflows/frontend-v2.yml`, sekcja `on:` → `pull_request.paths` (ok. linia 19-43) oraz `push.paths` (ok. linia 44-): brak wpisów dla odczytów nowego kroku "Weryfikator repin render-3" (ok. linia 184-190). Poprawka: dopisać w obu listach (identycznie, zgodnie z komentarzem w nagłówku "Keep pull_request and push identical"): `"rust-port/renderer/src/**"`, `"rust-port/client/src/**"`, `"rust-port/i18n/src/**"`, `"rust-port/view-model/src/**"`, `"rust-port/spike-gpu-embed/src/**"`, `"src-tauri/src/**"`, oraz `rust-port/renderer/src/core/map_style.rs` i `rust-port/renderer/src/core/merge_decor.rs` (jeśli nie są objęte katalogiem; guard ich wymaga jako osobnych linii). Dodać też odpowiedni komentarz w nagłówku pliku (ok. linia 14-15) o odczytach verifiera repin render-3 (listowanie katalogów w wiring scan). Po poprawce: ponowić symulację probe'a i `check-frontend-ci-paths.mjs --dynamic` (oczekiwane rc 0) oraz `node --test tools/check-frontend-ci-paths.test.mjs` (tools/ i src-tauri/frontend-v2/tools/).
   Uwaga: poprawka mieści się w allowliście (.github/workflows/frontend-v2.yml). Dodanie wpisów do `paths:` zmienia też wyzwalacz workflow dla zmian w renderer/view-model/client/src-tauri — to zamierzony skutek (K2: wyzwalacze).
2. Brak udokumentowanego dowodu strażnika odczytów w raporcie operatora: przy ponownym przebiegu dopisać wynik `check-frontend-ci-paths.mjs --dynamic` na logu probe'a nowego kroku (rc 0).
