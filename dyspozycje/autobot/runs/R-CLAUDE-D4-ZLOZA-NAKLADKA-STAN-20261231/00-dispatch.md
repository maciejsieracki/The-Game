TEMAT: R-CLAUDE-D4-ZLOZA-NAKLADKA-STAN-20261231
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: GAME
ŚCIEŻKA: A (Workflow)
MODEL + EFFORT per rola: sonnet/high dla Operatora, Evaluatora, Obrony i Final Control (stan mapy 3D)

## WYZWALACZ
Pozycja 21 sekcji D4 w ZADANIA-DZIALOW.md (po poz. 6, przed 8).

## KONTEKST
Pin webu 07d2fbd72f758705f8e1d59cc4968027ffbafe75. Luka L5 w dyspozycje/autobot/runs/R-CLAUDE-D4-STAN-MAPGEN-20261223/STAN-MAPGEN.md: złoża zapisane w webie tylko w nakładce (hex.nakladka: glina, konie; ok. 25% złóż) nie trafiają do stanu sesji; map_features_of_world czyta tylko zloze (domain/playable_map_gen.rs), hex_record_to_generated_map zostawia z nakładki samą flagę lasu. Baza zawiera poz. 7 (osiem terenów i las jako nakładka), jeszcze niezintegrowaną w wip.

## GOAL
Złoża z nakładki (glina, konie) są w stanie sesji, w sejwie i w danych mapy 3D tak jak w webie; stare sejwy nadal się wczytują.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Najpierw web: gdzie gen zapisuje nakładkę i kto ją czyta (stan, sejw, render 3D), z plik:linia. Jeśli web rozstrzyga, robić jak web bez pytania.
2. Na seedach złotych port = web co do zbioru heksów z gliną i końmi w stanie (wektory z uruchomionego kodu pinu).
3. Sejw round-trip zachowuje złoża z nakładki; stary sejw bez nich się wczytuje.
4. Dane renderu 3D zawierają te złoża jak web; rozmiar ramki mieści się w istniejącym limicie (liczby przed i po).
5. Mutacja (usunięcie odczytu nakładki) czerwieni test.
6. Poza zakresem: wpływ na plony, ruch i AI (poz. 8) oraz era złóż (poz. 22).

## ALLOWLISTA
rust-port/engine/src/domain/** (bez nowych plików w domain/mapgen/), rust-port/engine/src/bridge.rs tylko dla danych mapy; rust-port/engine/tests/** nowe testy p6_d4_overlay_deposits* oraz istniejące tylko gdy wymaga tego nowe pole (bez osłabiania asercji); tests/suites/** i Cargo.toml tylko z generate.py; rust-port/{client,view-model,renderer} i src-tauri tylko jeśli dane muszą tam przejść (uzasadnić); dyspozycje/autobot/runs/R-CLAUDE-D4-ZLOZA-NAKLADKA-STAN-20261231/**. Nowe pola stanu na starcie gry: dopisać do RESPONSE_KEYS w r3d_ruch_sciezka_kontrakt.rs.

## IZOLACJA
worktree /tmp/claude-0/s/130721666475/scratchpad/wt-zloza-stan, gałąź claude-wip/d4-zloza-stan, baza 0d804ae552. Inne tematy działają równolegle; nie dotykaj ich plików ani procesów. Procesy tylko po własnym PID; bez pkill, killall, kill po wzorcu. Mało pamięci (4 rdzenie, 15 GB bez swapu): CARGO_BUILD_JOBS=1, jeden ciężki pomiar naraz. Commit po każdym etapie. Na końcu etapu bez procesów w tle i własnych worktree.

## BRAMKI
RUSTUP_TOOLCHAIN=1.100.1, CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR usuwany po bramkach. Nowe testy, pełne cargo test silnika, client i view-model, generate.py, cargo fmt --check, clippy -D warnings, git diff --check, diff = allowlista. W gra/ bez build i dev. KOD-EN: komentarze i nazwy testów po angielsku, dane gry z `i18n-allow: <powód>`: node tools/i18n/check-new-code-en.mjs --mode error --base 0000000000000000000000000000000000000000 --fallback-base origin/main --base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*' --push

## GRANICE
Najpierw web. MSRV 1.88. R-PROC-AUTOBOT.md §9. Bez zmian gra/, merge do wip, PR, push, parity-v2, deployu.

## OBIEG
Operator → Evaluator → Obrona → Final Control → push -fc przez kierownika → integracja orkiestratora. Limit 10 rund.
