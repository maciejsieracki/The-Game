# 16-obrona-r2 — R-CLAUDE-D5-CI-RENDERER-TESTY-DWA-RAZY-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-RENDERER-TESTY-DWA-RAZY-20261230
GOAL: Żaden test renderera nie biegnie w CI dwa razy bez potrzeby, a żaden test nie przestaje biec.
ZMIANY/COMMIT:
- Worktree: /tmp/claude-0/s/978716030049/scratchpad/wt-renderer-dwa, gałąź claude-wip/d5-renderer-dwa (baza rundy 2: 0ffd88befa).
- Commit kodu/komentarzy: c5a0883a83 (pliki: `.github/workflows/rust-renderer.yml`, `cpu-keys.txt`, `gpu-keys.txt` w katalogu runu).
- Commit tego raportu: ostatni commit gałęzi (pełny SHA w polu `commit` wyniku obrony).
- Zmiany tylko komentarzy YAML i dwóch plików listy; kroki CI, polecenia i warunki bez zmian. Kod Rust nietknięty. `gra/` nietknięte. Nic nie wypchnięto.

## Odpowiedzi na zarzuty Evaluatora

1. PRZYJMUJĘ — komentarz nad krokiem gpu jest już w pliku. Nowy blok „Coverage of this step” stoi tuż nad `- name: Tests (feature gpu, on lavapipe, serial; ...)` w `.github/workflows/rust-renderer.yml` (ok. linie 135-150). Zapisano w nim: krok gpu jest jedynym przebiegiem testów w jobie linux; build bez cechy gpu nie jest uruchamiany przez żaden krok testów, a kompilację i lint sprawdza krok `Clippy (CPU only)` (`cargo clippy --locked --all-targets -- -D warnings`). Dowód: `node tools/rust-testy-po-lint.mjs` → `razem: jobs=29 test-steps-after-lint=10 violations=0`, rc=0; `actionlint .github/workflows/rust-renderer.yml` rc=0; `git diff --check` rc=0.

2. PRZYJMUJĘ — ryzyko izolacji opisano w dwóch miejscach: w nagłówku workflow (po linii 61, blok „Since R-CLAUDE-D5-CI-RENDERER-TESTY-DWA-RAZY-20261230 the linux job has no CPU-only test step…”) oraz w komentarzu nad krokiem gpu (punkt „A SIGSEGV in a test binary that mixes CPU and gpu tests…”). Wskazane binarki zweryfikowano w kodzie: `rust-port/renderer/src/lib.rs:50-51` (`#[cfg(feature = "gpu")] pub mod gpu;`), `tests/label_zoom_web.rs:433, 521, 617` (`#[cfg(feature = "gpu")]` przy testach z `civ_renderer::gpu::`), `tests/view_frame_objects.rs:238` (`#[cfg(feature = "gpu")]`). Skutek: SIGSEGV zatrzymuje całą binarkę, więc wyniki CPU tej binarki nie są raportowane; krok i job są czerwone.

3. PRZYJMUJĘ Z ODNOTOWANIEM — `tests/cpu_sanity.rs` (linia 6): `assert_eq!(civ_renderer::gpu_feature_enabled(), cfg!(feature = "gpu"));`. W buildzie gpu gałąź `false` nie jest wykonywana przez CI, bo jedyny krok testów to build z cechą gpu. Zapisano to w komentarzu nad krokiem gpu (punkt o `cpu_sanity.rs`) i tutaj. Brak kodu `cfg(not(feature = "gpu"))` w `rust-port/renderer` (grep w rundzie 1: wynik pusty). Koszt domknięcia luki: osobny przebieg bez cechy. Patrz „DO DECYZJI CZŁOWIEKA” niżej.

4. PRZYJMUJĘ — odwołanie do pomiaru dodano w komentarzu „There is no separate CPU-only test step” (linie ok. 116-121): `cargo test -- --list`, `10-operator-r1.md` w tym katalogu oraz pliki `cpu-keys.txt` (856 wierszy) i `gpu-keys.txt` (1001 wierszy). Oba pliki skopiowano z `/tmp/claude-0/s/978716030049/scratchpad/` do katalogu runu (są w commicie c5a0883a83), bo katalog scratchpad nie jest trwały. Sprawdzenie: `wc -l` daje 856 i 1001.

## TESTY

- `node tools/rust-testy-po-lint.mjs`: rc=0, `jobs=29 test-steps-after-lint=10 violations=0`.
- `node --test tools/rust-testy-po-lint.test.mjs`: pass 32, fail 0.
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: tests 686, pass 686, fail 0 (w rundzie 1 było 683; różnica pochodzi z testów dodanych w rundzie 2 w `tools/rust-testy-po-lint.test.mjs`).
- `actionlint .github/workflows/rust-renderer.yml`: rc=0.
- Walidacja YAML (python yaml.safe_load): ok.
- `git diff --check`: rc=0.
- Nie uruchamiano w tej rundzie: KOD-EN (ostatni pomiar rundy 1: 0 trafień), `tools/bramki-przed-push.map.json` (bez zmian), cargo (brak zmian w Rust, prywatny `CARGO_TARGET_DIR` nie był tworzony), `npm ci` (niepotrzebne), gh api (bez zmian w czasach; pomiary z rundy 1 i 2 pozostają).
- Pomiar S1/S3 z rundy 1 bez zmian: CPU 856, GPU 1001, wspólne 856, tylko GPU 145, tylko CPU 0.

## BLOKADY

Brak blokad technicznych.

Ograniczenie (zamierzone, nie blokada): po usunięciu kroku CPU luka z zarzutu 3 jest realna — jedna gałąź asercji `cpu_sanity.rs` nie działa w CI.

## RUNDY

2/5. Ostatni werdykt Evaluatora: zarzuty 1-4 (runda 2).

## DO DECYZJI CZŁOWIEKA

Czy zaakceptować lukę `cpu_sanity.rs` (gałąź `false` nie jest uruchamiana w CI), czy przywrócić wąski przebieg bez cechy gpu, np. `cargo test --locked --test cpu_sanity` bez `--features gpu`. Wąski przebieg kompiluje tylko jedną binarkę testową, więc jest tańszy niż dawny krok CPU (ok. 240 s). Ta sprawa dotyczy kompromisu między czasem CI a pokryciem, a nie wytworu; wytwór nie rozstrzyga, który wariant jest właściwy.

## NASTĘPNY KROK

Evaluator: przegląd rundy 2 (commit c5a0883a83 i commit raportu). Po akceptacji — Final Control. Decyzja z sekcji „DO DECYZJI CZŁOWIEKA” przed integracją.

DEPLOY/PUSH: NIE WYKONANO
