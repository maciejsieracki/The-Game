TEMAT: R-CLAUDE-D4-START-WARIANTY-20261230
RUNDA: 1/5
DATA: 2026-12-30
DOMAIN: GAME
ŚCIEŻKA: A (Workflow)
MODEL + EFFORT per rola: sonnet/high dla Operatora, Evaluatora, Obrony i Final Control (generator mapy pod 3D)

## WYZWALACZ
Pozycja 38 sekcji D4 w ZADANIA-DZIALOW.md: start gracza, stolice i sloty cywilizacji = web dla epok innych niż kamień, wszystkich cywilizacji gracza, trzech trudności i ręcznie wybranych przeciwników. Pozycje 11 i 29 sprawdziły tylko rzymian i kamień.

## KONTEKST
Web (pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75): gra/src/map/cluster-spawn.ts (buildClusterSpawnPlan ok. :216), gra/src/game/cluster-start.ts (preferredCivIds ok. :109), gra/src/map/clusters.ts, gra/src/main.ts (zakładanie startowe, bonusy trudności).
Port: rust-port/engine/src/domain/mapgen/cluster_compute.rs:1343 (build_cluster_spawn_plan), domain/playable_map_gen.rs (:379, :509), domain/playable.rs (:1575), domain/playable/first_city.rs. Numery linii to wskazówki. Istniejące testy i generatory wektorów: tests/p6_d4_player_cluster*, p6_d4_start_hex*, p6_d4_rival_distance*.

## GOAL
Dla macierzy: epoka (kamień, brąz, żelazo) x cywilizacja gracza (wszystkie dostępne w epoce) x trudność (3) x ręcznie wybrani przeciwnicy (co najmniej 2 zestawy) start w porcie = web: hex gracza, stolice, sloty i cywilizacje przeciwników, liczba i kolejność losowań.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Macierz opisana z uzasadnieniem pokrycia; każda wartość każdej osi występuje, a pary oś-oś, które mają różne gałęzie kodu, są ujęte.
2. Wektory z uruchomionego kodu pinu; identyczne wejście (mapa) sprawdzone przed porównaniem algorytmu.
3. Port = web na wszystkich wektorach; każda różnica ma przyczynę i jest naprawiona jak w webie (plik:linia). Brak różnicy = brak zmian kodu gry.
4. NOWY test tests/p6_d4_start_variants.rs; mutacja co najmniej po jednej na oś (epoka, cywilizacja gracza, trudność, przeciwnicy) czerwieni test.
5. Zielone: p6_d4_player_cluster, p6_d4_start_hex, p6_d4_genopts_session.

## ALLOWLISTA
rust-port/engine/tests/p6_d4_start_variants.rs i katalog _vectors; tests/suites/** i Cargo.toml tylko z generate.py; tylko przy udowodnionej różnicy: rust-port/engine/src/domain/{playable.rs,playable_map_gen.rs,mapgen/cluster_compute.rs,mapgen/cluster_layout.rs,mapgen/cluster_mass.rs}; dyspozycje/autobot/runs/R-CLAUDE-D4-START-WARIANTY-20261230/**. Bez nowych plików w src/domain/mapgen/. Nie zmieniaj playable/first_city.rs.

## IZOLACJA
worktree /tmp/claude-0/s/130721666475/scratchpad/wt-start-warianty, gałąź claude-wip/d4-start-warianty, baza c9325479eb79e3276bdb7c96db1512faca8367bf. Inne tematy D4 działają równolegle; nie dotykaj ich plików ani procesów. Procesy zatrzymuj tylko po własnym PID; bez pkill, killall i kill po wzorcu. Na końcu etapu bez procesów w tle, mutacji i własnych worktree.

## BRAMKI
RUSTUP_TOOLCHAIN=1.100.1, CARGO_BUILD_JOBS=2, CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR usuwany po bramkach. Nowy test; pełne suite z nim; suite z p6_m00_skeleton; suite_guard; generate.py; cargo fmt --check; clippy -D warnings; git diff --check; diff = allowlista. Nowy test do 90 s, bez #[ignore]. W gra/ nie uruchamiaj build ani dev; esbuild we własnym katalogu roboczym.
KOD-EN: komentarze i nazwy testów po angielsku, bez polskich znaków w kodzie; dane gry z `i18n-allow: <powód>`: node tools/i18n/check-new-code-en.mjs --mode error --base 0000000000000000000000000000000000000000 --fallback-base origin/main --base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*' --push

## GRANICE
Najpierw web; DECISION_REQUIRED tylko gdy web nie rozstrzyga. MSRV 1.88. R-PROC-AUTOBOT.md §9. Bez zmian gra/, merge do wip, PR, push, parity-v2, deployu. Nie osłabiaj istniejących asercji.

## OBIEG
Operator → Evaluator → Obrona → Final Control → push -fc przez kierownika → integracja orkiestratora. Po 5 rundach LIMIT-5-EXCEEDED.
