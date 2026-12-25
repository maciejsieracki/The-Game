> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-TESTY-CLIENT-VIEWMODEL-20261224
GOAL: Każdy push zmieniający client, view-model albo ich zależności uruchamia w CI wszystkie testy obu crate'ów, a czerwony test czerwieni CI.
ZMIANY/COMMIT: Oceniany commit b4c89238c5f469b64c8c7c04869a3caa982b1369 (gałąź claude-wip/d5-testy-client-vm), baza 6f4bf5193. Diff względem bazy: 5 plików, wszystkie w allowlist: .github/workflows/rust-lint.yml (joby view-model-tests i client-tests), tools/rust-lint-coverage.mjs (druga reguła: testy), tools/rust-lint-coverage.test.mjs (12 nowych testów), tools/bramki-przed-push.map.json (bramki view-model-testy, client-testy; lokalne rust-lint.yml), dyspozycje/autobot/runs/.../00-dispatch.md. Zero zmian w rust-port/, src-tauri/, gra/. Ewaluator nie commitował ani nie pushował; worktree ewaluatora usunięty wraz z .target.
TESTY:
- Pomiar na kodzie (V1): baza 6f4bf5193 i HEAD mają identyczny kod Rust, więc pomiar na HEAD jest pomiarem bazy. Świeży worktree ewaluatora, cargo +1.100.1 test --locked --all-targets --no-fail-fast, CARGO_INCREMENTAL=0, CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0.
  - civ-view-model: 160 passed, 0 failed, 0 ignored, exit 0; real 10,3 s, user 20,5 s.
  - civ-client: 293 passed, 0 failed, 0 ignored, exit 0; real 10 min 12 s, user 12 min 54 s. Per binarka: advance_turn_cpu_snapshot 36, bunt_oblezenie_silnik 39, decor_hidden_improvements 6, empty_map_frame_rejection 1, engine_bridge_renderer 62, r3d_bitwa_dto_playback 38, save_load_client 42, siege_battle_client 69; suma 293.
  - Czerwone na bazie: brak. Pomijanie: brak (#[ignore] nie występuje; brak cfg-bramek testów; feature gpu wyłączona; brak odczytów env/Command/git w runtime; pin 07d2fbd72 tylko w komentarzach i w include_bytes fixture).
- Reguła przeciw samooszukiwaniu: view-model 160 wykonanych = 160 atrybutów #[test]. Client 293 = 83 atrybuty #[test] w client/tests + 35 testów z engine/src/bridge.rs dołączanych przez #[path] do 6 binarek (advance_turn_cpu_snapshot, bunt_oblezenie_silnik, engine_bridge_renderer, r3d_bitwa_dto_playback, save_load_client, siege_battle_client). 83 + 6x35 = 293, potwierdzone per binarka.
- V7, mutacje (kopia pliku + cmp po przywróceniu, git status czysty):
  - Usunięty job client-tests: node tools/rust-lint-coverage.mjs exit 1, "TESTS MISS rust-port/client/Cargo.toml". Baseline exit 0.
  - Usunięty job view-model-tests: exit 1, "TESTS MISS rust-port/view-model/Cargo.toml".
  - assert!(false) w tests/validate.rs (view-model), polecenie z CI: exit 101, 4 testy FAILED.
  - assert!(false) w tests/decor_hidden_improvements.rs (client), polecenie z CI z filtrem --test (te same flagi): exit 101, 1 test FAILED. Pełny job client nie był ponownie uruchamiany dla mutanta.
- V8: actionlint na rust-lint.yml: exit 0. node --test tools/rust-lint-coverage.test.mjs: 24/24. node --test tools/*.test.mjs tools/i18n/*.test.mjs: 251/251. cargo-locked-check: naruszeń=0. msrv-spojnosc: OK. Map JSON poprawny. check-new-code-en (base 6f4bf5193, mode error): 0 trafień, exit 0, 278 linii w 3 plikach. git diff --check: czysto.
- Guard na repo: exit 0; reguła testów covered=6, exceptions=1 (spike-gpu-embed z uzasadnieniem), missing=0, stale=0.
- V3 (paths): on.pull_request.paths i on.push.paths identyczne; obejmują rust-port/engine/** (engine/data przez include_str!), renderer/** (renderer/assets), view-model/**, client/** (Cargo.lock, .cargo/config.toml), i18n/**, src-tauri/**, **/Cargo.toml, tools/rust-lint-coverage*.mjs. Testy client/view-model nie czytają locales/ ani gra/ w runtime. Zmiana paths nie była potrzebna.
- V2: joby osobne, równoległe; toolchain 1.100.1; --locked; timeout 20 (pomiar ~10 s) i 45 min (pomiar ~10-11 min). Zaakceptowane.
- V5: wpisy map view-model-testy (szybka: true) i client-testy (szybka: false); lokalne dla rust-lint.yml uzupełnione.
- V4: brak zmian w kodzie testów, brak #[ignore], brak osłabień.

BLOKADY: brak blokad technicznych. Ustalenia do naprawy przed FC są kosmetyczne (opisy w workflow). Notatki bez wpływu na werdykt: (a) guard reguły testów przyjmuje dowolny krok z `cargo ... test`, także --no-run, if: false i continue-on-error (obecne workflow tego nie robią); (b) YAML_COMMENT zmienia też regułę fmt/clippy (wynik na repo bez zmian); (c) nowe nazwy checków wymagają decyzji właściciela, jeśli branch protection wiąże nazwy; (d) timeout 45 min ma zapas ok. 4x względem pomiaru na tym hoście, zimny runner GitHub nie był mierzony; (e) 210 z 293 wykonań to bridge.rs x6 (poza zakresem); (f) 10-operator-r1.md jest nieśledzony, poza commitem (świadoma decyzja Operatora).
RUNDY: 1/5 (ostatni werdykt: PASS-WITH-NOTES; decyzja wymagana: nie)
NASTĘPNY KROK: Obrona: poprawić opisy w .github/workflows/rust-lint.yml (findings 1-2), bez zmiany nazw jobów; potem ponowna ocena i Final Control. Integracja i push dopiero po READY_FOR_DEPLOY i osobnej autoryzacji.
DEPLOY/PUSH: NIE WYKONANO
