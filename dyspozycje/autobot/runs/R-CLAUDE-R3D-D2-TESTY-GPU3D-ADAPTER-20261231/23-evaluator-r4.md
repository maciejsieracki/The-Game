# 23 Evaluator, runda 4/10

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-TESTY-GPU3D-ADAPTER-20261231
GOAL: Przy REQUIRE_GPU=1 każdy test gpu3d bez adaptera kończy się błędem; bez zmiennej pomija się jak dotąd.
ZMIANY/COMMIT: Oceniany commit ab44fbcf3c (gałąź claude-wip/d2-adapter-r3). Baza zakresu: 3b3a0c000a186de54088765c8a5cb4cdcffbc874 (merge-base ścieżki, `git merge-base --is-ancestor` potwierdzone). Zakres kodu względem bazy: 12 plików, wszystkie w allowliście:
- src-tauri/src/gpu3d/test_gpu.rs (nowy, `#[cfg(test)]`), mod.rs (+2 linie: `#[cfg(test)] mod test_gpu;`);
- migracja miejsc pomijania na `test_gpu::no_adapter`: battle_camera.rs, build_ghost.rs, e2e_tests.rs, map_ui_tests.rs, plate_pick.rs, present.rs, recovery.rs, resize_leak_tests.rs, runtime.rs, scene.rs;
- dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-TESTY-GPU3D-ADAPTER-20261231/ (tabela.md, raporty). Brak zmian w gra/, rust-port/, .github/, siege_tests.rs, testdata/, src-tauri/frontend-v2, lib.rs.
- `git diff --check 3b3a0c… ab44fbcf3c`: rc 0.
TESTY (wykonane przez Evaluatora w świeżym worktree `--detach ab44fbcf3c`, CARGO_TARGET_DIR=.../d2-42/.target, RUSTUP_TOOLCHAIN=1.100.1, flock na cargo.lock, timeout 900 na każde cargo):
- `cargo test --locked --features gpu3d --lib` (normalnie, z adapterem lavapipe): 430 passed, 0 failed, 14 ignored, rc 0.
- Wymuszony brak adaptera `WGPU_BACKEND=vulkan VK_ICD_FILENAMES=/nonexistent/icd.json`, `REQUIRE_GPU=1`, filtr `gpu3d`: 294 passed, 45 failed, 14 ignored; rc 101. Wszystkie 45 niezdanych to panika `GPU adapter required [what]: GPU init failed …`; zero linii SKIPPED na stderr. Zgodne z tabela.md: 34 grupa A + LOD (runda 3) + 10 grupa B = 45.
- Wymuszony brak adaptera, bez `REQUIRE_GPU`, filtr `gpu3d`: 339 passed, 0 failed, 14 ignored, rc 0; 45 linii `SKIPPED [what]: no GPU adapter (…)` na stderr.
- Pięć testów siege (`siege_tests::…` z grupy BRAK) przechodzi cicho także przy REQUIRE_GPU=1 — udokumentowany wyjątek UNMIGRATED_SITE (dopisek właściciela, runda 2); patrz NOTATKA 1.
- Mutacja (kontrola kryterium 3): w worktree jedno wywołanie `no_adapter("gpu3d copy", …)` w present.rs:696 cofnięte do gołego `eprintln!("SKIPPED [gpu3d copy]…")`; `cargo test --features gpu3d --lib gpu3d::test_gpu`: 2 failed (`skips_go_through_the_one_helper` wskazuje present.rs:696; `every_adapter_request_is_a_skip_site_or_fails_loudly`), rc 101. Plik przywrócony z kopii, `cmp` zgodny, worktree czysty.
- `cargo fmt --check` (cały crate): rc 0. `rustfmt --check test_gpu.rs`: rc 0.
- `cargo clippy --locked --features gpu3d --all-targets -- -D warnings`: rc 0, 0 ostrzeżeń.
- `cargo clippy --locked --all-targets -- -D warnings` (bez cechy): rc 0, 0 ostrzeżeń.
- `node tools/i18n/check-new-code-en.mjs --base 3b3a0c… --head ab44fbcf3c`: rc 0, 0 trafień, 285 dodanych linii w 12 plikach sprawdzonych; w test_gpu.rs i migracjach brak polskich znaków.
- NIESPRAWDZONE w tej rundzie: `node tools/bramki-przed-push.mjs` (cargo pod blokadą; zmiana dotyczy wyłącznie kodu testowego, nie frontu, więc kroki frontend-v2 nie są wyzwalane), `cargo test --test bridge_contract` (lib.rs nie zmieniony), generator testdata (brak nowych plików w testdata). Final Control powinien uruchomić `node tools/bramki-przed-push.mjs` przed PASS.
BLOKADY: brak blokad technicznych. Kolejka cargo.lock była zajęta przez inne tematy (czekanie ok. 25 min); pierwszy przebieg został przerwany przez limit czasu tła i powtórzony z pełnym limitem.
RUNDY: 4/10 (ten werdykt: runda 4)
NASTĘPNY KROK: Obrona (jeśli wymagana) lub Final Control na commicie ab44fbcf3c. Brak poprawek kodu od Evaluatora.
DEPLOY/PUSH: NIE WYKONANO

