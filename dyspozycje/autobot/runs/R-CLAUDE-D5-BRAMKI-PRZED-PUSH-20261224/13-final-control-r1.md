# 13-final-control-r1 — R-CLAUDE-D5-BRAMKI-PRZED-PUSH-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-PRZED-PUSH-20261224
GOAL: jedno polecenie wybiera i uruchamia szybkie bramki przed pushem; mówi wprost, co przeszło, co padło i czego nie sprawdzono (kryteria K1–K9 z 00-dispatch.md).
ZMIANY/COMMIT: Final Control nie zmienia kodu i niczego nie commituje. Badany stan: abf02379a78249d9ae93d63e64d207a50d725816 (gałąź claude-wip/d5-bramki-push). Baza merge-base(HEAD, origin/rust-port-wip/civ3-claude-20261220) = 73626cdcf. Zakres 7 plików, wszystkie w allowliście: .github/workflows/code-language.yml (+1 krok), tools/bramki-przed-push.mjs, tools/bramki-przed-push.map.json, tools/bramki-przed-push.test.mjs, runs/R-CLAUDE-D5-BRAMKI-PRZED-PUSH-20261224/{00-dispatch,10-operator-r1,12-obrona-r1}.md. Brak zmian w gra/, DZIALY.md, rejestrze. Mutacje testowe były cofane kopią pliku; worktree FC usunięty. Uwaga: 11-evaluator-r1.md jest nieśledzony w worktree tematu i nie wchodzi do commitu abf02379a.
TESTY: patrz tabela K1–K9 i sekcja bramek niżej.
BLOKADY: brak blokad technicznych. Pomiar CI po pushu (K9) poza zakresem agenta. Pomiar czasu bramek cargo dla zakresów historycznych (K7) nie wykonany, patrz niżej.
RUNDY: 1/5
NASTĘPNY KROK: Operator (runda 2) usuwa ustalenie 1 (test ścieżek workflow jest pusty i mapa pomija długie bramki wywoływane przez paths workflow). Po poprawce: Evaluator, Final Control i integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO

## Weryfikacja kryteriów końca (K1–K9 z dispatchu; dopisków rund brak poza zarzutami)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 | `node tools/bramki-przed-push.mjs --plan` (domyślna baza): baza 73626cdcf (origin/rust-port-wip/civ3-claude-20261220), 7 plików, każda bramka z powodem, poleceniem i katalogiem; exit 0, "(--plan: nic nie uruchomiono)". Probe z niezacommitowaną zmianą `src-tauri/src/lib.rs` i nieśledzonym `rust-port/engine/src/zz_fc_probe.rs`: "w tym niezacommitowane lub nowe: 1", plan zawiera bridge-contract-engine. | spełnione |
| K2 | Testy mapy (workflow ↔ `lokalne`, `tylkoCI` z powodem, każdy workflow ma wpis): 32/32 pass. Test ścieżek workflow (test.mjs:295–304): PUSTY, bo `git-diff-check` (reguła `**`) trafia do każdego planu; probe nad realną mapą: `bridge-contract.yml` ścieżka `src-tauri/**` nie wywołuje ŻADNEJ lokalnej bramki tego workflow. Mutacja: usunięcie `bramki-testy` z `code-language.yml` lokalne → test K2 (:377) czerwieni się. | niespełnione w części (ustalenie 1) |
| K3 | Test K3 (test.mjs:350) pass. Plan dla `src-tauri/src/lib.rs` → `bridge-contract-engine` (katalog rust-port/engine, szybka, polecenie `cargo test --locked --test bridge_contract`). Plan dla scalenia D2-8 7369a34ba (zakres 6f5b3c098..7369a34ba) zawiera `bridge-contract-engine`. | spełnione |
| K4 | `--plan` dla `rust-port/engine/src/bridge.rs`: git-diff-check, i18n-kod-en, bridge-contract-engine, engine-clippy, engine-testy, client-clippy, src-tauri-clippy. Zależności z Cargo.toml `path=` (test K4 pass; graf: src-tauri→engine, client→engine, engine→view-model). | spełnione |
| K5 | Zakres D3-33 (27a65a1df..6f5b3c098): długie `engine-clippy`, `engine-testy`, `client-clippy`, `src-tauri-clippy` wypisane jako "NIE URUCHOMIONO (dluga; zrobi CI albo --pelne)". Pełne uruchomienie 7-plikowego zakresu: "szybkie zielone", bez "wszystko zielone" (bo brak długich bramek w planie). Długa bramka `bridge-contract-cjs` NIE pojawia się w planie dla `src-tauri/**` mimo że `bridge-contract.yml` ma tę ścieżkę w `paths` (ustalenie 1). | niespełnione w części (ustalenie 1) |
| K6 | Probe end-to-end: `bramki-testy` z poleceniem `process.exit(3)` → `[CZERWONA]`, pozostałe 5 bramek nadal biegło i zwróciło ZIELONA, exit 1, "WYNIK: CZERWONA". Frontend bez node_modules → "NIE SPRAWDZONO, brak src-tauri/frontend-v2/node_modules". Nieistniejący program → "NIE SPRAWDZONO, brak polecenia npmx-no-such-tool (kod 127)". Mutacja usunięcia `narzedzia: ["npm"]` → test K6 czerwieni się. Temp dir cargo: `cargoTargetProvider` usuwa tylko katalog utworzony przez skrypt (test :258 pass). Nie zmierzono przebiegu cargo z realnym CARGO_TARGET_DIR. | spełnione (z wyjątkiem nieuruchomionego przebiegu cargo) |
| K7 | Plan + czas planu (4 rdzenie, load 1.21), trzy zakresy: (1) D2-8 6f5b3c098..7369a34ba, 18 plików, 0.61 s, szybkie: git-diff-check, i18n-kod-en, bridge-contract-engine, frontend-v2-typecheck; długa: src-tauri-clippy. (2) D3-33 27a65a1df..6f5b3c098, 8 plików, 0.19 s, szybkie: git-diff-check, i18n-kod-en, bridge-contract-engine; długie: engine-clippy, engine-testy, client-clippy, src-tauri-clippy. (3) D2-46 ee5e0c7d0..27a65a1df, 21 plików, 0.69 s, szybkie: git-diff-check, i18n-kod-en, frontend-v2-typecheck; długa: src-tauri-clippy. | częściowo: plan i czas planu zmierzone; czas bramek (w tym czerwony bridge_contract dla D2-8) nie zmierzony, patrz sekcja "Nie zmierzono" |
| K8 | `node --test` w jednym istniejącym kroku `code-language.yml` (diff +5 linii, 1 krok), brak zmian package.json, opis użycia w nagłówku `tools/bramki-przed-push.mjs` (linie 1–20). | spełnione |
| K9 | Przebieg CI po pushu wykonuje dział; agent FC go nie mierzy. | NIE WYKONANO (nie mierzalne przez agenta, nie jest DECISION_REQUIRED) |

