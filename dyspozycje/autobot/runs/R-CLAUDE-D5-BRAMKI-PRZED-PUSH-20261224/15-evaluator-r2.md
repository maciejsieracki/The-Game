# 15-evaluator-r2 — R-CLAUDE-D5-BRAMKI-PRZED-PUSH-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-PRZED-PUSH-20261224
GOAL: Niezależnie zweryfikować commit 93a04a60b81bd2df476b6a70294e404f00e6eacd (gałąź claude-wip/d5-bramki-push) względem kryteriów K1–K9 z dispatchu, allowlisty i raportów Operatora r2 / Obrony r1. Bez poprawek kodu, bez commitów, bez push, merge, PR i zmian w gra/.
ZMIANY/COMMIT: Commit 93a04a60b (baza 73626cdcf). Zakres diffu = 8 plików, wszystkie w allowliście: `.github/workflows/code-language.yml` (+5, jeden krok `node --test tools/bramki-przed-push.test.mjs`), `tools/bramki-przed-push.mjs` (nowy), `tools/bramki-przed-push.map.json` (nowy), `tools/bramki-przed-push.test.mjs` (nowy), `runs/.../00-dispatch.md`, `10-operator-r1.md`, `12-obrona-r1.md`, `14-operator-r2.md`. Brak zmian w gra/, src-tauri/, rust-port/, locales/, tests/. Nie zmieniałem kodu topicu.
TESTY:
- `node --test tools/bramki-przed-push.test.mjs` na 93a04a60b: 34 pass, 0 fail (zgodnie z raportem Operatora r2).
- Mutacja: mapa z commita 435892878 (r1) z testami r2: 5 niepowodzeń (K2 ścieżki workflow, K2 tauri.conf.json, K5 engine_inputs, K2 node --test, K6 npm). Potwierdza, że nowe testy łapią dziurę z r1.
- Realny przebieg `node tools/bramki-przed-push.mjs --cel-cargo <katalog>` (domyślna baza = merge-base z origin/rust-port-wip/civ3-claude-20261220 = 73626cdcf): bramki-testy ZIELONA (real 0,7 s, user 0,5 s), git-diff-check ZIELONA (0,2 s), i18n-kod-en ZIELONA (0,1 s), actionlint ZIELONA (0,2 s), cargo-locked ZIELONA (1,4 s), rust-lint-coverage ZIELONA (0,2 s). Exit 0, 4 s wall. Obciążenie 6,50 na 4 rdzeniach (maszyna współdzielona).
- `actionlint` i `git diff --check` na repo: zielone (przez bramki powyżej).
- Probe K3 (tymczasowy komentarz dopisany do src-tauri/src/lib.rs, po pomiarze przywrócony, cmp OK): tool wybrał bridge-contract-engine, uruchomił `cargo test --locked --test bridge_contract` w rust-port/engine i zgłosił [CZERWONA], kod 101, WYNIK: CZERWONA, exit 1. Działa zgodnie z K3/K6.
- Brak narzędzi w PATH (PATH bez /usr/local/bin i bez ~/.cargo/bin): actionlint i cargo-locked = NIE SPRAWDZONO z nazwą, WYNIK: NIEPELNY, exit 2, nie zielone. K6 OK.
- Historyczne zakresy (plan narzędziem r2; każdy w tymczasowym worktree z kopią tools/ — patrz BLOKADY): R1 7369a34ba (baza 6f5b3c098): bridge-contract-engine wybrany (K3 na historii), długie: bridge-contract-cjs, src-tauri-clippy. R2 d4df7c63b (baza e03524244): git-diff-check, i18n-kod-en, bez długich. R3 4ef41dfb5 (baza 992fa0757): bridge-contract-engine, frontend-v2-typecheck, długie: bridge-contract-cjs, engine-clippy, engine-testy, view-model-clippy, client-clippy, renderer-clippy, renderer-testy, src-tauri-clippy.
- Pomiar bridge_contract na 93a04a60b (`cargo test --locked --test bridge_contract`, zimny build, prywatny CARGO_TARGET_DIR, CARGO_INCREMENTAL=0 i CARGO_PROFILE_*_DEBUG=0): 56 passed, 1 FAILED (`tauri_shell_wires_the_same_command_and_event_contract`, tests/bridge_contract.rs:1623: „only engine_command dispatches to the engine”), real 199 s, rc=101. Patrz obserwacja poza zakresem.
BLOKADY:
- Brak blokad technicznych. Nie uruchomiono `--pelne`, bridge-contract-cjs (probe Tauri, ok. 20 min), frontend-v2-typecheck (brak node_modules; bramka poprawnie zgłasza NIE SPRAWDZONO).
- Zapis w topicu: raport 15-evaluator-r2.md jest nowym, niezacommitowanym plikiem w worktree tematu (jak 11-evaluator-r1.md i 13-final-control-r1.md). Nie dodawać do commita bez decyzji orkiestratora.
- Sprzątanie: worktree ewaluacji usunięty; tymczasowe worktree historyczne usunięte; katalog Cargo `.target-eval-r2` (utworzony przez mój przebieg `--cel-cargo` wewnątrz worktree tematu) usunięty. Worktree tematu: tylko untracked 11/13/15; brak zmian tracked.

