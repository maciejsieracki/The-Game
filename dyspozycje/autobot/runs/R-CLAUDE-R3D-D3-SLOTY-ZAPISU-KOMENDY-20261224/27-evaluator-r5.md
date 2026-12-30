# Evaluator r5/5 — R-CLAUDE-R3D-D3-SLOTY-ZAPISU-KOMENDY-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: PROCESS
TEMAT: R-CLAUDE-R3D-D3-SLOTY-ZAPISU-KOMENDY-20261224
GOAL: tests/bridge_contract.cjs zielony na wip; rozjazd listy komend powłoki z obiema listami testów wykrywa szybka bramka lokalna przed pushem; dopisek 28: strażnik `--dynamic` (paths frontend-v2.yml) zielony po poprawce, czerwony przed nią.
ZMIANY/COMMIT: ocenianym commitem jest 627447a74bf159b9016a5bf018bbad473e451ec1 (gałąź claude-wip/d3-sloty5, ponad 371d800c54). Oceniany zakres: względem e5fad4d3f (aktualna głowa wip) 8 plików, +209:
- tests/bridge_contract.cjs (+13: sześć nazw save_slots::* w EXPECTED_TAURI_HANDLERS, tryb `--handlers-only` wcześnie wychodzący przed pierwszym cargo, kontrole negatywne nietknięte);
- tools/bramki-przed-push.map.json (+12: bramka `bridge-contract-listy-komend`, szybka, `node tests/bridge_contract.cjs --handlers-only`; reguła dla src-tauri/src/lib.rs, tests/bridge_contract.cjs, rust-port/engine/tests/bridge_contract.rs; dopisek 28: `src-tauri/src/lib.rs` we wzorcach reguły frontend-v2.yml);
- tools/bramki-przed-push.test.mjs (+10: test K3b, tylko nowa bramka);
- .github/workflows/frontend-v2.yml (+3: `"src-tauri/src/lib.rs"` w `paths` push i pull_request, plus linia komentarza w nagłówku, patrz ustalenie 1);
- runs/ tego ID: raporty 26, 27 (dispatch), 28 (dopisek), 29 (operator). Bez zmian w src-tauri/**, rust-port/**, gra/, WERSJE.md, playbook.json.
Scalenie 90e46e6eea (wip e5fad4d3f) jest czyste: `git diff e5fad4d3f 90e46e6eea` pokazuje wyłącznie pliki tematu. Diff względem bazy aef7678de (94 pliki) zawiera zmiany z tego scalenia wip, nie zmiany tematu.
Diff whitespace: `git diff --check` dla tematu i dla r5 czysty. Znaki spoza ASCII w dodanych liniach kodu: brak.

TESTY (świeży worktree `eval--ZAPISU-KOMENDY-20261224-r5` na 627447a74b, usunięty na końcu; mutacje w osobnym worktree `eval-mut-r5`, też usunięty):

Kryterium 1 — pełny `node tests/bridge_contract.cjs`: EXIT=0. Wynik: cargo test probe 66 passed; probe powłoki `1 passed`; "frontend contract: PASS"; "tauri shell behavioral probe: PASS (registration/event mutation controls)"; "bridge contract tests: PASS". Log: scratchpad/kontrola/bridge-full.log.

Kryterium 2 — `cargo test --test bridge_contract` w rust-port/engine (`--locked --offline`): `test result: ok. 66 passed; 0 failed`. Ta sama komenda jest pierwszym krokiem pełnego przebiegu z kryterium 1 (linia 91 logu); osobnego przebiegu nie powtarzano.

Kryterium 3 — szybka bramka:
- `node tests/bridge_contract.cjs --handlers-only` na 627447a: EXIT=0, "bridge contract handler lists: PASS (--handlers-only)", "tauri shell behavioral probe: NOT RUN (--handlers-only)".
- Mutacja M1 (usunięte `'gpu3d_input'` z cjs): EXIT=1, "Tauri handler list differs from EXPECTED_TAURI_HANDLERS".
- Mutacja M2 (dopisane `unknown_probe` w generate_handler! w lib.rs): EXIT=1, ten sam komunikat.
- Mutacja M3 (usunięte `"save_slots::set_last_played"` w rust-port/engine/tests/bridge_contract.rs): EXIT=1, "rust bridge_contract.rs handler list differs".
- `node tools/bramki-przed-push.mjs --plan` z zmianą lib.rs: bramka `bridge-contract-listy-komend` (szybka) wybrana; test K3b wybiera ją dla trzech plików.
- Mutacje zrobione w kopii worktree; oryginał czysty (git status pusty).

Kryterium 4 — `node tools/bramki-przed-push.mjs`: EXIT=0, zielone: bramki-testy, git-diff-check, i18n-kod-en, actionlint, cargo-locked, msrv-spojnosc, rust-lint-coverage, rust-testy-po-lint, bridge-contract-listy-komend, frontend-v2-szybkie (typecheck, typecheck:harness, check, harness:i18n, mutacje), frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy. Uwaga środowiskowa: bez actionlint w PATH skrypt kończy się kodem 2 (NIESPRAWDZONO). Narzędzia zainstalowane poza repo (venv w scratchpad/kontrola/al-venv: actionlint-py, shellcheck-py), wtedy actionlint: EXIT=0. `node --test tools/bramki-przed-push.test.mjs`: 66 pass, 0 fail. Długie bramki nieuruchomione lokalnie, jak w planie: frontend-v2-testy-node, bridge-contract-cjs (uruchomiony osobno w kryterium 1), harness mapa-duza i newgame (Chromium, tylko CI).

Kryterium 5 — allowlista: zakres tematu mieści się w allowliście z dopiskiem 28 (patrz ZMIANY/COMMIT); jedyne odstępstwo to linia komentarza (ustalenie 1).

Kryterium 6 — odtworzenie kroku CI z probe i `--dynamic` (npm ci w src-tauri/frontend-v2, NODE_OPTIONS = probe odczytu i probe git pinów, `node --test` na 85 plikach *.test.mjs z src i tools):
- Przebieg na 627447a: 794 testy, 792 pass, 1 fail, 1 skipped. Jedyny fail: `src/main.newgame-error.test.mjs`, SIGABRT, "JavaScript heap out of memory" (limit ok. 2 GB). Ustalenie poza zakresem: patrz Uwagi.
- Log odczytów: 82 458 linii; wpis `src-tauri/src/lib.rs` czytany przez `src/controller/saveSlots.test.mjs`.
- PRZED poprawką (workflow z 9acf601faf, ten sam log, ścieżki przepisane na worktree mut): `check-frontend-ci-paths --dynamic` EXIT=1, "read outside paths: src-tauri/src/lib.rs (read by src/controller/saveSlots.test.mjs); add to paths ... "src-tauri/src/lib.rs"". CZERWONY.
- PO poprawce (627447a): EXIT=0, "not covered by paths: 0", "check-frontend-ci-paths: ok". ZIELONY.
- Testy samego strażnika: `tools/check-frontend-ci-paths.test.mjs` + `tools/check-dom-harness-ci.test.mjs`: 26 pass, 0 fail.
- Mapa: `--handlers-only`, bramki i K3b jak wyżej.
Uwaga: `main.newgame-error.test.mjs` przechodzi samodzielnie bez probe (21/21). Z samym probe (bez reszty plików) pada z OOM (18 pass, 1 fail). Pliki frontu tematu nie zmieniają się w commitach tematu, więc to nie jest regresja tego commita.

Kryterium 7 — dlaczego bramki rundy 4 tego nie wykryły: potwierdzone wg kodu. Ostatni krok frontend-v2.yml (linia 269) uruchamia `--dynamic` na logu probe, który powstaje tylko w przebiegu CI. Lokalna bramka `frontend-ci-sciezki-testy` testuje tylko strażnika i jego 11 testów. Pełny `node --test` z probe jest tylko w `--pelne`. Żadna z lokalnych bramek rund 2-4 nie uruchamiała więc `--dynamic`. Odpowiedź z raportu operatora 29 jest zgodna z kodem. (Data wejścia `saveSlots.test.mjs` do repo, 816ba8a50c, nie była weryfikowana.)

Punkt 3 dispatchu — rozjazd nazw: `save_slots::*` występuje w lib.rs (generate_handler!, linie 464-469), rust-port/engine/tests/bridge_contract.rs (1722-1727), tests/bridge_contract.cjs (81-86) — zgodnie. `src-tauri/src/save_slots_tests.rs:574-579` ma własną listę sześciu nazw (SAVE_COMMANDS, bez prefiksu) do testu źródłowego; nie jest to lista rejestracji i jest zgodna z sześcioma nazwami. Nie znaleziono innej przypiętej listy w .github/ ani tools/. Brak rozjazdu do naprawy.

BLOKADY: brak blokad kryteriów 1-7 dla zakresu tematu. Odstępstwo formalne: ustalenie 1.

UWAGI (poza zakresem tematu, nie ustalenia do naprawy tutaj):
- Node 22 domyślnie ma ok. 2 GB heap w tym środowisku; `main.newgame-error.test.mjs` pod probe przekracza limit. Na CI (inny runner) może nie wystąpić. Pre-existing, nie wynika z tego commita. Operator uruchomił z `--max-old-space-size=4096`: 795/796 pass.
- Stopka commitów: dispatch wymaga `Co-Authored-By: Claude <noreply@anthropic.com>` bez nazwy modelu, a commity mają `Claude <model>` (zgodnie z regułą atrybucji sesji). Informacyjnie, do rozstrzygnięcia przez orkiestratora.
- Kryterium 6 nie przeszło przez pełny CI (brak Chromium/Playwright lokalnie); tylko kroki node.

RUNDY: 5/5 (ostatnia runda tematu; rundy 6 nie ma). Wynik tej rundy: PASS-WITH-NOTES.

NASTĘPNY KROK: Obrona usuwa linię komentarza `frontend-v2.yml:15` albo jawnie akceptuje ją w Final Control; potem Final Control na commicie wynikowym; integracja i deploy/push dopiero po osobnej autoryzacji.

DEPLOY/PUSH: NIE WYKONANO (brak pusha, merge, PR, uruchomienia natywnej aplikacji Tauri; gra/ nietknięta; web tylko przez git show).

USTALENIA DO NAPRAWY:
1. .github/workflows/frontend-v2.yml:15 — dodana linia komentarza `# src-tauri/src/lib.rs: src-tauri/frontend-v2/src/controller/saveSlots.test.mjs reads the command list of the Tauri shell from it.` Dispatch dopuszcza w tym pliku „tylko te dwa wpisy” (paths push i pull_request). Oczekiwana poprawka: usunąć linię 15 (hunk `@@ -12,6 +12,7 @@`) albo jawnie zaakceptować w Final Control. Nie wpływa na wynik bramek.
