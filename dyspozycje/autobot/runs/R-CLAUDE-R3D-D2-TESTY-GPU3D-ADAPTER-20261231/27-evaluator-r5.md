# 27 Evaluator, runda 5/10

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-TESTY-GPU3D-ADAPTER-20261231
GOAL: Przy REQUIRE_GPU=1 każdy test gpu3d bez adaptera kończy się błędem; bez zmiennej pomija się jak dotąd (jeden pomocnik, strażnik przeciw cichym pominięciom).
ZMIANY/COMMIT: Oceniany commit dce7006d48d1a472f3a18f9585e9159027bcc052 (gałąź claude-wip/d2-adapter-r3). Diff względem bazy zakresu 3b3a0c000a186de54088765c8a5cb4cdcffbc874 (24 pliki, +842/-47):
- Wszystkie pliki kodu w `src-tauri/src/gpu3d/**` (allowlista). Nie dotknięto `siege_tests.rs`, `testdata/city-attack.json`, `gra/`, `rust-port/`, `.github/`, `src-tauri/frontend-v2/`.
- Pliki runów `dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-TESTY-GPU3D-ADAPTER-20261231/**` (allowlista).
- Kod w commicie dce7006d48 nie zmienia się względem ab44fbcf3c (commit dotyczy tylko `tabela.md` i `26-operator-r5.md`). Cały zakres kodu sprawdzono w pełnym diffie względem bazy, nie tylko w diffie rundy 5.
TESTY (wykonane przez Evaluatora we własnym świeżym worktree na dce7006d48, wykasowanym po pomiarze; Rust 1.100.1, CARGO_INCREMENTAL=0, debug wyłączony, `flock` na cargo.lock, `timeout -k 10 900`; logi w `/tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-TESTY-GPU3D-ADAPTER-20261231/eval-r5-*.log`):
- Wymuszony brak adaptera, `REQUIRE_GPU=1` (`WGPU_BACKEND=vulkan VK_ICD_FILENAMES=/nonexistent/icd.json`), `cargo test --locked --features gpu3d --lib gpu3d:: -- --test-threads=1`: 293 zdanych, 45 niezdanych, 14 ignorowanych (352). Wszystkie 45 niezdanych to panika `GPU adapter required [...]` (45 z 45). Zero linii `SKIPPED` na stderr. Zgodne z tabela.md (sekcja „Stan na HEAD ab44fbcf3c”): 293/45/14.
- Wymuszony brak adaptera, bez `REQUIRE_GPU`: 338 zdanych, 0 niezdanych, 14 ignorowanych. Dokładnie 45 linii `SKIPPED [...]: no GPU adapter (...)` na stderr. Zgodne z tabela.md: 338/0/14 i 45 linii.
- Siedem strażników `gpu3d::test_gpu` zielonych w trybie z `REQUIRE_GPU=1` (`require_gpu_turns_a_missing_adapter_into_a_failure` z should_panic, `without_require_gpu_a_missing_adapter_is_a_skip_line`, `unmigrated_site_occurs_once`, `skips_go_through_the_one_helper`, `loud_sites_occur_once`, `every_adapter_request_is_a_skip_site_or_fails_loudly`, `stray_request_next_to_a_call_is_caught_by_the_count`) oraz w trybie bez zmiennej.
- `cargo clippy --locked --features gpu3d --all-targets -- -D warnings`: rc 0.
- `cargo fmt --check`: rc 0.
- `git diff --check 3b3a0c000a186de54088765c8a5cb4cdcffbc874 HEAD`: rc 0.
- `node tools/i18n/check-new-code-en.mjs --base 3b3a0c000a186de54088765c8a5cb4cdcffbc874 --head HEAD`: kod 0, 0 trafień, 285 dodanych linii w zakresie. Brak polskich znaków diakrytycznych w `test_gpu.rs`.
- NIE uruchamiano przez Evaluatora: `cargo clippy` bez cechy `gpu3d` (operator podał rc 0 w rundzie 3, kod gpu3d nie zmienił się w tej rundzie, ale wynik nie jest mój), `node tools/bramki-przed-push.mjs` (operator w rundzie 5 podał exit 0 z symlinkiem `node_modules`; nie powtarzane), testy node frontend-v2, `bridge_contract` (temat nie zmienia `lib.rs`).

BLOKADY: brak blokad technicznych po stronie Evaluatora. Worktree tematu i worktree Evaluatora usunięte; katalog `.target` usunięty.

RUNDY: 5/10 (ten sam ID i gałąź; limit 10 nie osiągnięty)

NASTĘPNY KROK: Obrona (jeśli wymagana) lub Final Control rundy 5 na tym samym commicie dce7006d48. Brak integracji, push i PR przed READY_FOR_DEPLOY.

DEPLOY/PUSH: NIE WYKONANO

## Przegląd kryteriów końca z dispatchu

