STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-POSTEP-GENERACJI-20261225
GOAL: Podczas tworzenia nowej gry silnik zgłasza odbiorcy te same fazy i procenty, w tej samej kolejności, co web na tej samej mapie; mapa i odpowiedzi mostu się nie zmieniają.
ZMIANY/COMMIT: Ocena commitu a7a51f0b5 (branch claude-wip/d4-postep-generacji; kod rundy 2: 735eed9d2). Zakres sprawdzony względem db5ed1e49 (wip dołączone w rundzie 2, zgodnie z dispatchem). Zakres diffu db5ed1e49..a7a51f0b5 (26 plików, bez raportów runs/* poza 00/10/14):
- rust-port/engine/src/bridge.rs (+32, tylko addytywnie: handle_with_progress) — w allowliście.
- rust-port/engine/src/domain/map_gen_progress.rs (nowy) — w allowliście rundy 2.
- rust-port/engine/src/domain/mod.rs (+1 wpis pub mod) — w allowliście rundy 2.
- rust-port/engine/src/domain/mapgen/generate.rs — tylko miejsca zgłoszeń i import; hexes/rand bez zmian.
- rust-port/engine/src/domain/mapgen/rivers_e2/generate.rs, rivers_e2/topup.rs — podkatalog rivers_* (dozwolony), tylko zgłoszenia.
- rust-port/engine/tests/p6_d4_gen_progress.rs (nowy), tests/p6_d4_gen_progress_vectors/** (generator .mjs + 5 JSON) — w allowliście.
- rust-port/engine/tests/suites/{README.md,g04..g12.rs} — wynik tests/suites/generate.py; generate.py --check: OK.
- Poza allowlistą: nic. Brak zmian w mapgen/mod.rs (wpis z rundy 1 usunięty w rundzie 2, netto zero), playable*.rs, playable_map_gen.rs (cache nietknięty), p6_m00_skeleton.rs, Cargo.toml, src-tauri/**, locales, gra/.

TESTY (ocena w świeżym worktree a7a51f0b5, usunięty po ocenie; toolchain 1.100.1, CARGO_BUILD_JOBS=2, CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR, target usunięty):
- cargo test --locked --test suite_g04 p6_d4_ : 101 passed, 0 failed, 4 ignored (ignorowane to istniejące p6_d4_civ_capacity). W tym wszystkie 54 testy p6_d4_gen_progress::* — zielone, w tym p6_d4_progress_76x52_seed_{17,4711,86420,314159,765432}, p6_d4_progress_108x74_seed_{17,4711,86420,314159,765432}, p6_d4_progress_bridge_cached_create_session_reports_done_only, p6_d4_progress_threads_keep_their_own_reports, p6_d4_progress_receiver_is_removed_after_a_panic, p6_d4_progress_river_{all,main_only,off}_76x52, p6_d4_progress_rounding_matches_the_web_report_map_gen_phase.
- cargo test --locked --test bridge_contract : 66 passed, 0 failed (asercje bez zmian).
- cargo fmt -- --check (rust-port/engine): exit 0.
- python3 tests/suites/generate.py --check: OK.
- git diff --check (db5ed1e49..a7a51f0b5, rust-port, dyspozycje): czysto.
- Polskie znaki w dodanych liniach *.rs: 0 trafień (kod EN).
- Nie uruchamiałem ponownie: suite_g06 (raport operatora: 330 passed, w tym p6_m00_skeleton), suite_guard (7 passed wg operatora), cargo clippy -D warnings (exit 0 wg operatora), tools/i18n/check-new-code-en.mjs (0 trafień wg operatora). Nie odtwarzałem generatora wektorów (esbuild/jsdom) — provenans oceniony po nagłówku skryptu i polu "pin" w JSON.

BLOKADY: Brak blokad oceny.

RUNDY: 2/5

ZGODNOŚĆ Z WEBEM (sprawdzone wobec pinu 07d2fbd72, przez git show):
- Miejsca zgłoszeń: wszystkie wywołania reportMapGenPhase w generator.ts (213, 279 pętla terenu z tym samym progiem terenRowStep = floor(height/24), 283, 287, 341, 360, 364, 420, 426, 429, 481, 493, 508 callback, 512, 514, 542 callback 5+localPct*0.75, 552, 554 (85), 614, 618, 630, 634, 645, 648, 687, 744, 847, 849 Gotowe) mają odpowiednik w port (generate.rs: prepare_and_classify, pass_land_sea, pass_relief_and_sanity, pass_coast, pass_rivers, pass_relief_forest_deposits, generate_inner; rivers_e2/generate.rs; rivers_e2/topup.rs).
- Kolejność w pass_rivers: gałąź on && !main_only (prune, set_rivers, topUp, outlets) i gałąź main_only (100 po set_rivers) odpowiadają web 532-552; 85 po obu — jak web 554.
- gen-helpers generateRivers (11813-11926) i topUpRiverGridCoverage (11957, 12046-12078): stage1Budget, raporty per masa / per próba przy aggressive, stage2Total (suma massRiverCoveragePasses z riverRoundProfile), 28+ etap 2, 70+ etap 3, else 88, decor i%3===0 z pathCountBeforeDecor (count), else 96, 96+ domykanie, 100; topUp totalSteps = max(1, passes*masses), step po każdej masie bez continue, 100 po pętli i przy passes==0. Wszystko zgodne.
- reportMapGenPhase: clamp 0..100, Math.round vs f64::round — różnica dotyczy tylko ujemnych .5; wartości są nieujemne, więc zgodne. Cap 99, 100 tylko faza 10 przy 100 — zgodne.
- Wektory: pin 07d2fbd72 w polu "pin"; 76x52: 5 seedów (17, 4711, 86420, 314159, 765432) × 4 typy świata (kontynenty, pangea, wyspy, ziemia), land 0.2-0.6; 108x74 (Mały): 5 przypadków, w tym wyspy (0.5) i ziemia (0.2); dodatkowo river-all/main/off. Każdy ciąg zaczyna się prep 0 (phaseNum 1) i kończy done 100 (phaseNum 10).
- Mapa z odbiorcą i bez: test check_case (identity) porównuje digest i randCalls; wszystkie zielone.

UWAGI (bez zmiany oceny; nie są wadami względem zlecenia):
- Trafienie w FAITHFUL_MAP_CACHE: CreateSession z odbiorcą daje tylko done 100 (zgodnie z pkt 2 rundy 2). Sekwencja web nie jest odtwarzana w tym przypadku; D2-33 powinien to uwzględnić (pasek przeskakuje 0 → 100). Cache jest per proces, więc drugi raz ta sama mapa w tym samym procesie nie daje pełnej sekwencji.
- Test cache (seed 90212) i wątków (90213/90214) mają unikalne ziarna w pliku; nie ma kolizji z innymi testami tego pliku.

NIEMIERZONE / DO KONTROLI PRZED FC:
- Mutacje (kryterium 6) nie były powtórzone w rundzie 2 (operator powołuje się na wyniki R1). Nowa gałąź cache (reports==0 → done) jest pokryta testem p6_d4_progress_bridge_cached_create_session_reports_done_only, który zieleni się tylko przy tej gałęzi; mutacji nie wykonywałem.
- Narzut czasu z odbiorcą i mapy large_map_perf: niezmierzone (zgodnie z raportem operatora).

ZARZUTY (do naprawy przez Obronę, bez zmiany zachowania):
1. rust-port/engine/src/bridge.rs:1498 — doc przy handle_with_progress: „the receiver always ends with `Done`” jest za szerokie. Done przychodzi tylko przy udanym CreateSession (Ok); przy Err (także po wcześniejszych zgłoszeniach generatora) ani przy innych komendach Done nie jest gwarantowany. Oczekiwana poprawka: zawęzić zdanie, np. „for a successful CreateSession the receiver ends with `Done` 100; on an error no `Done` is sent”. Bez zmiany kodu.

NASTĘPNY KROK: Obrona naprawia zarzut 1 (doc) na tej samej gałęzi albo przyjmuje z uzasadnieniem; następnie Final Control. Push -fc przez kierownika działu po osobnej autoryzacji; integracja orkiestratora. Dla D2-33: handle_with_progress(request, sink) w src-tauri/src/lib.rs:199 dla CreateSession; pola zdarzenia JSON: phaseKey, pct, phaseNum, phaseTotal.

DEPLOY/PUSH: NIE WYKONANO
