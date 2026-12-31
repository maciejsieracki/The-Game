# 15-evaluator-r2 — R-CLAUDE-D5-CI-RENDERER-TESTY-DWA-RAZY-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-RENDERER-TESTY-DWA-RAZY-20261230
GOAL: Żaden test renderera nie biegnie w CI dwa razy bez potrzeby, a żaden test nie przestaje biec.
ZMIANY/COMMIT: Evaluator nie zmienia kodu i nie commituje. Oceniany commit 0ffd88befa2fc086a17a4e0145931ad3ad8aa6e8 (gałąź claude-wip/d5-renderer-dwa), baza e7d9bbd981. Diff względem bazy, sześć plików, wszystkie w allowliście działu (dopisek rundy 2): `.github/workflows/rust-renderer.yml`, `tools/bramki-przed-push.map.json` (tylko opis `renderer-testy`), `tools/rust-testy-po-lint.test.mjs`, katalog runu (00, 10, 14). Brak zmian w kodzie Rust i w `gra/`. Worktree Evaluatora (detach 0ffd88be) usunięty wraz z katalogiem `.target`.

## Zakres diffu

- Usunięty krok `Tests (CPU only)` w jobie `linux`. Krok `Tests (feature gpu, ...)` ma teraz warunek `steps.rust.outcome == 'success'` zamiast `steps.lavapipe.outcome == 'success'` (rust-renderer.yml, krok w okolicy linii 129-137, polecenie `cargo test` w linii 133). Krok `Install Mesa lavapipe` bez zmiany polecenia. Warunek `if` kroków clippy bez zmian.
- Test guard: usunięte mutacje na kroku CPU, dodany test „linux job runs the tests once”, dwie nowe mutacje, próg `guarded` z 11 na 10.
- Mapa bramek: tylko opis bramki `renderer-testy`, polecenie bez zmian.
- Zakres mieści się w dopisku działu z rundy 2. Nie wykryto wyjścia poza allowlistę.

## Pomiary Evaluatora (własny worktree, świeży checkout 0ffd88be)

- `cargo test --locked --all-targets -- --list` (bez cechy): 856 nazw testów. Zgodne z raportem Operatora.
- `cargo test --locked --all-targets --features gpu -- --list`: 1001 nazw testów. Zgodne z raportem.
- Porównanie list posortowanych: wspólne 856, tylko CPU 0, tylko GPU 145. Liczba różnych testów przed i po zmianie: 1001 (bez zmiany). Liczba wykonań w jobie linux: z 1857 do 1001.
- Czasy CI (gh api, odczyt, job „Format, clippy and tests (no GPU)”), wszystkie trzy runy z raportu Operatora sprawdzone:
  - 51670077299: krok CPU 21:29:52-21:33:52 (240 s), GPU 21:34:01-21:42:22 (501 s).
  - 51675582025: krok CPU 22:09:48-22:14:59 (311 s), GPU 22:15:09-22:25:45 (636 s).
  - 51677271171: krok CPU 22:21:37-22:25:23 (226 s), GPU 22:25:44-22:33:30 (466 s).
  Zgodne z raportem. Oszczędność około 226-311 s na przebieg, bo krok GPU już uruchamia wszystkie 856 testów CPU.
- Bramki lokalne: `node --test tools/rust-testy-po-lint.test.mjs` 32/32; `node --test tools/*.test.mjs tools/i18n/*.test.mjs` 686/686; `node tools/rust-testy-po-lint.mjs` jobs=29, test-steps-after-lint=10, violations=0; `actionlint` (rust-renderer.yml) exit 0; `git diff --check` exit 0; `check-new-code-en.mjs --base e7d9bbd9812…` 0 trafień, 0 ostrzeżeń, exit 0.
- Nie uruchamiano: `rust-lint-coverage.mjs`, `cargo-locked-check.mjs` (Operator podaje exit 0; Evaluator nie powtórzył). Brak przebiegu CI dla nowej wersji workflow (zgodnie z granicą: bez reruns).

## Ocena kryteriów z dispatchu

- S1: spełnione. Lista nazw z `cargo test -- --list` potwierdzona, czasy z trzech przebiegów CI potwierdzone.
- S2: warunek merytoryczny spełniony, z zastrzeżeniem (patrz ustalenie 1). Kompilacja bez cechy gpu nadal sprawdzana krokiem `Clippy (CPU only)` (`cargo clippy --locked --all-targets -- -D warnings`), który kompiluje też targety testowe. Grep `cfg(not(feature = "gpu"))` w `rust-port/renderer` nie daje trafień. Jedyne cechowe różnice to dodatkowe moduły `gpu` (`src/lib.rs:51`, `src/raster/atlas/mod.rs:28`) i testy `#![cfg(feature = "gpu")]`; `gpu_feature_enabled()` (`src/lib.rs:59`) używa jej tylko `tests/cpu_sanity.rs`.
- S3: spełnione (1001 przed i po, lista potwierdzona).
- S4: spełnione: guardy node 32/686, `rust-testy-po-lint` 0 naruszeń, actionlint 0, KOD-EN 0 trafień, `git diff --check` 0. Warunek „dwukrotnie `cargo test` nie zostaje w jobie linux” sprawdzony testem guard i odczytem pliku.
- Procedura przy padniętym lavapipe: krok `Tests (feature gpu)` biegnie (warunek `steps.rust`), a `grep -qE 'SKIPPED.*no GPU adapter'` kończy krok na czerwono. Krok `Install Mesa lavapipe` przy porażce również kończy job na czerwono. Zachowanie zgodne z dopiskiem działu. Nie sprawdzono w CI (brak przebiegu, brak wymuszonej awarii apt).
- Zmienna `REQUIRE_GPU` nie występuje w `rust-port/renderer`; występuje tylko w `tauri-gpu3d.yml` i w `src-tauri`, poza zakresem tematu.

