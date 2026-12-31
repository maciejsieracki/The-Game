STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-AI-TECHY-EPOKI-STARTU-20261231
GOAL: Każdy AI (rywale i miasta-państwa, także powstające po pierwszym mieście) dostaje przy starcie w późniejszej epoce technologie wcześniejszych epok jak w webie.
ZMIANY/COMMIT: ocenia commit 0456d018d5 (gałąź claude-wip/d4-ai-techy, baza 8db43d0c2c). Diff względem bazy: 19 plików.
  - Kod domeny (allowlista domain/**): rust-port/engine/src/domain/player_research.rs (helper grant_ai_owner_start_techs), rust-port/engine/src/domain/playable.rs (nadanie przy starcie dla rejestru AI planu startu), rust-port/engine/src/domain/playable/first_city.rs (nadanie dla właścicieli zarejestrowanych przy zakładaniu pierwszego miasta).
  - Testy (allowlista): rust-port/engine/tests/p6_d4_ai_start_techs.rs (nowy), rust-port/engine/tests/p6_d4_ai_start_techs_vectors/web-start-techs.json i gen_web_start_techs.py (nowe), rust-port/engine/tests/suites/{README.md,g04..g12.rs} (zmiany wygenerowane przez generate.py).
  - Raporty: dyspozycje/autobot/runs/R-CLAUDE-D4-AI-TECHY-EPOKI-STARTU-20261231/{00-dispatch,10-operator-r1,12-obrona-r1}.md.
  - Poza allowlistą: brak. gra/ nietknięte. Cargo.toml nietknięty. Brak zmian w WERSJE.md.
  - Ustalenie porządkowe: w worktree wykonawcy leżą nieskomitowane pliki 11-evaluator-r1.md i 14-operator-r2.md (w runs/**, poza commitem; nie wpływa na zakres).
  - Mój worktree: /tmp/claude-0/s/130721666475/scratchpad/wf-ai-techy/eval-HY-EPOKI-STARTU-20261231-r2 (detached 0456d018d5), usunięty po ocenie; target usunięty.

TESTY:
  Kryterium 1 (web, pin 07d2fbd72, sprawdzone przez git show):
    - setupAiOwnerEpoch: gra/src/main.ts:2582-2586 (initOwnerEra + grantTechEpokWczesniejszych + aiResearchDone.set).
    - Wywołania: main.ts:2592 (initAllAiOwnersForNewGame, z main.ts:45185 przy nowej grze); main.ts:2620 (repairAiRosterFromMap, z main.ts:46807 przy wczytaniu); main.ts:10938 (applyClusterStartPlan, zdefiniowane w 10842, wołane z main.ts:45176 przy nowej grze); main.ts:11132 (spawnPendingSameTypeRivals, 11057, rywale).
    - Człowiek: main.ts:44933. Numery linii w komentarzach kodu i w raporcie zgodne z pinem.
    - Miasta-państwa z obcych klastrów: spawnPendingForeignClusters (main.ts:11304) nie wywołuje setupAiOwnerEpoch; ich właściciele są w plan.aiOwnerCivMap i dostają zbiór w applyClusterStartPlan (10936-10938). Port obejmuje je przez rejestr start_plan.ai_owners (start) i rejestr po zakładaniu pierwszego miasta (first_city). Zgodne co do zbioru.
  Kryterium 2 (zbiór = web dla każdej epoki): grantTechEpokWczesniejszych (gra/src/game/research.ts:596-612): braz -> Kamień; zelazo -> Kamień + Brąz; dokładne dopasowanie pola Epoka; kamien -> pusty. Port starting_researched_techs (player_research.rs:518-534) ma tę samą logikę. Wektory JSON wygenerowane z tech.json z pinu przez gen_web_start_techs.py (lustro logiki web, nie uruchomiony kod web; uzasadnienie: dane z pinu, zgodnie z dispatchem). Test engine_start_techs_equal_web_grant_for_every_epoch: PASS (liczności 0/12/24).
  Kryterium 3 (sejw round-trip, start kamienia): ai_start_techs_survive_save_round_trip PASS; kamien_start_gives_ai_no_techs PASS.
  Kryterium 4 (mutacja): wyłączenie obu wywołań grant (argument &Vec::new() w playable.rs i first_city.rs) -> 3 z 5 testów FAILED (ai_owners_get_web_start_techs_in_braz_and_zelazo, rivals_founded_with_first_city_get_web_start_techs, ai_start_techs_survive_save_round_trip). Czerwień potwierdzona. Mutacja cofnięta (git checkout), worktree usunięty.

  Bramki wykonane w świeżym worktree 0456d018d5 (CARGO_TARGET_DIR prywatny, RUSTUP_TOOLCHAIN=1.100.1, CARGO_INCREMENTAL=0, debug wyłączony):
    - cargo test --test suite_g04 p6_d4_ai_start_techs: 5 passed, 0 failed.
    - cargo fmt --check: czysto.
    - cargo clippy --all-targets -- -D warnings (civ-engine): czysto, EXIT 0.
    - git diff --check 8db43d0c2c HEAD: czysto.
    - tools/i18n/check-new-code-en.mjs --mode error: 0 trafień, 229 dodanych linii w 13 plikach sprawdzonych.
    - generate.py w tests/suites: uruchomiony ponownie, 0 zmienionych plików (wynik zgodny z commitem); test_generate.py: 7 testów OK.
    - cargo test -p civ-engine --no-fail-fast: przerwane limitem czasu (EXIT 124) przed końcem. Wyniki częściowe: 46 binariów testowych zakończonych, 4649 passed, 0 failed, brak FAILED/panicked w logu. Pozostałe binaria nie zostały uruchomione.
  NIE wykonano: cargo test dla client i view-model (wymagane dispatchem); pełne uruchomienie civ-engine do końca. Te luki nie wskazują wady w kodzie, ale bramka nie jest domknięta.

BLOKADY: brak wad w zakresie tematu. Niedomknięte bramki: pełny cargo test civ-engine (częściowo, 0 błędów w zebranej części), cargo test client i view-model (nie uruchomione).

RUNDY: 2/10 (ocena rundy 2; bez zużycia limitu ponad planowany obieg).

NASTĘPNY KROK: Final Control: domknąć niewykonane bramki (pełny civ-engine, client, view-model) na czystym worktree przed integracją. Kod nie wymaga poprawki. Do rozważenia poza tym tematem (nie blokuje): web repairAiRosterFromMap (main.ts:2620, ścieżka wczytania) również nadaje epokę brakującym właścicielom AI; port nie ma odpowiednika. Dispatch dotyczy startu, więc to uwaga, nie wada.

DEPLOY/PUSH: NIE WYKONANO