Bramki z listy dispatchu, uruchomione na abf02379a (domyślny run, zakres 7 plików, 2.1 s, 4 rdzenie):
- `node --test tools/bramki-przed-push.test.mjs`: 32/32 pass (ZIELONA).
- `actionlint -no-color` (/usr/local/bin/actionlint): ZIELONA.
- `node tools/cargo-locked-check.mjs` (z testem): ZIELONA.
- `node tools/i18n/check-new-code-en.mjs --mode warn --base 73626cdcf`: ZIELONA.
- `git diff --check 73626cdcf`: ZIELONA.
- `rust-lint-coverage` (z testem): ZIELONA.
- Dodatkowo: `node --test tools/i18n/check-new-code-en.test.mjs`: 60/60 pass.

Nie zmierzono (osobno, z powodem):
- K7 czas bramek cargo dla zakresów historycznych: budowa cargo wykraczała poza tę rundę (koszt i obciążenie 4 rdzeni przy równoległych tematach). Dlatego czerwony bridge_contract dla D2-8 nie został odtworzony przeze mnie; zmierzono wyłącznie, że plan go dobiera.
- K9 przebieg CI po pushu: poza zakresem agenta.
- Raporty agentów (10-operator-r1.md, 12-obrona-r1.md) nie były czytane zgodnie z zakazem z dispatchu; patrz zarzut 3.

## Orzeczenia per zarzut

1. NAPRAW (zweryfikowane). Przed poprawką plan dla `rust-port/renderer/tools/web_compare/engine_inputs/src/main.rs` miał bezBramki pusty. Po poprawce (`ogolna: true` przy git-diff-check map.json:171 i i18n-kod-en map.json:177; `coded` w planGates mjs:208–209) plan daje bezBramki = [ten plik] i uwagę "crate rust-port/renderer/tools/web_compare/engine_inputs bez bramki kodowej: ...". Test K5 (test.mjs:369) czerwieni się, gdy usunę `ogolna` z git-diff-check (mutacja c). Testy :153, :166, :172, :177 zgodne z opisem.
2. NAPRAW (zweryfikowane). Nieistniejący program → NIE SPRAWDZONO z nazwą (mjs:402–404), `narzedzia: ["npm"]` w frontend-v2-typecheck (map.json:75), brak node_modules → NIE SPRAWDZONO. Test :227 i :389 zgodne z opisem (mutacja b czerwieni :389). Patrz też ustalenie 2 (nit o treści powodu).
3. NAPRAW (fakt potwierdzony, treść nie czytana). Plan dla `rust-port/engine/src/bridge.rs` = git-diff-check, i18n-kod-en, bridge-contract-engine, engine-clippy, engine-testy, client-clippy, src-tauri-clippy. renderer-clippy nie występuje, więc zdanie z 10-operator-r1.md był fałszywy. Commit abf02379a zmienia w tym pliku 1 linię (stat commitu). Brzmienia poprawionego zdania nie sprawdzałem, bo katalog raportów nie jest czytany przez FC; orkiestrator lub Evaluator potwierdza.
4. NAPRAW (zweryfikowane). `code-language.yml` lokalne zawiera `bramki-testy` (map.json:272). Krok `node --test tools/bramki-przed-push.test.mjs` istnieje w workflow (diff +5). Test K2 (:377) czerwieni się po usunięciu wpisu (mutacja a). Liczby "7 testów" nie weryfikowałem.

