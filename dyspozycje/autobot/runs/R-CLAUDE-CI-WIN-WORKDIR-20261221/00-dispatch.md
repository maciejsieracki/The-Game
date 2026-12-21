# 00-dispatch — R-CLAUDE-CI-WIN-WORKDIR-20261221 (poprawka CI, jednoczęściowa, SONNET)

GOAL: job Windows w `.github/workflows/rust-engine.yml` pada na kroku „Disable autocrlf” (przed Checkout), bo job-level
`defaults.run.working-directory: rust-port/engine` (ok. :83-85) wskazuje katalog nieistniejący przed checkoutem (regresja 7848400e9, CI-DYSK-B).
Ustaw `working-directory: .` (lub równoważne) TYLKO dla kroków przed Checkout w obu jobach, jeśli dotyczy. Nie zmieniaj reszty logiki CI.
Źródło: dyspozycje/autobot/runs/R-CLAUDE-CI-UNICODE-B-20261221/raport-1*.md.
Weryfikacja lokalna: parsowanie YAML (python -c 'import yaml…' lub node js-yaml), actionlint jeśli dostępny, git diff --check.
Rzeczywisty przebieg CI odczyta orkiestrator po pushu (osobny temat odczytu).
Allowlista: .github/workflows/rust-engine.yml. Bez pushu, PR, merge, deploy.
