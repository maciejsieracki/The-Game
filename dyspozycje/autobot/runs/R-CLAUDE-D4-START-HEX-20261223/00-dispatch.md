TEMAT: R-CLAUDE-D4-START-HEX-20261223
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: GAME
ŚCIEŻKA: A (Workflow)
MODEL + EFFORT per rola: opus/low dla Operatora, Evaluatora, Obrony i Final Control (generator map pod 3D)

## WYZWALACZ
Decyzja właściciela 2026-12-23: dział D4, co najmniej 3 tematy naraz. Pozycja 11 sekcji D4 w ZADANIA-DZIALOW.md. Dane wejściowe: robocza wersja STAN-MAPGEN.md (temat R-CLAUDE-D4-STAN-MAPGEN-20261223, jeszcze bez Final Control), więc każdą tezę potwierdź w kodzie.

## KONTEKST
Web (pin 07d2fbd72): findBestPlayerStartHex w gra/src/map/startScoring.ts, wołane w units/setup.ts (computeStartPlacements); w nowej grze start gracza pochodzi z planu klastra (map/clusters.ts computeClusters, map/cluster-spawn.ts). Port: rust-port/engine/src/domain/mapgen/cluster_mass.rs (find_best_player_start_hex), mapgen/cluster_compute.rs (compute_clusters, build_cluster_spawn_plan), start_position.rs, użycie w playable_map_gen.rs. Istnieje test p6_m10_start_scoring. Według roboczego STAN-MAPGEN brakuje testu seedów na pełnych mapach dla ścieżki planu klastra, a przy braku planu web daje heks (0,0), port heks z punktacji.

## GOAL
Dla tych samych map i ustawień port wybiera ten sam heks startowy gracza co web, zarówno przez findBestPlayerStartHex, jak i przez plan klastra używany w nowej grze, a dowodzi tego test na ustalonych seedach.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. NOWY test tests/p6_d4_start_hex.rs porównuje z wektorami z uruchomionego webu, na mapach generowanych z tego samego seeda i genOpts: wynik findBestPlayerStartHex oraz playerStartHex z planu klastra. Zbiór: co najmniej 5 seedów i 4 typy świata łącznie, w tym co najmniej jedna mapa Standardowa; w raporcie podany czas testu.
2. Test woła wierny generator (mapgen::generate::generate) z jawnie podanymi opcjami, a nie przez session_gen_opts, które zmienia równoległy temat R-CLAUDE-D4-GENOPTS-GENERATE-20261223.
3. Nietautologiczność: mutacja punktacji lub wyboru klastra czerwieni test (cofnięta przez kopię pliku).
4. Zachowanie przy braku planu klastra: ustalone na pinie, czy ten przypadek jest osiągalny w nowej grze webu i co wtedy widzi gracz. Rozjazd wymagający zmiany playable_map_gen.rs opisz dokładnie (plik:linia, oczekiwana zmiana) jako resztę do pozycji 13, bez zmiany tego pliku.
5. Rozbieżność wykryta w mapgen/cluster_*.rs lub start_position.rs jest naprawiona w tym temacie, a p6_m10_*, p6_1c_start_cluster i nowy test są zielone.

## ALLOWLISTA
rust-port/engine/tests/p6_d4_start_hex.rs, rust-port/engine/tests/p6_d4_start_hex_vectors/**; rust-port/engine/src/domain/mapgen/cluster_mass.rs, cluster_compute.rs, cluster_layout.rs, cluster_rivals.rs i domain/start_position.rs (tylko przy udowodnionej rozbieżności); dyspozycje/autobot/runs/R-CLAUDE-D4-START-HEX-20261223/**

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Wektory pochodzą wyłącznie z uruchomionego kodu pinu, nie z portu. Porównanie na ręcznie zbudowanej małej mapie nie zastępuje pełnej mapy z generatora. Jeśli port i web się różnią, przyczyną do sprawdzenia jest najpierw wejście (te same opcje, ta sama mapa), a dopiero potem algorytm.

## IZOLACJA
worktree /tmp/claude-0/s/130721666475/scratchpad/wt-start-hex, gałąź claude-wip/d4-start-hex, baza 20d43dc10c92113721cf0ddbc8bdb1a827bd5f28. Równolegle działają inne tematy D4 w osobnych worktree; nie dotykaj ich.

## BRAMKI
CARGO_BUILD_JOBS=2. Testy tematu; cargo fmt --check; cargo clippy --locked --all-targets -- -D warnings (w rust-port/engine); git diff --check; diff wobec bazy = allowlista. Porażka testu istniejąca już na bazie: potwierdź tym samym testem na bazie i opisz, nie naprawiaj.

## PROCEDURA NAPRAWCZA PRZY FAIL
Evaluator: ponumerowane zarzuty (plik:linia, oczekiwana poprawka). Obrona: PRZYJMUJĘ/ODRZUCAM z dowodem, poprawki na tej samej gałęzi. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Kod nowy po angielsku. Bez zmian gra/, bez merge, PR, push, parity-v2, deployu. Osłabienie, #[ignore] lub zmiana istniejących asercji tylko wtedy, gdy stara wartość jest udowodnionym odstępstwem od webu; wymień każdą w raporcie.

## OBIEG
Operator → Evaluator → Obrona (gdy są zarzuty) → Final Control → push -fc przez kierownika działu → integracja orkiestratora.
