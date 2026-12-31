STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-TESTY-GPU3D-ADAPTER-20261231 (dział D2 OKNO, pozycja D2-42)
GOAL: Przy REQUIRE_GPU=1 każdy test gpu3d, który nie dostał adaptera, kończy się błędem; bez tej zmiennej pomija się jak dziś.
ZMIANY/COMMIT: commit 9e3625d4aebedfe142d208600a80900e2e0406c2 na gałęzi claude-wip/d2-testy-adapter, na bazie 97b6ad3e7ff7d60aa9f975af75b5a0642898b0e9 (commit Operatora). Zmienione pliki w tej rundzie: src-tauri/src/gpu3d/test_gpu.rs (strażnik) i dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-TESTY-GPU3D-ADAPTER-20261231/tabela.md (liczby). Nie zmieniono gra/, rust-port/, .github/, src-tauri/frontend-v2. Nie zmieniono siege_tests.rs w tej rundzie (patrz zarzut 2). Pliki 10-operator-r1.md i 11-evaluator-r1.md pozostają niezacommitowane (raporty, poza commitem). Worktree tematu nie usunięto; katalog .target usunięto po bramkach.
ODPOWIEDZI NA ZARZUTY EVALUATORA: patrz pole odpowiedzi (zarzut 1: PRZYJMUJĘ, naprawiony; zarzut 2: DO DECYZJI CZŁOWIEKA).
TESTY (runda 2, wszystkie z flock, timeout -k 10 900, RUSTUP_TOOLCHAIN=1.100.1, CARGO_INCREMENTAL=0, CARGO_PROFILE_*_DEBUG=0):
- cargo test --locked --features gpu3d --lib test_gpu: 4 passed, 0 failed (w tym nowy every_adapter_request_is_a_skip_site_or_fails_loudly; log r1-test-gpu.log).
- Mutacja strażnika: w kopii scene.rs dopisano moduł z cichym `Err(_) => return;` po GpuContext::new_headless(). Wynik: left 37, right 36, test PADA. scene.rs przywrócony z kopii, git status czysty poza plikami raportu (log r1-mutation.log).
- cargo fmt --check: rc 0.
- cargo clippy --locked --features gpu3d --all-targets -- -D warnings: rc 0. cargo clippy --locked --all-targets -- -D warnings (bez cechy): rc 0.
- Wymuszony brak adaptera (WGPU_BACKEND=vulkan VK_ICD_FILENAMES=/nonexistent/icd.json), REQUIRE_GPU nieustawione, cargo test --features gpu3d --lib gpu3d: 318 passed, 0 failed, 14 ignored, 49 wierszy SKIPPED [...] na stderr, rc 0 (log r1-forced-noadapter.log).
- To samo z REQUIRE_GPU=1: 269 passed, 49 failed, 14 ignored, rc 101 (oczekiwane: 49 błędów "GPU adapter required"; log r1-forced-require.log). Liczby zgodne z tabela.md po korekcie (+4 testy strażnika, 332 uruchomione).
- git diff --check 97b6ad3e7f HEAD: rc 0.
- node tools/i18n/check-new-code-en.mjs --base 5173292df87aea28f6a1c71d8fb8baa749488ed2 --head HEAD: 0 trafień, 149 linii w zakresie, rc 0.
- Pomiar zakresu strażnika: 36 żądań adaptera w testach (new_headless() i request_adapter( bez .expect("adapter") i bez końca linii "(&options))") = 36 wywołań no_adapter(. Wyjątki produkcyjne: runtime.rs:188 i mod.rs:777 (kończą linię "(&options))"); ignorowane pomiary z expect("adapter"): runtime.rs:3826 i resize_leak_tests.rs:735.
- Nie uruchomiono: node tools/bramki-przed-push.mjs (commit dotyka tylko kodu testów Rust, bez frontend-v2 i locales; bramkę przeszedł Operator), pełny cargo test z prawdziwym adapterem (poza zakresem tej rundy, zmiana dotyczy wyłącznie strażnika).

BLOKADY:
- Decyzja właściciela wymagana w sprawie zarzutu 2 (siege_tests.rs poza allowlistą). Szczegóły w odpowiedziach.
- Brak innych blokad.

RUNDY: 2/10 (runda 1 Operator, runda 2 Obrona tego samego ID; limit 10 rund nieprzekroczony).
NASTĘPNY KROK: decyzja właściciela w sprawie siege_tests.rs (zarzut 2), potem Evaluator i Final Control na commicie 9e3625d4aebedfe142d208600a80900e2e0406c2. Przy wyborze "wyjęcie 5 testów siege" trzeba też wyłączyć siege_tests.rs z gpu3d_sources() w test_gpu.rs, bo literał "SKIPPED [siege battle picture]" w pliku przywróconym do bazy zaczerwieni strażnika skips_go_through_the_one_helper.
DEPLOY/PUSH: NIE WYKONANO

ODPOWIEDZI (dla Evaluatora):
1. PRZYJMUJĘ — zarzut trafny: strażnik nie wykrywał cichego return. Poprawka: src-tauri/src/gpu3d/test_gpu.rs, nowe funkcje gpu3d_sources(), requests_adapter(), fails_loudly() oraz test every_adapter_request_is_a_skip_site_or_fails_loudly (asercja: liczba żądań adaptera == liczba no_adapter(, wynik 36 == 36). Dowód: test zielony (4 passed); mutacja z cichym return w scene.rs daje left 37 / right 36 i pada; scene.rs przywrócony. Opisane wyjątki (runtime.rs:188, mod.rs:777 produkcja; runtime.rs:3826, resize_leak_tests.rs:735 expect("adapter")). Zastrzeżenie: strażnik liczy wystąpienia, więc może przepuścić przypadek, w którym cichy return dodano, a jednocześnie usunięto inne wywołanie no_adapter; pełnej gwarancji nie daje.
2. DO DECYZJI CZŁOWIEKA — zarzut dotyczy intencji właściciela, której dispatch nie rozstrzyga jednoznacznie. Dispatch w sekcji ALLOWLISTA wyklucza wprost "bez siege_tests.rs", ale cel (GOAL: każdy test gpu3d bez adaptera kończy się błędem) i kryteria 1-2 obejmują 5 testów siege (siege_tests::storm_* i pokrewne, helper Screen::new, siege_tests.rs:521). Stan faktyczny: commit 97b6ad3e7f zmienia w siege_tests.rs:521 jedną linię (eprintln!("SKIPPED [siege battle picture]: {err}") → crate::gpu3d::test_gpu::no_adapter("siege battle picture", &err)). Ta zmiana została w commicie 9e3625d4 bez zmian, bo wycofanie jest sprzeczne z samym strażnikiem: oryginalna linia zawiera tekst "SKIPPED [", więc skips_go_through_the_one_helper by ją wykrył i poległ. Wycofanie możliwe tylko przez wyjątek w strażniku (słabszy strażnik) albo przez wyjęcie 5 testów siege z tematu. Wymagana decyzja: (a) jawny wyjątek allowlisty dla siege_tests.rs:521 w raporcie orkiestratora, z uwzględnieniem konfliktów przy scalaniu z D2-70/D2-78/D2-81/D2-93 (zmiana jednej linii w bloku Screen::new); albo (b) wyjęcie 5 testów siege z tematu, z odnotowaniem w tabela.md (wiersze siege_tests::… helper Screen::new), przywrócenie siege_tests.rs do bazy i wyłączenie tego pliku ze skanu w gpu3d_sources(). Obrona nie wybiera sama, bo oba wyjścia zmieniają zakres tematu.
