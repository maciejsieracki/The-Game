> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-TESTY-CLIENT-VIEWMODEL-20261224
GOAL: Każdy push zmieniający client, view-model albo ich zależności uruchamia w CI wszystkie testy obu crate'ów, a czerwony test czerwieni CI.
ZMIANY/COMMIT: Oceniany commit 151c165ace5f3bd174b191aa77bc0805b8158618 (gałąź claude-wip/d5-testy-client-vm), baza 6f4bf519330a9f3fe07e4076e64599af1be0d3c2 (ancestor: tak). Diff względem bazy: 5 plików, wszystkie w allowlist: .github/workflows/rust-lint.yml (joby view-model-tests, client-tests), tools/rust-lint-coverage.mjs (reguła testów), tools/rust-lint-coverage.test.mjs (nowe testy reguły), tools/bramki-przed-push.map.json (bramki view-model-testy, client-testy), dyspozycje/autobot/runs/.../00-dispatch.md. Zmian w rust-port/, src-tauri/, gra/ brak. Runda 2 (151c165 vs 8d35fa7bf) zmienia wyłącznie tekst powodu wyjątku spike-gpu-embed: 9 -> 44 testy (tools/rust-lint-coverage.mjs, 1 linia). Zgodne z pomiarem: 44 wystąpienia #[test] w rust-port/spike-gpu-embed. Ewaluator nie commitował, nie pushował, nie zmieniał kodu (mutacje cofnięte przez kopię, cmp potwierdzone).
TESTY:
- V1 pomiar na świeżym worktree @151c165 (cargo +1.100.1 test --locked --all-targets --no-fail-fast, CARGO_INCREMENTAL=0, CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0):
  - civ-view-model: 160 passed, 0 failed, 0 ignored, exit 0; real 10,76 s, user 21,29 s, sys 2,48 s (kompilacja od zera).
  - civ-client: 293 passed, 0 failed, 0 ignored, exit 0; real 10 min 09 s, user 12 min 51 s, sys 7 s (kompilacja od zera, host współdzielony).
  - Czerwone na bazie: brak. Pominięte: brak (0 #[ignore], brak cfg-bramek i feature na testach; renderer bez gpu; brak return/skip). Zależność od pinu weba lub historii Git w runtime: brak (pin 07d2fbd72 tylko w komentarzach i w fixture view-model/tests/fixtures/pin_literals.json przez include_bytes).
  - Reguła przeciw samooszukiwaniu: view-model 160 = 160 #[test]. Client 293 = 83 #[test] w client/tests + 35 #[test] z engine/src/bridge.rs dołączanych przez #[path] do 6 binarek (6 x 35 = 210; 83 + 210 = 293). Różnica wyjaśniona.
- V2: osobne joby (view-model-tests timeout 20 min, client-tests 45 min), toolchain 1.100.1, --locked, --no-fail-fast, --all-targets. Zapas czasu ok. 110x (view-model) i ok. 4x (client). actionlint 1.7.12: exit 0.
- V3 paths: push i pull_request identyczne. Transytywne zależności: client -> engine, renderer, view-model; engine -> view-model; renderer -> view-model. Dane czytane przez kompilację są w globach: engine/data (include_str!), renderer/assets (include_str!/include_bytes!), view-model/tests/fixtures, Cargo.lock i .cargo/config.toml każdego crate'a. Client i view-model nie czytają i18n ani locales/ ani gra/ w runtime. Zmiana paths niepotrzebna.
- V5: view-model-testy (szybka: true), client-testy (szybka: false), polecenia identyczne z CI; wpisy dla crate'ów i rust-lint.yml. tools/bramki-przed-push.test.mjs w zestawie 251/251.
- V6: node tools/rust-lint-coverage.mjs exit 0; reguła testów covered=6 exceptions=1 missing=0 stale=0; node --test tools/rust-lint-coverage.test.mjs 24/24.
- V7 mutacje (kopia pliku + cmp, worktree usunięty):
  - Usunięty job client-tests: guard exit 1, "TESTS MISS rust-port/client/Cargo.toml".
  - Krok view-model zamieniony na echo: guard exit 1, "TESTS MISS rust-port/view-model/Cargo.toml".
  - Krok client w katalogu view-model (--manifest-path): guard exit 1, "TESTS MISS rust-port/client/Cargo.toml".
  - assert!(false) w rust-port/view-model/tests/hex_yield_dto.rs, polecenie CI: exit 101, "test mutant_r2_must_fail ... FAILED".
  - assert!(false) w rust-port/client/tests/empty_map_frame_rejection.rs, polecenie CI (pełny --all-targets): exit 101, "test mutant_r2_must_fail ... FAILED".
- V8: actionlint exit 0; node --test tools/*.test.mjs tools/i18n/*.test.mjs: 251 pass, 0 fail; cargo-locked-check exit 0; msrv-spojnosc exit 0; check-new-code-en (base 6f4bf519, head 151c165): 0 trafień, exit 0; git diff --check: czysto; brak polskich diakrytyków w dodanych liniach.
BLOKADY: brak blokad technicznych. Do decyzji właściciela (nie blokuje): nazwy nowych checków view-model-tests i client-tests, jeśli branch protection wiąże konkretne nazwy.
RUNDY: 2/5 (ostatni werdykt: PASS-WITH-NOTES, runda 1 ewaluatora 11-evaluator-r1.md; decyzja wymagana: nie)
NASTĘPNY KROK: Final Control na 151c165ace5f3bd174b191aa77bc0805b8158618 (bez Obrony; ustalenia są nieblokujące). Integracja i push dopiero po READY_FOR_DEPLOY i osobnej autoryzacji.
DEPLOY/PUSH: NIE WYKONANO

USTALENIA (nieblokujące, defenseNeeded=false):
1. [nit, utwardzenie strażnika] tools/rust-lint-coverage.mjs, analyzeJob / CARGO_TEST (ok. linii 50 i 129): krok z `cargo test --no-run` lub z `continue-on-error: true` liczy się jako pokrycie. Zmierzone: rust-lint.yml:170 zamienione na --no-run + continue-on-error -> guard exit 0. Obecne workflow tego nie robią. Opcjonalnie: ignorować --no-run i kroki/joby z continue-on-error lub if: false, z testem w tools/rust-lint-coverage.test.mjs.
2. [nit, latentne] tools/rust-lint-coverage.mjs, TEST_ATTR (ok. linii 52): wzorzec nie widzi #[tokio::test(...)], #[rstest], #[test_case]. Brak takich wariantów w śledzonym kodzie, bez wpływu dziś.
3. [nit, V2] Uzasadnienie osobnych jobów (rust-lint.yml, komentarz nad jobami) jest rozumowaniem, nie pomiarem wariantu "krok w jobie view-model/client". Ewaluator przyjmuje rozumowanie; Orkiestrator może chcieć zapisu pomiaru.
4. [obserwacja, poza zakresem] 35 testów z engine/src/bridge.rs wykonuje się 6 razy w client-tests (210 z 293 wykonań). Nie błąd; możliwy osobny temat.
5. [do potwierdzenia przez Orkiestratora] Ustalenie pkt 2 z rundy 1 Final Control (13-final-control-r1.md) nie jest dostępne ani w tym repo, ani w worktree tematu; Operator r2 pisze "pkt 2 bez zmian". Ewaluator nie może zweryfikować treści; jeśli była to wada, wymaga wskazania przed FC.