## Nowe ustalenia (nie były zarzutami)

Ustalenie 1 (ważne; K2/K5): test ścieżek workflow nie może się czerwienić, a mapa pomija długie bramki wywoływane przez ścieżki CI.
- Miejsce: tools/bramki-przed-push.test.mjs:295–304 (test "every path of every workflow selects at least one gate (K2)") oraz tools/bramki-przed-push.map.json:168–174 (reguła `**` → git-diff-check, ogólna).
- Dowód: git-diff-check trafia do każdego planu, więc `plan.gates.length > 0` jest zawsze prawdziwe. Probe nad realną mapą (ścieżki z paths, próbka sampleFromGlob, plan):
  - bridge-contract.yml `src-tauri/**` (paths w .github/workflows/bridge-contract.yml:31) → git-diff-check, i18n-kod-en, src-tauri-clippy. Brak bridge-contract-cjs (długa, lokalny odpowiednik wg map.json:265–267) i brak bridge-contract-engine. To samo dla `rust-port/client/**`, `rust-port/renderer/**`, `rust-port/i18n/**`, `locales/**`, a dla `src-tauri/src/...` oraz `tests/...` pozostaje tylko część.
  - frontend-v2.yml `src-tauri/src/gpu3d/testdata/*.json` oraz `rust-port/engine/data/*.json` → bez frontend-v2-typecheck.
  - rust-engine.yml `rust-port/i18n/**` → bez engine-clippy i engine-testy.
- Skutek: zmiana `src-tauri/tauri.conf.json` albo `src-tauri/src/gpu3d/*.rs` uruchamia w CI bridge-contract.yml (długą probę powłoki ok. 20 min), a lokalny plan milczy: ani nie wypisuje tej bramki jako NIE URUCHOMIONO, ani nie ostrzega. To ta sama klasa błędu, którą temat ma usunąć (D5 poz. 50).
- Poprawka oczekiwana:
  (a) test ścieżek ma wymagać, by każda ścieżka `paths` workflow wywoływała co najmniej jedną bramkę z `lokalne` tego workflow (ogólne reguły się nie liczą);
  (b) wyjątki tylko jawnie w mapie z powodem: ścieżki samego workflow i workflowy tylko-CI (tauri-windows-check.yml, tauri-gpu3d.yml, tauri-windows.yml, ścieżki spoza zakresu lokalnych bramek);
  (c) uzupełnić regułami mapę dla bridge-contract.yml (src-tauri/** i pozostałe ścieżki → bridge-contract-cjs jako długa), frontend-v2.yml i rust-engine.yml;
  (d) dodać test na realnej mapie: plan dla `src-tauri/tauri.conf.json` (albo `src-tauri/src/gpu3d/...`) musi wymienić bridge-contract-cjs jako długą.
  Czy `bridge-contract-engine` ma iść dla `src-tauri/**` poza `lib.rs` jest decyzją techniczną Obrony: test kontraktu czyta tylko `src-tauri/src/lib.rs` (rust-port/engine/tests/bridge_contract.rs:19). Nie jest to decyzja produktowa.

Ustalenie 2 (nit, bezpieczny kierunek): tools/bramki-przed-push.mjs:402–404 zgłasza każdy kod 127 z wnętrza polecenia jako "brak polecenia <program>". Gdy np. skrypt npm woła nieobecne tsc, powód jest mylący. Wynik NIE SPRAWDZONO jest poprawny, więc nie zmienia werdyktu. Opcjonalnie: rozróżnić kod 127 wprost zwrócony przez program od braku programu.

## Sumarycznie

- Zarzuty 1–4: NAPRAW (zweryfikowane mechanicznie, z mutacjami potwierdzającymi testy).
- Nowe ustalenie 1: realna wada K2/K5, wymaga kolejnej rundy. Stąd FAIL, defenseNeeded=true.
- Ustalenie 2: nit, opcjonalnie.
- DO DECYZJI CZŁOWIEKA: brak.
- DEPLOY/PUSH: NIE WYKONANO.