1. tabela.md: test → sposób pomijania przed i po. Obecne (grupy A, A2, B, C, zgodność z konwencją rust-port). Liczby i lista testów zgodne z tym, co zmierzono: 45 niezdanych z REQUIRE_GPU=1, 45 SKIPPED bez niej. Lista 34 testów grupy A + LOD (runtime.rs:2633) + 5 BRAK siege + 10 grupy B odpowiada logom. Spełnione.
2. Jeden wspólny pomocnik: `src-tauri/src/gpu3d/test_gpu.rs`, `pub(crate) fn no_adapter(what, err)`. Każde miejsce pomijania przechodzi przez niego (wyjątek siege nazwany). Pokazane uruchomienie z REQUIRE_GPU=1 (błąd) i bez (pominięcie): zmierzone przeze mnie. Spełnione.
3. Strażnik przeciw cichym pominięciom: `skips_go_through_the_one_helper`, `every_adapter_request_is_a_skip_site_or_fails_loudly` (z licznikiem na plik). Mutacje z tabela.md (usunięcie warunku paniki; zamiana wywołania na `eprintln!`) są zgodne z logiką kodu: warunek `require` w `no_adapter_line` steruje paniką, a `skips_go_through_the_one_helper` łapie literał `SKIPPED [` poza helperem. Spełnione.
4. Asercje nie usunięte ani nie osłabione: w diffie nie ma usuniętej asercji produkcyjnej. Jedyna usunięta asercja to `assert!(REQUIRE_GPU != "1", "GPU adapter required: {err}")` w `resize_leak_tests.rs` (dawne linie 218-221). Jej warunek przeniesiono do `no_adapter_line` (panika przy `require`), więc zachowanie przy REQUIRE_GPU=1 jest równoważne. Usunięto też warunki `if std::env::var("REQUIRE_GPU")...` w `e2e_tests.rs` i `recovery.rs`, przeniesione do helpera. Bramki zielone (patrz TESTY). Spełnione.

## Ustalenia

Brak ustaleń wadliwych w zakresie tematu. Nie wymagana poprawka kodu ani allowlisty.

## Uwagi (nie blokują, do decyzji orkiestratora)

1. Stopka commita: dispatch (sekcja ŚRODOWISKO) wymaga stopki „dokładnie taka, jak podaje prompt (bez nazwy modelu)”, a commit dce7006d48 (i poprzednie) ma `Co-Authored-By: Claude Haiku 5.5`. Ta sama kwestia jest w ustaleniu 3 Final Control rundy 4 (`25-final-control-r4.md`). Ocena: rozbieżność między dispatchem a instrukcją atrybucji sesji; nie jest to defekt testów. Rozstrzyga orkiestrator.
2. Zakres bramek: Evaluator nie powtórzył clippy bez cechy `gpu3d` ani `bramki-przed-push.mjs`. Przed READY_FOR_DEPLOY Final Control powinien potwierdzić je na tym SHA (operator podał wyniki z rundy 5, bez powtórzenia przeze mnie).
3. Komunikaty paniki wszystkich 45 testów wskazują tę samą lokalizację `test_gpu.rs:19:9`; tożsamość testu i miejsca jest w komunikacie `GPU adapter required [what]` oraz w nazwie testu. Nie jest to wada, tylko mniej wygodna diagnostyka.
4. Wyjątek `UNMIGRATED_SITE` (`siege_tests.rs:521`) zostaje ciche do scalenia D6 — zgodnie z dopiskiem rundy 2. Trzeba pamiętać o jego usunięciu po scaleniu D2 z D6 (pozycja D2-50/D2-51 i zależności D6).

## Przebieg weryfikacji (dowody)

- Zakres: `git diff --name-only 3b3a0c000a186de54088765c8a5cb4cdcffbc874 dce7006d48d1a472f3a18f9585e9159027bcc052` — poza `src-tauri/src/gpu3d/` i runami tematu nie ma żadnego pliku (sprawdzone grepem `^gra/|^rust-port/|^\.github/|frontend-v2|siege_tests|city-attack`: 0 trafień).
- Pomiar liczby miejsc z `new_headless()` w `src-tauri/src/gpu3d` poza `test_gpu.rs`: 37 wystąpień; wszystkie objęte helperem `no_adapter` lub nazwanym wyjątkiem. Produkcyjne `request_adapter` (`runtime.rs:188` w `init_gpu`, `mod.rs:823`) są poza zakresem testów, zgodnie z tabela.md grupa C.
- Dodatkowe konstruktory testowe (`headless(...)` w build_ghost, `open_headless` w recovery, `Gpu::new(test)` w resize_leak_tests, `Gpu::new()` w map_ui_tests) wywołują wewnętrznie `new_headless()` lub `request_adapter` w miejscach objętych helperem. Potwierdzone przez wynik testów (wszystkie 45 niezdanych wykonało ścieżkę helpera).
