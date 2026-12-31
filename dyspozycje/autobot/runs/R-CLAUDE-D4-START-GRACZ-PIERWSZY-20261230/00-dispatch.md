TEMAT: R-CLAUDE-D4-START-GRACZ-PIERWSZY-20261230
RUNDA: 1/5
DATA: 2026-12-30
DOMAIN: GAME
ŚCIEŻKA: A (Workflow)
MODEL + EFFORT per rola: haiku/medium dla Operatora, Evaluatora, Obrony i Final Control (praca nie-3D)

## WYZWALACZ
Pozycja 27 sekcji D4 w ZADANIA-DZIALOW.md oraz decyzja właściciela 2026-12-23 (ABC, pkt 2a), zapisana w dyspozycje/rust-port/REJESTR-RUST.md na gałęzi claude/rust-sivvrn: „Gracz wybiera miejsce PIERWSZY, potem rozmieszczane są pozostałe cywilizacje. Jeśli dla części zabraknie miejsca, gracz po założeniu pierwszego miasta dostaje komunikat, ile cywilizacji nie zmieściło się na mapie.” Zatwierdzone odstępstwo od webu.

## KONTEKST
Web (pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75): gra/src/map/clusters.ts (układ klastrów), gra/src/game/cluster-spawn.ts, cluster-start.ts, main.ts (:11150-11420 zakładanie miast startowych i obcych). Zachowanie webu poza tym odstępstwem zostaje bez zmian.
Port: rust-port/engine/src/domain/playable_map_gen.rs (ok. :485-518 generate_session_map*, :645-690 fallback startu), domain/playable.rs, domain/playable/first_city.rs (założenie pierwszego miasta, miasta obcych; po D4-30, jeśli jest w bazie), domain/start_position.rs. Ustalenie: start z punktacji w porcie różni się od webowego (0,0) w gałęzi None (ok. playable_map_gen.rs:656). Silnik nie sprawdza kręgu startu ani nie blokuje tury bez miasta (to osobna pozycja 40, nie rób tego tutaj). Numery linii to wskazówki.

## GOAL
Gracz zawsze dostaje miejsce startu jako pierwszy, niezależnie od liczby cywilizacji; pozostałe cywilizacje rozmieszczane są potem. Gdy któraś się nie mieści, po założeniu pierwszego miasta gracz dostaje komunikat z liczbą cywilizacji, które się nie zmieściły (Fluent pl i en).

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Na mapach z pomiaru poz. 26, na których dziś gracz nie ma klastra lub ktoś wypada, gracz ma prawidłowy start (przejezdny heks z przejezdnym sąsiadem, według reguł webu dla gracza).
2. Na mapach, gdzie dziś wszyscy się mieszczą, wynik jest identyczny jak przed zmianą (bit w bit: pozycje, właściciele, nazwy, losowania), z testem na istniejących wektorach; jeśli kolejność „gracz pierwszy” musi zmienić wynik, wykaż to i opisz, a nie zmieniaj wektorów po cichu.
3. Liczba niezmieszczonych cywilizacji jest wystawiona w kontrakcie i komunikat pojawia się dokładnie raz po założeniu pierwszego miasta, tylko gdy liczba > 0; klucze Fluent w pl i en; zapis i wczytanie nie powtarzają komunikatu.
4. NOWY test tests/p6_d4_player_first_start.rs; mutacja każdego kryterium 1-3 czerwieni test.
5. Zielone: p6_d4_player_cluster, p6_d4_start_hex, p6_d4_rival_distance (jeśli jest), bridge_contract.

