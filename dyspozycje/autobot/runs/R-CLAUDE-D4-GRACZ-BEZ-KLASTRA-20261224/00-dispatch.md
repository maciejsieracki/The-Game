TEMAT: R-CLAUDE-D4-GRACZ-BEZ-KLASTRA-20261224
RUNDA: 1/5
DATA: 2026-12-24
DOMAIN: GAME
ŚCIEŻKA: A (Workflow)
MODEL + EFFORT per rola: opus/low dla Operatora, Evaluatora, Obrony i Final Control (generator mapy pod 3D)

## WYZWALACZ
Pozycja 29 sekcji D4 w ZADANIA-DZIALOW.md: „Standardowy/wyspy 20–40% lądu przy 0 miast-państw nie daje klastra gracza (5 z 5 seedów w pomiarze poz. 26); sprawdzić z pinem, naprawa tylko przy różnicy”.

## KONTEKST
Pomiar pozycji 26 (gałąź claude-wip/d4-macierz-cywilizacji, plik rust-port/engine/tests/p6_d4_civ_capacity_data/mapy-czas-generacji.csv): Standardowy 168x120, wyspy, ląd 20, 30 i 40%, seedy 1-5, status BRAK_KLASTRA_GRACZA. Uwaga: to dane dawnego generatora (znacznik 1, FAITHFUL); nowe gry używają CURRENT (znacznik 2), więc najpierw sprawdź, czy zjawisko występuje na CURRENT.
Port: rust-port/engine/src/domain/mapgen/cluster_compute.rs (compute_clusters; build_cluster_spawn_plan ok. l. 1343-1440: pusty klaster gracza daje start w (0,0)), domain/start_position.rs (build_cluster_start_plan), domain/playable_map_gen.rs (build_session_cluster_start_plan).
Web (pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75): gra/src/map/clusters.ts:752, 1263, 2584, 2660, 3788 (środek klastra gracza i ścieżki awaryjne), gra/src/map/cluster-spawn.ts:216-250, gra/src/game/cluster-start.ts, gra/src/main.ts:10875 (przyjęcie planu przez sesję), gra/src/game/first-player-city.ts:27-32.
Wzorce generatorów wektorów: rust-port/engine/tests/p6_d4_start_hex*, p6_d4_golden_maps_vectors/, p6_d4_relief_seeds_vectors/.

## GOAL
Dla wysp z małym udziałem lądu i 0 miast-państw port daje graczowi dokładnie ten sam klaster albo jego brak i ten sam start co web, a strzeże tego test z wektorami z uruchomionego pinu.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Pomiar web i port na tych samych opcjach: Standardowy wyspy 20, 30, 40% × co najmniej 3 seedy (w tym 1 i 2) × 0 miast-państw oraz domyślna liczba miast-państw; dodatkowo po 1 seedzie: Mały wyspy 20% i Standardowy kontynenty 20%, oba przy 0 miast-państw. Wejście (genOpts, liczba cywilizacji, epoka, seed) wykazane jako równe. Limit 10 min na mapę webu; przekroczenie to NIE_ZMIERZONO, nigdy „zgodne”.
2. Dla każdej konfiguracji porównane: mapa (skrót), liczba miast w każdym klastrze, indeks klastra gracza, start gracza, stolice i sloty obcych cywilizacji, liczba rywali tego samego typu.
3. Raport mówi wprost, co web robi, gdy gracz nie ma klastra (start w (0,0)? wybór zastępczy? komunikat?), z plikiem i linią, i czy sesja portu zachowuje się tak samo aż do założenia pierwszego miasta.
4. Każda różnica ma ustaloną pierwszą różniącą się fazę i jest naprawiona jak w webie (linia pinu). Brak różnicy jest poprawnym wynikiem: wtedy kodu gry nie zmieniasz.
5. NOWY test tests/p6_d4_player_cluster.rs z wektorami pinu: co najmniej 4 konfiguracje, w tym przypadek bez klastra gracza (jeśli istnieje na CURRENT) i kontrolny z klastrem; bez #[ignore]; łącznie do 3 min w profilu używanym przez CI.
6. Nietautologiczność: co najmniej 2 mutacje portu w ścieżce wyboru klastra gracza czerwienią nowy test; cofnięte przez kopię pliku.
7. Zielone: nowy test, p6_d4_start_hex, p6_d4_genopts_session, p6_d4_golden_maps, suite_guard.

