STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-CI-ODCZYT-2-20261221
GOAL: odczyt przez gh api REST przebiegów rust-engine.yml (Linux + Windows) i frontend-v2.yml po CI-WIN-WORKDIR dla HEAD gałęzi rust-port-wip/civ3-claude-20261220
ZMIANY/COMMIT: brak zmian w repo (rozpoznanie tylko do odczytu); HEAD worktree = patrz niżej

## Przebiegi (repo maciejsieracki/The-Game)
- 94c7bd2f (HEAD z dispatchu): run 50732589844 CANCELLED 05:14:57 (kolejny push).
- cbefa478: run 50733690206 CANCELLED 05:18 (kolejny push, concurrency cancel-in-progress: true, rust-engine.yml:17-19).
- 36b4fae6: run 50734135422 dobiegł do końca (kolejne pushe nie dotykały rust-port/engine ani workflow, więc nie anulowały) -> wynik CANCELLED przez limit czasu zadania (timeout-minutes: 20, rust-engine.yml:27 Linux i :82 Windows), annotation: "The job has exceeded the maximum execution time of 20m0s".
- frontend-v2.yml dla 15c059a2 (aktualny HEAD zdalny w chwili odczytu): run 50734958830 SUCCESS (job "Typecheck i harness:mapa-duza", 05:24:29-05:25:51). Wcześniej 97b3a70d: SUCCESS.
- Uwaga: poprzedni pełny przebieg c3fd5979 (przed CI-WIN-WORKDIR): Windows padł w kroku 2 "Disable autocrlf" w 4 s; Linux "All engine targets" CANCELLED po 20 min (ten sam limit).

## Run 50734135422 (36b4fae6) — wyniki kroków
Linux (job 156554612790): Free disk space OK (1m11s), Checkout OK, Rust OK, Format check OK, Public parity and golden vectors OK (47 s), All engine targets: CANCELLED po 17m30s (05:21:12-05:38:42, limit joba 20 min), Clippy / Benchmark profile compile / smoke: SKIPPED (nie dotarły).
Windows (job 156554613245): Disable autocrlf OK, Checkout OK, Rust OK, toolchain readback OK, Format check (batched) OK (12 s; os error 206 naprawiony), Public parity and golden vectors OK (1m25s), All engine targets: CANCELLED po 17m28s (05:20:45-05:38:13), Clippy / Bench / smoke: SKIPPED.
=> Testy na Windows RUSZYŁY (CI-WIN-WORKDIR zadziałał). Brak jakiegokolwiek "FAILED"/"panicked"/"error" w logach obu jobów: 0 testów nie przeszło; wszystkie zakończone "test result" = ok. Clippy (-D warnings) i benchmarki NIE ZMIERZONO (niedosięgnięte).

## Dokładny powód: za wolny krok "All engine targets" względem 20 min
- Repo: 576 plików rust-port/engine/tests/*.rs (+ unittests) = każdy to osobny binarny cel.
- Linux: kompilacja `cargo test --all-targets` 2m21s; do 05:38:42 uruchomiono 248 binarek testowych z ~577; ostatnia: p6_k5loop_wiring_a_pin.rs (start 05:33:24), jego testy zmiana_predkosci_w_trakcie_* >60 s każdy (13 ostrzeżeń "has been running for over 60 seconds"), mutanty_sterownika >3 min.
- Windows: kompilacja 5m57s (debug, test profile); uruchomiono 159 binarek z ~577; zawisł/zwolnił na tests\p6_8i_pick.rs: test pick_auto_improvements_matches_pinned_web_vectors "running for over 60 seconds" od 05:34:32 do anulowania 05:38:13 (>3,5 min); wcześniej tryb_reczny_ciala_* >60 s.
- Ekstrapolacja: ok. 43% (Linux) i 28% (Windows) binarek w limicie; potrzeba kilkukrotnie więcej czasu, nie kilku minut.

## Propozycje tematów naprawczych
1. R-CLAUDE-CI-TIMEOUT-A (INFRA): rust-engine.yml:27 i :82 timeout-minutes 20 -> 60 (Linux i Windows; limit hosted runnera 360); ewentualnie rozdzielić "All engine targets" na osobne joby/shardy (np. `--test 'p6_*'` vs reszta) z cache `Swatinem/rust-cache` (kompilacja Windows 6 min bez cache). Bezpieczne, bez zmiany gry.
2. R-CLAUDE-CI-TESTY-WOLNE-A (GAME/INFRA): zmierzyć i skrócić najwolniejsze testy debug: rust-port/engine/tests/p6_8i_pick.rs (pick_auto_improvements_matches_pinned_web_vectors, >3,5 min na Windows), p6_k5loop_wiring_a_pin.rs (zmiana_predkosci_w_trakcie_* i *_mutanty_sterownika_daja_fail, >1-3 min), tryb_reczny_ciala_* (>60 s); opcje: [profile.test] opt-level=1/2 dla civ-engine w rust-port/engine/Cargo.toml lub #[ignore] + osobny krok nightly. Wynik pomiaru lokalnego poprzedzić `cargo test --release --test p6_8i_pick`.
3. R-CLAUDE-CI-CLIPPY-ODCZYT-3 (po 1): powtórny odczyt, żeby po raz pierwszy zmierzyć Clippy -D warnings, Benchmark profile compile i smoke na Linux i Windows (dziś SKIPPED).
4. Uwaga procesowa: pushe do gałęzi z zmianami w rust-port/engine anulują trwający przebieg (concurrency cancel-in-progress); ~35 min obserwacji dało 1 pełny przebieg (przerwany limitem czasu). Przy temacie 1 rozważyć `cancel-in-progress: false` albo workflow_dispatch na stałym SHA.

TESTY: nie uruchamiano lokalnie; odczyt wyłącznie gh api REST (actions/runs, /jobs, /actions/jobs/{id}/logs, annotations). Logi: scratchpad/log-156554612790.txt, log-156554613245.txt.
BLOKADY: brak (limit czasu CI jest wynikiem, nie blokadą odczytu)
RUNDY: 1/5
NASTĘPNY KROK: Evaluator; potem orkiestrator wybiera temat 1 (timeout) i 2 (wolne testy)
DEPLOY/PUSH: NIE WYKONANO