## Ustalenia

1. Warunek S2 mówi o „tej samej konfiguracji”, a konfiguracje się różnią: krok CPU biegł bez `--features gpu` i równolegle, krok GPU biegnie z `--features gpu`, z `--test-threads=1` i z adapterem lavapipe. Raport 14 pisze „ta sama lista nazw”, ale nie nazywa różnicy konfiguracji wprost. Evaluator uznaje to za dopuszczalne, bo cechy dodają wyłącznie kod (moduły `gpu`) i żadna ścieżka cfg nie zmienia zachowania testów CPU. Oczekiwana poprawka: w raporcie końcowym tematu (i w komentarzu nad krokiem w workflow) zapisać wprost: „krok GPU uruchamia te same 856 testów w buildzie z cechą gpu, serialnie, na lavapipe; build bez cechy jest sprawdzany kompilacją w clippy”. Pozycja dotyczy dokumentacji, nie zmiany kodu.
2. Utrata izolacji sygnału (ryzyko, nie zaobserwowane w CI): dotychczas testy CPU biegły niezależnie od lavapipe. Teraz ich wynik zależy od kroku GPU. Nagłówek workflow (komentarz o SIGSEGV w `gpu_units.rs` i `gpu_battle.rs`, serializacja jako „mitigation, not a proven fix”) pokazuje, że lavapipe już raz zabił proces testowy. Binarki mieszające testy CPU i GPU (testy w `src/lib.rs` pod `gpu::`, `tests/label_zoom_web.rs`, `tests/view_frame_objects.rs`) mogą przy SIGSEGV utracić wyniki swoich testów CPU, które w tym przebiegu nie zostaną wykonane. Oczekiwana poprawka: w komentarzu workflow nad krokiem GPU (i w raporcie) odnotować, że crash binarki maskuje testy CPU tej samej binarki, oraz że przy crashu trzeba czerwonego biegu traktować jako brak wyniku CPU. Nie blokuje PASS, bo GOAL (żaden test nie przestaje biec) jest spełniony w przebiegach zdrowych, a alternatywa (krok CPU bez adaptera) wymagałaby osobnej decyzji właściciela.
3. Nit: `tests/cpu_sanity.rs` porównuje `gpu_feature_enabled()` z `cfg!(feature = "gpu")` i w buildzie GPU jest trywialnie zielony. Po zmianie w CI nie ma już przebiegu bez cechy, który by go sprawdzał. Brak wpływu na werdykt; do odnotowania w raporcie końcowym.
4. Nit: komentarz w workflow mówi „856 CPU test names are a subset of its 1001 names” bez odniesienia do pliku z listą. Zalecana poprawka: wskazać katalog runu (już jest), bez zmiany kodu.

Ustalenia 1-2 są w zakresie tematu, dlatego `defenseNeeded` = true. Nie są to defekty blokujące: nie ma błędu w kodzie workflow ani w testach guard, a zakres zmian jest zgodny z allowlistą.

## Bramki i granice

- Nie pushowano, nie merge'owano, nie tworzono PR, nie zmieniano `gra/`, nie uruchamiano aplikacji Tauri, nie uruchamiano reruns CI.
- Cargo: prywatny `CARGO_TARGET_DIR` w worktree Evaluatora, usunięty po bramkach. Wolne miejsce na dysku po sprzątaniu: 15G (wcześniej 7.3G przy pracy z obiema listami).
- Trailer commita Operatora: `Co-Authored-By: Claude Haiku 5.5` zgodny z regułą atrybucji sesji.

TESTY: `cargo test -- --list` CPU 856 / GPU 1001 / wspólne 856 / tylko GPU 145 / tylko CPU 0 (potwierdzone); czasy CI trzech przebiegów zgodne z raportem; node 32/32 i 686/686; rust-testy-po-lint 0 naruszeń (jobs=29, test-steps-after-lint=10); actionlint 0; git diff --check 0; KOD-EN 0 trafień.
BLOKADY: brak blokad po stronie Evaluatora. Nie wykonano: przebiegu CI dla nowego workflow; wymuszonej awarii apt; `rust-lint-coverage.mjs` i `cargo-locked-check.mjs` (podane przez Operatora jako exit 0, nie powtórzone).
RUNDY: 2/5, ostatni werdykt: runda 1 — DECISION_REQUIRED (wybór wariantu A); runda 2 — PASS-WITH-NOTES.
NASTĘPNY KROK: Final Control (zapis w raporcie końcowym ustaleń 1-2 i nitów 3-4); następnie integracja orkiestratora po osobnej decyzji. Ten werdykt nie jest READY_FOR_DEPLOY.
DEPLOY/PUSH: NIE WYKONANO