## ALLOWLISTA
rust-port/engine/tests/p6_d4_player_cluster.rs, rust-port/engine/tests/p6_d4_player_cluster_vectors/**; rust-port/engine/tests/suites/** i rust-port/engine/Cargo.toml wyłącznie jako wynik tests/suites/generate.py; tylko przy udowodnionej różnicy: rust-port/engine/src/domain/mapgen/{cluster_compute.rs,cluster_layout.rs,cluster_mass.rs,cluster_rivals.rs}, rust-port/engine/src/domain/start_position.rs; dyspozycje/autobot/runs/R-CLAUDE-D4-GRACZ-BEZ-KLASTRA-20261224/**
NIE zmieniasz playable*.rs ani playable/** (pozycja 7). Jeśli różnica leży tylko tam, zakończ BLOCK z opisem.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Wektory wyłącznie z uruchomionego kodu pinu. Najpierw identyczność wejścia, potem algorytm. Konfiguracji niezmierzonej nie wolno opisać jako zgodnej.

## IZOLACJA
worktree /tmp/claude-0/s/130721666475/scratchpad/wt-gracz-bez-klastra, gałąź claude-wip/d4-gracz-bez-klastra, baza 90bf5b6edbf3cd103b5ce83eb183c139eee77f36 (wip). Równolegle działają inne tematy D4 w osobnych worktree; nie dotykaj ich plików ani procesów. Procesy zatrzymuj WYŁĄCZNIE po PID zapisanym przy ich uruchomieniu ($!). Zakazane jest pkill, killall oraz kill z listy pgrep/ps po wzorcu.

## BRAMKI
CARGO_BUILD_JOBS=2, CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR; najwyżej 2 ciężkie procesy naraz; niezależne pomiary prowadź równolegle w tym limicie, w tle, z zapisem po każdej mapie. Po dodaniu testu: python3 tests/suites/generate.py i zatwierdzenie wyniku. Testy z kryterium 7; cargo fmt --check; cargo clippy --locked --all-targets -- -D warnings (w rust-port/engine); git diff --check; diff wobec bazy = allowlista. esbuild instaluj we własnym katalogu roboczym. W gra/ nie uruchamiaj npm run build ani dev.

## PROCEDURA NAPRAWCZA PRZY FAIL
Evaluator: ponumerowane zarzuty (plik:linia, oczekiwana poprawka). Obrona: PRZYJMUJĘ/ODRZUCAM z dowodem, poprawki na tej samej gałęzi. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
Najpierw web: jeśli kod pinu rozstrzyga sprawę, robisz jak web, bez pytania, i podajesz plik:linia; DECISION_REQUIRED i „decyzja człowieka” tylko wtedy, gdy web nie rozstrzyga albo jest konflikt.
Minimalna wersja Rust to 1.88: nie używaj nowszych API.
R-PROC-AUTOBOT.md §9. Kod nowy i komentarze w kodzie po angielsku. Bez zmian gra/, bez merge do wip, PR, push, parity-v2, deployu. Osłabienie, #[ignore] lub zmiana istniejących asercji tylko wtedy, gdy stara wartość jest udowodnionym odstępstwem od webu; wymień każdą w raporcie.

## OBIEG
Operator → Evaluator → Obrona (gdy są zarzuty) → Final Control → push -fc przez kierownika działu → integracja orkiestratora.

## DOPISEK KIEROWNIKA DZIAŁU 2026-12-24 (po BLOCK Operatora w rundzie 1)
Kryteria testów i dowodów zostają bez zmian; rozstrzygnięty jest tylko los różnicy w sesji.
- Różnica: bez klastra gracza web przyjmuje start (0,0) na morzu (main.ts:10875) i gracz utyka, a sesja portu bierze start z punktacji (playable_map_gen.rs:485-492 i gałąź None).
- Tę sprawę rozstrzygnął już właściciel: dyspozycje/rust-port/REJESTR-RUST.md na claude/rust-sivvrn, „2026-12-23 — decyzje właściciela (ABC)”, pkt 2 „Start gracza bez klastra lądu”. Odrzucił oba warianty; gracz wybiera miejsce PIERWSZY, potem reszta. To zatwierdzone odstępstwo od webu, realizuje je pozycja D4-27 START-GRACZ-PIERWSZY.
- Dlatego start (0,0) NIE jest przenoszony do sesji portu ani tu, ani w pozycji 7. Sesji (playable*.rs) ten temat nadal nie zmienia.
- GOAL i kryterium 4 dotyczą generatora klastrów i planu startu (cluster_compute, start_position). Różnica w sesji ma być w raporcie nazwana wprost jako różnica przekazana do D4-27, nigdy jako zgodność.
- Obieg: ta sama runda 1, dalej Evaluator, od commitu raportu Operatora 37e04d837.
