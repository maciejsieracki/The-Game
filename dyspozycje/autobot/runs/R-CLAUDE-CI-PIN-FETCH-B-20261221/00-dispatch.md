# DISPATCH R-CLAUDE-CI-PIN-FETCH-B-20261221 (część B; A = fetch pinu, zintegrowane d1ec0b5fb)
GOAL: krok „All engine targets” w `.github/workflows/rust-engine.yml` (oba joby) uruchamia `cargo test` z `--no-fail-fast`, żeby jeden błąd nie ukrywał wyników pozostałych binarek; Clippy/Benchmark/smoke mają się wykonywać także gdy testy padną (np. `if: success() || failure()` na tych krokach), bez maskowania końcowego statusu joba (job dalej czerwony przy błędzie).
ALLOWLISTA: tylko `.github/workflows/rust-engine.yml`. Zachować `working-directory: .` tam gdzie jest, timeout 90 min, krok fetch pinu.
TESTY: yaml.safe_load, git diff --check; opis w raporcie, które kroki i dlaczego. Nie pushować.
KOD: komentarze po angielsku (ECHO E1). ZAKAZY: push, PR, merge, deploy.