## USTALENIA (do naprawy przez Operatora r3, ten sam TEMAT i gałąź)

1. [ważne, K2/K4] Crate `rust-port/renderer/tools/web_compare/engine_inputs` nie ma żadnej bramki, a CI robi tam fmt i clippy.
   - Fakt: `.github/workflows/rust-lint.yml:115-140` (job `web-compare-engine-inputs`) uruchamia `cargo fmt --all -- --check` i `cargo clippy --locked --all-targets -- -D warnings` w `rust-port/renderer/tools/web_compare/engine_inputs` (osobny [workspace], `civ-engine = { path = "../../../../engine" }`).
   - Mapa: `tools/bramki-przed-push.map.json:278-281` ma `"bramki": []` i powód „testowane tylko przez rust-renderer.yml, a ten krok wymaga zbudowanej strony web (CI)”. Dla fmt/clippy powód jest nieprawdziwy (rust-renderer.yml nie robi tu fmt/clippy). W `workflowy."rust-lint.yml".lokalne` (map:323) brak tego joba.
   - Scenariusz: zmiana w `rust-port/engine/src/...`, która łamie clippy -D warnings w engine_inputs. `--plan` pokazuje client-clippy i src-tauri-clippy, ale nie engine_inputs. Nota o pustej liście jest dodawana tylko dla crate będącego właścicielem pliku (`tools/bramki-przed-push.mjs:220`), nie dla zależnych (pętla `:223-224`), więc brak jakiejkolwiek uwagi. Podsumowanie: „WYNIK: wszystkie wybrane bramki zielone” (`:269`). CI pada później, czyli dokładnie problem z tematu.
   - Test K2 nie łapie tego, bo sprawdza ścieżki `paths:` workflow, a nie joby. Ścieżka `rust-port/renderer/**` przechodzi tylko dlatego, że client-clippy zależy od renderera.
   - Poprawka: (a) dodać bramkę np. `engine-inputs-clippy` (katalog `rust-port/renderer/tools/web_compare/engine_inputs`, `cargo fmt --all -- --check` + `cargo clippy --locked --all-targets -- -D warnings`) do wpisu crate i do `workflowy."rust-lint.yml".lokalne`, skorygować powód; (b) w `planGates` zgłaszać notę także dla zależnych crate z pustą listą bramek; (c) dodać test, który dla każdego joba workflow z `working-directory` sprawdza odpowiednik w lokalnych bramkach tego workflow.

2. [ważne, K5] Workflowy CI-only nie pojawiają się w planie. K5 wymaga, żeby długie bramki (gpu3d, przeglądarka) były w planie jako „NIE URUCHOMIONO, zrobi CI”.
   - Fakt: `tylkoCI` i `workflowy` nie są użyte w `tools/bramki-przed-push.mjs` (grep: zero trafień). Plan nie pokazuje żadnego wpisu tylkoCI.
   - `.github/workflows/tauri-gpu3d.yml` (paths: `src-tauri/**`, `rust-port/*/**`; tylkoCI w map:330-333) i web-compare w `rust-renderer.yml` (tylkoCI w map:326-329) są niewidoczne. Dla `src-tauri/src/gpu3d/battle.rs` plan pokazuje wyłącznie src-tauri-clippy.
   - Podsumowanie „WYNIK: wszystkie wybrane bramki zielone” (`:269`) nie wspomina o pominiętych workflowach CI-only, mimo K5 („w podsumowaniu nie wolno napisać »wszystko zielone«, jeśli coś pominięto”).
   - Poprawka: dla każdego workflow, którego `paths:` trafiają w zmienione pliki, a który ma `tylkoCI`, dodać do planu sekcję „Tylko CI” z powodem i statusem NIE URUCHOMIONO, wliczyć je do `notRun` w `summarize`, dodać test (np. `src-tauri/src/gpu3d/battle.rs` → plan zawiera tauri-gpu3d.yml).

3. [nit, K2 odpowiednik lokalny] Bramki nie odpowiadają pełnie jobom, do których są przypisane.
   - `src-tauri-clippy` (map:157) ma tylko clippy bez features; `.github/workflows/rust-lint.yml:195` uruchamia też `--features gpu3d`.
   - `renderer-clippy` (map:140) ma tylko clippy bez features; `.github/workflows/rust-renderer.yml:80` uruchamia `--features gpu`, a job `msrv` (rust-renderer.yml:99) nie ma ani bramki, ani powodu tylkoCI.
   - Poprawka: dopisać brakujące polecenia do bramek albo udokumentować różnicę w powodach.

