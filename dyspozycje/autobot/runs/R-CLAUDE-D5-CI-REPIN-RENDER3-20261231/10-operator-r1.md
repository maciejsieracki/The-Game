STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-REPIN-RENDER3-20261231
GOAL: Wpiąć verify:repin-render3 (+ :mutate) w job frontend-v2 z pobraniem refów webu (d1-render3-scope jest już na wip).
ZMIANY/COMMIT: 6378e4e7a5c7b91a7eac601c12c3870a3e68d82c (gałąź claude-wip/d5-ren3, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-ren3), baza 41ff601ac5.
  Allowlista (commit): .github/workflows/frontend-v2.yml; src-tauri/frontend-v2/tools/verify-repin-render3-scope.mjs; tools/bramki-przed-push.map.json. Nic w gra/. Brak zmian w package.json (skrypty verify:repin-render3 i :mutate już były).
  1. frontend-v2.yml: nowy krok "Weryfikator repin render-3 (zakres, kotwice; mutacje)" po kroku "Selftest weryfikatora repin ui3d". Uruchamia przez run-logged.sh: `npm run verify:repin-render3 -- --require-web` i `npm run verify:repin-render3:mutate`. Krok używa tych samych READ_PROBE/WEB_PINS_PROBE co reszta node-kroków. Piny 86d510c667 (baza) i 9b019a7d8 (cel) są już w web-pins.tsv dla frontend-v2 i pobierane przez krok "Fetch web pin objects (testy i check)" przed tym krokiem.
  2. verify-repin-render3-scope.mjs: nowa flaga --require-web. Bez niej zachowanie bez zmian. Z nią SKIP C2 (brak refa webu) staje się FAIL (exit 1). Bez tej zmiany w czystym klonie bez pinów krok byłby zielony (exit 0 z SKIP), czyli K1 nie byłby spełniony.
  3. bramki-przed-push.map.json: nowa bramka frontend-v2-repin-render3 (verify z --require-web + mutate, wymaga obiektów obu pinów), dopisana do grupy frontend-v2 i do listy lokalnych bramek workflow frontend-v2.yml.
ZMIANY PRZED/PO (pomiar):
  PRZED: w workflow brak kroku render3. Weryfikator bez pinów (czysty płytki klon, bez fetch) zwraca "SKIP C2" i exit 0, więc bez pobrania nic nie czerwieni.
  PO, klon płytki bez fetch, z --require-web: "FAIL C2: ref webu niedostępny (--require-web: SKIP = FAIL)", exit 1. Bez flagi nadal SKIP exit 0 (tryb historyczny, nie używany w CI).
  PO, klon płytki z fetch --depth=1 obu pinów: "OK (9 plików webu, 3 kotwic Rust)", exit 0; self-test 30/30 zabitych, negatywy 6/6, exit 0.
  PO, worktree z lokalnymi pinami: to samo OK, exit 0.
TESTY:
  - actionlint -no-color (wszystkie workflow): rc 0.
  - git diff --check: czysto.
  - node --test tools/bramki-przed-push.test.mjs: 73/73 pass.
  - node --test tools/check-frontend-ci-paths.test.mjs tools/check-web-pins-ci.test.mjs tools/check-dom-harness-ci.test.mjs tools/workflows-node24.test.mjs tools/workflows-sha-pin.test.mjs tools/ci-logi.test.mjs tools/ci-persist-credentials.test.mjs tools/ci-cancel-wip.test.mjs tools/web-pins*: 62/62 pass.
  - src-tauri/frontend-v2: node --test check-frontend-ci-paths, verify-repin-r4-exclusions, verify-repin-ui3-copies: 90/90 pass.
  - npm run check (frontend-v2, po zmianach): rc 0 (verify-repin-ui3-copies niezgodnych=0, verify-repin-r4-exclusions niezgodnych=0, verify-port-completeness bez_wpisu=0).
  - Mutacja czerwieni: self-test verify:repin-render3:mutate 30/30 zabitych (7,9 s real, 5,4 s user, 2,8 s sys), exit 0.
  - merge-tree HEAD z origin/rust-port-wip/civ3-claude-20261220 (22d98831fd): 0 konfliktów, rc 0.
  - Cargo: nie uruchamiany (temat nie dotyka crate). Brak CARGO_TARGET_DIR do usunięcia.
  - Nie uruchamiano natywnej aplikacji Tauri. npm ci w src-tauri/frontend-v2 worktree wykonany (node_modules, nieśledzony).
BLOKADY:
  - Pełny dowód K1 (krok przechodzi w runnerze GitHub) wymaga runu CI po pushu. Push jest poza tym tematem, więc nie jest wykonany. Lokalny dowód: klon płytki bez pinów czerwieni, z pinami przechodzi.
  - Harnessy/kroki nie zostały uruchomione w przeglądarce (poza zakresem tematu).
RUNDY: 1/10
NASTĘPNY KROK: Evaluator (ta sama gałąź claude-wip/d5-ren3, ID bez zmian), potem Final Control. Po zgodzie orkiestrator decyduje o integracji; push tylko po osobnej autoryzacji.
DEPLOY/PUSH: NIE WYKONANO
