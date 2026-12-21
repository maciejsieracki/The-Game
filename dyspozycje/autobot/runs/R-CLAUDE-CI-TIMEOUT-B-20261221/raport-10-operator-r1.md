STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-CI-TIMEOUT-B-20261221
GOAL: odczyt przebiegu rust-engine.yml (Linux + Windows) po merge CI-TIMEOUT-A (timeout 90 min), bez zmian w repo
ZMIANY/COMMIT: brak zmian w repo (temat tylko do odczytu); worktree f0eaf6d1f1f56fd10afd0a49a8b1ed3cb32206a7c8 bez zmian
TESTY (pomiar, gh api REST):
 Przebiegi dla gałęzi rust-port-wip/civ3-claude-20261220 bywały anulowane kolejnymi pushami (concurrency):
  - 50737379926 (f0eaf6d1f): cancelled po ~5 min (push 070bd3778)
  - 50737995104 (070bd3778, start 05:48:13Z): cancelled 06:11-06:12Z; "All engine targets" Linux 05:51:06-06:12:04 (~21 min, cancelled), Windows 05:50:31-06:11:52 (~21 min, cancelled); Format check, Public parity and golden vectors = success
  - d0787ca43 (50740994166): zastąpiony kolejnym pushem
  - 50741997619 (HEAD 750b921030f9127f6c7bf21b2a4cc2e258399076, start 06:19:37Z): COMPLETED = FAILURE, jedyny przebieg doprowadzony do końca (brak timeoutu 90 min: kroki ~36-40 min)
 Run 50741997619, kroki (czas UTC):
  Linux job 156579250783 (Public parity, tests, clippy and benchmarks):
   Free disk space success 3m21s | Checkout success 35s | Format check success 5s | Public parity and golden vectors success 44s
   All engine targets FAILURE 06:24:45-07:00:27 (~35m42s) | Clippy, Benchmark profile compile, Deterministic benchmark smoke = SKIPPED (nie zmierzone)
  Windows job 156579251165 (Native Windows ...):
   Format check (batched) success 12s | Public parity and golden vectors success 1m19s
   All engine targets FAILURE 06:22:21-07:02:29 (~40m08s) | Clippy, Benchmark compile, Benchmark smoke = SKIPPED (nie zmierzone)
 Błąd (identyczny na Linux i Windows, jedyny FAILED w obu logach; ~467 bloków "test result: ok" przed nim):
  test norm_terrain_wszystkie_punkty_kodowe ... FAILED
  panicked at rust-port/engine/tests/p6_siege_tactics_inputs_terrain.rs:96:5 (assert_eq fnv64 po wszystkich punktach kodowych)
   left: "273d34b6ba902644" (Rust), right: "44927f2168f660ba" (vectors.json normAllFnv z Node 22); normAllCount zgodny (1112064)
  `cargo test --test p6_siege_tactics_inputs_terrain` : 10 passed; 1 failed
 Wynik w CI: rustc 1.100.1 (20ddd0171 2026-11-25), toolchain "stable".
 Weryfikacja lokalna: ten sam test na rustc 1.97.0 (worktree, f0eaf6d1f) = ok (1 passed). Wniosek (hipoteza silnie poparta, nie dowód przyczyny na poziomie znaku): norm_terrain kończy się `out.to_lowercase()` (rust-port/engine/src/domain/siege_tactics_inputs_terrain.rs:~66); tablice Unicode Rusta 1.100.1 różnią się od Node 22 użytego do wektorów (inna wersja Unicode: nowe/zmienione mapowania lowercase), a tablice NFD/CCC są zamrożone w repo.
 Wolne kroki: najdłuższy pojedynczy test ~16-17 s (bin z 5 testami); czas 36-40 min to głównie kompilacja + wiele binariów; timeout 20 min dawał wcześniej cancel/failure, 90 min wystarcza (przebieg skończył się ~43 min od startu).
BLOKADY: Clippy, Benchmark profile compile, benchmark smoke NIE ZMIERZONE (pomijane po porażce kroku testów); częste anulowanie przebiegów przez nowe pushy na tej gałęzi (concurrency) opóźnia pełny odczyt
RUNDY: 1/5
PROPOZYCJE TEMATÓW NAPRAWCZYCH:
 1. R-CI-NORM-TERRAIN-LOWERCASE: naprawić norm_terrain_wszystkie_punkty_kodowe na rustc 1.100.1 — zamrożona tablica lowercase (generowana z Node 22 jak NFD) zamiast `str::to_lowercase`, albo przypiąć rust-toolchain w CI do 1.97 (decyzja: pin toolchain vs tablica; pin = tanie, tablica = deterministyczne). Najpierw potwierdzić różnicą punktów kodowych (lista cp, gdzie to_lowercase ≠ JS toLowerCase).
 2. Po naprawie: ponowny odczyt CI, by zmierzyć Clippy / benchmark compile / smoke (dziś niezmierzone) i ewentualny nowy próg timeoutu.
 3. (opcjonalnie) concurrency cancel-in-progress na gałęziach wip utrudnia pełne przebiegi — rozważyć odczyt na gałęzi -fc bez dalszych pushy.
NASTĘPNY KROK: Evaluator (weryfikacja liczb z gh api: runy 50741997619, joby 156579250783 / 156579251165); logi lokalnie: /tmp/claude-0/s/652261097068/scratchpad/ci-156579250783.log, ci-156579251165.log
DEPLOY/PUSH: NIE WYKONANO