## ALLOWLISTA
rust-port/engine/tests/p6_d4_player_first_start.rs i jego katalog _vectors; rust-port/engine/tests/suites/** i Cargo.toml tylko z generate.py; rust-port/engine/src/domain/{playable.rs,playable_map_gen.rs,start_position.rs,playable/first_city.rs}; rust-port/engine/src/bridge.rs (tylko nowe pole liczby); istniejące testy kontraktu pól stanu na starcie (r3d_ruch_sciezka_kontrakt.rs RESPONSE_KEYS, tylko dopisanie klucza); pliki Fluent pl/en komunikatów (rust-port/i18n/** lub src-tauri/frontend-v2, zależnie od miejsca komunikatu) i src-tauri/frontend-v2/src/** tylko dla wyświetlenia komunikatu z testem node; dyspozycje/autobot/runs/R-CLAUDE-D4-START-GRACZ-PIERWSZY-20261230/**. Jeśli potrzebny inny plik, opisz i zgłoś DECISION_REQUIRED.

## IZOLACJA
worktree /tmp/claude-0/s/130721666475/scratchpad/wt-start-pierwszy, gałąź claude-wip/d4-start-pierwszy, baza ed6a27a963de3040f25331df7a191a5c63daa177. Równolegle działają inne tematy D4; nie dotykaj ich plików ani procesów. Procesy zatrzymuj wyłącznie po własnym PID; bez pkill, killall i kill po wzorcu. Na końcu etapu bez procesów w tle, mutacji i własnych worktree.

## BRAMKI
RUSTUP_TOOLCHAIN=1.100.1, CARGO_BUILD_JOBS=2, CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR usuwany po bramkach. Nowy test; PEŁNE suite, w którym on jest; suite z p6_m00_skeleton; suite_guard; bridge_contract; generate.py; cargo fmt --check; clippy -D warnings; client i view-model; przy zmianie frontu npm ci, check, typecheck, testy node; git diff --check; diff = allowlista. Nowy test do 90 s, bez #[ignore]. W gra/ nie uruchamiaj build ani dev.
KOD-EN (blokuje CI): komentarze i nazwy testów po angielsku, bez polskich znaków w kodzie; dane gry z `i18n-allow: <powód>`: node tools/i18n/check-new-code-en.mjs --mode error --base 0000000000000000000000000000000000000000 --fallback-base origin/main --base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*' --push

## GRANICE
Najpierw web: poza zatwierdzonym odstępstwem robisz jak web i podajesz plik:linia; DECISION_REQUIRED tylko gdy web nie rozstrzyga. Nie dodawaj plików w src/domain/mapgen/. MSRV Rust 1.88. R-PROC-AUTOBOT.md §9. Bez zmian gra/, merge do wip, PR, push, parity-v2, deployu. Nie osłabiaj istniejących asercji.

## OBIEG
Operator → Evaluator → Obrona → Final Control → push -fc przez kierownika → integracja orkiestratora. Po 5 rundach LIMIT-5-EXCEEDED.

## DOPISEK KIEROWNIKA DZIAŁU 2026-12-30 (runda 2)
BLOCK rundy 1 wynikał częściowo z błędnej ścieżki w tym dispatchu. Pliki pinu istnieją: gra/src/map/cluster-spawn.ts (nie game/), gra/src/game/cluster-start.ts, gra/src/map/clusters.ts, gra/src/main.ts. Port: playable.rs:1575 wywołuje generate_session_map_with_clusters (playable_map_gen.rs:509), ono build_cluster_spawn_plan (playable_map_gen.rs:379, mapgen/cluster_compute.rs:1343). W allowliście są dodatkowo istniejące pliki rust-port/engine/src/domain/mapgen/{cluster_compute.rs,cluster_layout.rs,cluster_mass.rs} (bez nowych plików w tym katalogu).
Praca ma być wykonana w tej rundzie, etapami, z commitem po każdym: (1) pomiar PRZED: które konfiguracje nie dają graczowi klastra lub gubią cywilizacje (wektory/pomiar poz. 26 w tests/p6_d4_civ_capacity*), (2) zmiana kolejności „gracz pierwszy”, (3) licznik niezmieszczonych i komunikat, (4) test i mutacje, bramki. BLOCK tylko przy konkretnej, udowodnionej przeszkodzie, nie przy rozmiarze zadania.

## DOPISEK KIEROWNIKA DZIAŁU 2026-12-30 (runda 3)
Model Sonnet, effort high (decyzja właściciela z formularza, tylko dla tego tematu). Ustalenia rundy 2 (etap 1, pomiar PRZED): brak klastra gracza w 105 z 540 wierszy (Standardowy/wyspy, L20-40), wyłącznie przy liczbie rywali 0. Prawdopodobna przyczyna to pusty układ miast gracza (cluster_compute.rs ok. :730-790), a nie kolejność przydziału; to hipoteza do sprawdzenia. Pliki pinu jak w dopisku rundy 2. Commit po każdym etapie.

## DOPISEK KIEROWNIKA DZIAŁU 2026-12-30 (runda 4)
Po DECISION_REQUIRED rundy 3 allowlista zostaje rozszerzona o rust-port/engine/tests/p6_d4_player_cluster.rs oraz locales/{pl,en}/session.ftl (w katalogu głównym repo) (tam leżą teksty Fluent; ścieżki z dispatchu były błędne). Powód: zatwierdzone odstępstwo właściciela (REJESTR-RUST.md 2026-12-23 pkt 2) zmienia zachowanie dla map bez klastra gracza. Zmiana testu tylko jak w diffie z raportu 18-operator-r3: dla map z klastrem asercje bez zmian; dla map bez klastra porównania z webem pozostałych kluczy zostają, a w miejsce pustych aiOwners/spawnCities wchodzą asercje odstępstwa; mają sprawdzać także liczbę rywali, nie tylko niepustość. Implementacji nie przerabiaj bez powodu.
