STATUS: PASS
DOMAIN: PROCESS
TEMAT: R-CLAUDE-CI-DYSK-A-20261221
GOAL: rust-engine.yml bez braku dysku (Linux) i bez os error 206 (Windows fmt)
ZMIANY/COMMIT: 8b30151ef843d1fcb0bfd36d8008b8fbf0e3bfe9 (claude-wip/ci-dysk-a) — .github/workflows/rust-engine.yml, .github/scripts/fmt-check-batches.sh (nowy)
TESTY: PRZED: cargo fmt --all -- --check w rust-port/engine rc=0 (910 plikow .rs). PO: skrypt partiami (40/partie) rc=0, 910 plikow; test negatywny (zle sformatowany plik) rc=1; YAML wczytany (yaml.safe_load, 2 joby); git diff --check czysty. Testu na realnym runnerze nie wykonano (czesc B, po pushu).
Co usuwa przyczyny: (1) Linux: nowy krok "Free disk space" przed checkoutem usuwa dotnet, ghc, android, CodeQL, boost (~25+ GB) i loguje df -h przed/po; env CARGO_PROFILE_DEV_DEBUG=0 i CARGO_PROFILE_TEST_DEBUG=0 (oraz INCREMENTAL=0 juz bylo) znacznie zmniejsza target/ w obu jobach. (2) Windows: cargo fmt --all przekazywal ~900 plikow w jednej linii polecenia (limit CreateProcess -> os error 206); skrypt (shell: bash, Git Bash na runnerze) wola rustfmt po 40 plikow, ta sama edycja 2021, wiec ten sam werdykt; parytet formatowania Windows zachowany (fmt nie usuniety). Linux zostaje przy cargo fmt.
BLOKADY: brak
RUNDY: 1/5
NASTEPNY KROK: Evaluator; potem czesc B (odczyt CI po pushu)
DEPLOY/PUSH: NIE WYKONANO
