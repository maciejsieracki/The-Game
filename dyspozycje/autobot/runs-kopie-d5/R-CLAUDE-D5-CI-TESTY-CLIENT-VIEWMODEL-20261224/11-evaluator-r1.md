STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-TESTY-CLIENT-VIEWMODEL-20261224
GOAL: Każdy push zmieniający client, view-model albo ich zależności uruchamia w CI wszystkie testy obu crate'ów, a czerwony test czerwieni CI.
ZMIANY/COMMIT: Oceniany commit b4c89238c5f469b64c8c7c04869a3caa982b1369 (gałąź claude-wip/d5-testy-client-vm), baza 6f4bf5193. Diff względem bazy: 5 plików, wszystkie w allowlist: .github/workflows/rust-lint.yml (joby view-model-tests i client-tests), tools/rust-lint-coverage.mjs (druga reguła: testy), tools/rust-lint-coverage.test.mjs (12 nowych testów), tools/bramki-przed-push.map.json (bramki view-model-testy, client-testy; lokalne rust-lint.yml), dyspozycje/autobot/runs/.../00-dispatch.md. Zero zmian w rust-port/, src-tauri/, gra/ (git diff --stat pusty dla tych ścieżek). Ewaluator nie commitował ani nie pushował; worktree ewaluatora usunięty wraz z .target.
TESTY:
- Pomiar na kodzie (V1): baza 6f4bf5193 i HEAD mają identyczny kod Rust (diff nie dotyka rust-port/), więc pomiar na HEAD jest pomiarem bazy. Świeży worktree ewaluatora, cargo +1.100.1 test --locked --all-targets --no-fail-fast, CARGO_INCREMENTAL=0, CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0.
  - civ-view-model: 160 passed, 0 failed, 0 ignored, exit 0; real 10,3 s, user 20,5 s, sys 2,3 s (wliczona częściowa kompilacja).
  - civ-client: 293 passed, 0 failed, 0 ignored, exit 0; real 10 min 12 s, user 12 min 54 s, sys 9 s. Rozbicie per binarka: advance_turn_cpu_snapshot 36, bunt_oblezenie_silnik 39, decor_hidden_improvements 6, empty_map_frame_rejection 1, engine_bridge_renderer 62, r3d_bitwa_dto_playback 38, save_load_client 42, siege_battle_client 69; suma 293.
  - Czerwone na bazie: brak. Pomijanie: brak (#[ignore] nie występuje; brak cfg-bramek testów; feature gpu jest wyłączona w renderer; brak odczytów env/Command/git w czasie działania testów; pin 07d2fbd72 tylko w komentarzach i w include_bytes fixture tests/fixtures/pin_literals.json).
- Reguła przeciw samooszukiwaniu: view-model 160 wykonanych = 160 atrybutów #[test] w kodzie. Client 293 wykonane = 83 atrybuty #[test] w client/tests + 35 testów z engine/src/bridge.rs dołączanych przez #[path] do 6 binarek (advance_turn_cpu_snapshot, bunt_oblezenie_silnik, engine_bridge_renderer, r3d_bitwa_dto_playback, save_load_client, siege_battle_client). 83 + 6 x 35 = 293; per binarka potwierdzone (np. siege 34+35=69, save_load 7+35=42). Dispatch podaje 83 jako liczbę atrybutów w client/tests, nie liczbę wykonań. Różnica wyjaśniona, nie zaokrąglona.
- Pomiar czasu: wynik ewaluatora (10 min 12 s real) mieści się w zakresie raportu Operatora (PRZED 11 min 20 s, PO 10 min 17 s; host współdzielony).
- V7, mutacje (kopia pliku + cmp po przywróceniu, git status czysty):
  - Usunięty job client-tests z rust-lint.yml: node tools/rust-lint-coverage.mjs exit 1, linia "TESTS MISS rust-port/client/Cargo.toml - no step runs cargo test in this crate directory". Baseline exit 0.
  - Usunięty job view-model-tests: exit 1, "TESTS MISS rust-port/view-model/Cargo.toml". Przywrócony.
  - assert!(false) dopisany po linii 28 tests/validate.rs (view-model), polecenie z CI: exit 101, 4 testy FAILED. Przywrócony.
  - assert!(false) dopisany po linii 135 tests/decor_hidden_improvements.rs (client), polecenie z CI z filtrem --test decor_hidden_improvements (te same flagi): exit 101, 1 test FAILED. Przywrócony. Pełny job client nie był ponownie uruchamiany dla mutanta (koszt ~10 min), wynik bez mutacji pełnego joba jest w pkt V1.
- V8: actionlint (/usr/local/bin/actionlint) na rust-lint.yml: exit 0. node --test tools/rust-lint-coverage.test.mjs: 24/24. node --test tools/*.test.mjs tools/i18n/*.test.mjs: 251/251 (w tym bramki-przed-push.test.mjs). node tools/cargo-locked-check.mjs: naruszeń=0. node tools/msrv-spojnosc.mjs: OK. tools/bramki-przed-push.map.json: poprawny JSON. node tools/i18n/check-new-code-en.mjs --base 6f4bf5193 --head HEAD --mode error: 0 trafień, exit 0, 278 dodanych linii w 3 plikach. git diff --check 6f4bf5193 HEAD: czysto.
- Guard na repo: node tools/rust-lint-coverage.mjs exit 0; reguła testów: covered=6, exceptions=1 (rust-port/spike-gpu-embed/Cargo.toml z uzasadnieniem), missing=0, stale=0.
- V3 (paths): sekcje on.pull_request.paths i on.push.paths są identyczne i obejmują rust-port/engine/** (engine/data przez include_str!), rust-port/renderer/** (renderer/assets przez include_str!, w tym ścieżki ../../../assets z renderer/src), rust-port/view-model/**, rust-port/client/** (Cargo.lock, .cargo/config.toml), rust-port/i18n/**, src-tauri/**, **/Cargo.toml, tools/rust-lint-coverage*.mjs, workflow, apt-install.sh. Cargo.lock każdego crate'a leży w jego katalogu (objęty globami). Testy client/view-model nie czytają locales/ ani gra/ w runtime (wystąpienia gra/ to komentarze; pin fixture jest w view-model/tests/fixtures). Zmiana paths nie była potrzebna.
- V2 (miejsce i parametry): nowe joby osobne, równoległe do istniejących fmt/clippy; toolchain 1.100.1 jak w innych krokach; --locked; timeout-minutes 20 (view-model, pomiar ~10 s) i 45 (client, pomiar ~10-11 min). Uzasadnienie kosztu (brak współdzielenia artefaktów clippy/test) przyjmuję.
- V5: wpisy view-model-testy (szybka: true, ~10 s) i client-testy (szybka: false, ~11 min) dodane; lokalne dla rust-lint.yml uzupełnione; bramki crate'ów rozszerzone.
- V4: brak zmian w kodzie testów, brak #[ignore], brak osłabień; nie naprawiano kodu innych działów.

BLOKADY: brak blokad technicznych dla włączenia kroków. Ustalenia do naprawy przed FC są wyłącznie kosmetyczne (opisy w workflow), patrz findings.
Notatki poza zakresem poprawek (bez wpływu na werdykt):
- Guard reguły testów przyjmuje każdy krok (dowolnego joba) zawierający `cargo ... test`, także `cargo test --no-run`, job z `if: false` lub krok z continue-on-error. Obecne workflow tego nie robią; utwardzenie opcjonalne.
- Wspólna funkcja analyzeJob dostała YAML_COMMENT; to zmienia też istniejącą regułę fmt/clippy (komentarze # nie liczą się jako polecenia). Wynik na repo bez zmian (exit 0), zmiana zamierzona i opisana w komentarzu.
- Pięć nowych nazw checków (view-model-tests, client-tests) wymaga decyzji właściciela, jeśli branch protection wiąże konkretne nazwy (zgłoszone przez Operatora).
- Timeout 45 min dla clienta: pomiar na tym hoście to ok. 10-11 min z kompilacją, zapas ok. 4x; zimny runner GitHub nie był mierzony.
- 210 z 293 wykonań to 35 testów bridge.rs uruchamianych 6 razy (obserwacja Operatora, poza zakresem).
- Raport Operatora 10-operator-r1.md jest nieśledzony i poza commitem (świadoma decyzja Operatora); w commicie jest tylko 00-dispatch.md.
RUNDY: 1/5 (ostatni werdykt: PASS-WITH-NOTES; decyzja wymagana: nie)
NASTĘPNY KROK: Obrona: poprawić opisy w .github/workflows/rust-lint.yml (pkt 1-2 z findings), bez zmiany nazw jobów; potem ponowna ocena i Final Control. Integracja i push dopiero po READY_FOR_DEPLOY i osobnej autoryzacji.
DEPLOY/PUSH: NIE WYKONANO