## Sprawdzenie kryteriów końca (dispatch + dopiski rund 2 i 3)

1. tabela.md test → sposób przed/po: JEST. Zgodna z pomiarem (39 cichych przed; po: 34 błąd + 5 BRAK siege; LOD z rundy 3 dodany do grupy A). Liczba 36 wywołań `no_adapter(` w src-tauri/src/gpu3d (poza strażnikiem) + 1 miejsce siege = 37 linii `SKIPPED [` w bazie 3b3a0c, zgodnie z tabelą. Dispatch wspominał 18 miejsc; tabela podaje aktualną liczbę.
2. Jeden wspólny pomocnik + pokaz REQUIRE_GPU=1 (błąd) i bez (pominięcie): SPEŁNIONE. Pomocnik `crate::gpu3d::test_gpu::no_adapter` (test_gpu.rs:28). Pokaz zmierzony przez Evaluatora (patrz TESTY).
3. Strażnik: nowy test nie pomija się po cichu, czerwienieje po cofnięciu: SPEŁNIONE. Mutacja potwierdzona przez dwa strażniki. Test `stray_request_next_to_a_call_is_caught_by_the_count` sprawdza licznik na tekstowym przykładzie (nie na drzewie), co jest akceptowalne.
4. Istniejące asercje nie usunięte ani nie osłabione: SPEŁNIONE. Usunięte warunki `REQUIRE_GPU != 1` w e2e_tests.rs, recovery.rs, resize_leak_tests.rs są zastąpione przez panikę helpera w tym samym trybie (ten sam warunek, ta sama ścieżka błędu). Brak zmian oczekiwań testów.
Bramki: patrz TESTY.

## Notatki (bez wymaganych poprawek)

NOTATKA 1 (GOAL, wyjątek nazwany właścicielem): przy REQUIRE_GPU=1 pięć testów siege (siege_tests.rs:521 `Screen::new`, linia `eprintln!("SKIPPED [siege battle picture]…")`) nadal przechodzi cicho. Zmierzone: wszystkie pięć `ok` w trybie wymuszonego braku adaptera z REQUIRE_GPU=1. GOAL dispatchu dotyczy każdego testu gpu3d, więc ten wyjątek jest odstępstwem od GOAL. Zostało wprowadzone dopiskiem właściciela z rundy 2 („siege_tests.rs jest zajęty przez D6, nie edytować”) i jest jawnie opisane w tabela.md. Final Control powinien potwierdzić, że właściciel nadal akceptuje ten wyjątek do czasu scalenia D6, i że po scaleniu D6 wyjątek zostanie usunięty (dwie linie UNMIGRATED_SITE w test_gpu.rs:107-113).

NOTATKA 2: `resize_leak_tests.rs` przed zmianą wypisywał linię z prefiksem `leak: SKIPPED …`; po zmianie linia to `SKIPPED […]` bez prefiksu. Wzorzec w `.github/workflows/tauri-gpu3d.yml:217` (`SKIPPED.*no GPU adapter`) nadal trafia. Brak wpływu na CI.

NOTATKA 3: linie SKIPPED idą przez `std::io::stderr()` z pominięciem przechwytywania libtest (test_gpu.rs:31-34). Zmierzone: 45 linii w trybie bez REQUIRE_GPU, mimo że testy są zielone. Poprzednie `eprintln!` było ukryte dla testów zdanych, więc zmiana jest poprawą.

NOTATKA 4: stopka commita ab44fbcf3c-poprzedników nie była oceniana (poza zakresem roli; Operator sam zaznaczył decyzję orkiestratora w sprawie stopki Claude/Haiku 5.5).