4. [nit, K2 wyjątki] `tauri-windows-check.yml` ma 12 ścieżek w `wyjatki.sciezki` (map:338 i dalej, w tym `rust-port/engine/src/**`, `src-tauri/src/**`). Test K2 (`tools/bramki-przed-push.test.mjs:307`) przez to nie czerwieni się dla ścieżek, które nie wywołują żadnej bramki tego workflow. Uzasadnienie jest sensowne (Windows check lokalnie niedostępny), ale literalnie K2 wymaga czerwieni. Decyzja dla Final Control, czy to akceptujemy.

5. [nit, K7 dowód] Tabela K7 w `10-operator-r1.md` została zmierzona poprzednią mapą. R2 zmieniło reguły (bridge-contract-cjs dla src-tauri/** i rust-port/*/**), więc plany R1 i R3 są inne niż w raporcie r1 (patrz TESTY). Operator r2 nie odnowił pomiaru.
   - Oczekiwana poprawka: powtórzyć plan R1–R3 finalnym narzędziem i zaktualizować tabelę. Czasy szybkich bramek z mojego przebiegu są w TESTY.

## OBSERWACJA POZA ZAKRESEM (pre_existing, nie defekt tego commita)

- `bridge_contract` jest czerwony już na bazie 73626cdcf. Porównanie `git diff` pokazuje, że `src-tauri/`, `rust-port/`, `locales/`, `tests/` są identyczne między bazą a 93a04a60b. Zmiana tylko w tools/ i raportach nie wybiera bridge-contract-engine, więc bramka w tym commicie zielona nie jest. Wynik narzędzia przy zmianie lib.rs jest poprawnie CZERWONY. Dział powinien wiedzieć, że wip ma czerwony bridge_contract przed użyciem tej bramki jako dowodu zielonego stanu.

## ZGODNOŚĆ Z KRYTERIAMI

- K1 OK: domyślna baza = merge-base z origin/rust-port-wip/civ3-claude-20261220; pliki z `git diff --name-only` plus nowe; `--plan` nic nie uruchamia (exit 0); plan drukuje bramkę, powód, polecenie, katalog.
- K2 CZĘŚCIOWO: test sprawdza ścieżki `paths:`, nie joby (ustalenie 1, 3, 4); workflow mają wpisy lokalne lub tylkoCI.
- K3 OK: src-tauri/src/lib.rs → bridge-contract-engine; probe end-to-end CZERWONA, exit 1; na historii R1 wybrany.
- K4 CZĘŚCIOWO: graf z Cargo path= działa (client, src-tauri, engine_inputs wykryte jako zależne), ale engine_inputs nie daje żadnej bramki (ustalenie 1).
- K5 CZĘŚCIOWO: długie bramki crate'ów jako NIE URUCHOMIONO OK; gpu3d i przeglądarka nie (ustalenie 2).
- K6 OK: brak narzędzia = NIE SPRAWDZONO z nazwą, exit 2; kod 127 rozróżnione; npm zadeklarowany; Cargo z prywatnym TARGET i sprzątaniem (tymczasowy usuwany, --cel-cargo zachowany).
- K7 CZĘŚCIOWO: K3 na historii zweryfikowany, ale tabela czasów nieaktualna (ustalenie 5).
- K8 OK: `node --test` w istniejącym kroku code-language.yml, bez nowych zależności npm; opis użycia na początku pliku.
- K9 NIE WYKONANO (CI po pushu prowadzi dział), poza zakresem tej oceny.
- Reguła przeciw samooszukiwaniu: wybór bramek potwierdzony wynikiem `--plan` i realnym przebiegiem, nie opisem.

RUNDY: 2/5. Poprzedni werdykt: Final Control r1 FAIL (zarzuty 1–4). Ta runda: FAIL, ustalenia 1–2 (ważne) i 3–5 (nit). Wszystkie zarzuty Final Control r1 (w tym K2 pusty test i komunikat 127) są w commicie naprawione i potwierdzone.
DECYZJA WYMAGANA: nie. Ustalenia 1–2 to defekty w zakresie tematu, do naprawy w tym samym ID. Żadne nie wymaga decyzji produktowej. Ewentualna zmiana progu z ustalenia 4 idzie do Final Control.
NASTĘPNY KROK: Operator r3 (ten sam TEMAT i gałąź) naprawia ustalenia 1–2 (3–5 opcjonalnie, z uzasadnieniem), potem Evaluator r3 na nowym commicie (świeży worktree), potem Final Control. Integracja tylko po Final Control.
DEPLOY/PUSH: NIE WYKONANO
