TEMAT: R-CLAUDE-D4-MIASTA-PANSTWA-ROZMIESZCZENIE-20261231
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: GAME
ŚCIEŻKA: A (Workflow)
MODEL + EFFORT per rola: sonnet/high dla Operatora, Evaluatora, Obrony i Final Control (generator mapy pod 3D)

## WYZWALACZ
Pozycja 34 sekcji D4 w ZADANIA-DZIALOW.md (po poz. 10).

## KONTEKST
Pin webu 07d2fbd72f758705f8e1d59cc4968027ffbafe75. Poz. 10 i 30 są na wip (civTypesCount/cityStatesCount, zakładanie miast-państw na starcie jak web). Poz. 27 (gracz pierwszy) jest jeszcze poza wip i zmienia domain/playable/first_city.rs: nie przerabiaj jego zakresu.

## GOAL
Pozycje, właściciele i liczba miast-państw w sesji portu = web na seedach dla 4 typów świata x poziomów trudności miast-państw; naprawa tylko przy różnicy.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Wektory z uruchomionego kodu pinu dla 4 typów świata x wszystkich poziomów trudności miast-państw (w tym Wyłączone); identyczne wejście potwierdzone.
2. Port = web na każdej kombinacji (pozycje, właściciele, liczba); każda różnica ma przyczynę (plik:linia) i jest naprawiona jak w webie. Brak różnicy = brak zmian kodu gry.
3. Zatwierdzone odstępstwa (REJESTR-RUST.md) są nazwane i nie są liczone jako różnice.
4. Mutacja rozmieszczania miast-państw czerwieni test.

## ALLOWLISTA
rust-port/engine/tests/p6_d4_city_states*; tests/suites/** i Cargo.toml tylko z generate.py; tylko przy udowodnionej różnicy rust-port/engine/src/domain/** (bez nowych plików w domain/mapgen/); dyspozycje/autobot/runs/R-CLAUDE-D4-MIASTA-PANSTWA-ROZMIESZCZENIE-20261231/**.

## IZOLACJA
worktree /tmp/claude-0/s/130721666475/scratchpad/wt-pm-rozm, gałąź claude-wip/d4-pm-rozm, baza 831c6d115e. Inne tematy działają równolegle; nie dotykaj ich plików ani procesów. Procesy tylko po własnym PID; bez pkill, killall, kill po wzorcu. Mało pamięci (4 rdzenie, 15 GB bez swapu): CARGO_BUILD_JOBS=1, jeden ciężki pomiar naraz. Commit po każdym etapie. Na końcu etapu bez procesów w tle i własnych worktree.

## BRAMKI
RUSTUP_TOOLCHAIN=1.100.1, CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR usuwany po bramkach. Nowe testy, pełne cargo test silnika, client i view-model, generate.py, cargo fmt --check, clippy -D warnings, git diff --check, diff = allowlista. W gra/ bez build i dev. KOD-EN: komentarze i nazwy testów po angielsku, dane gry z `i18n-allow: <powód>`: node tools/i18n/check-new-code-en.mjs --mode error --base 0000000000000000000000000000000000000000 --fallback-base origin/main --base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*' --push

## GRANICE
Najpierw web. MSRV 1.88. R-PROC-AUTOBOT.md §9. Bez zmian gra/, merge do wip, PR, push, parity-v2, deployu.

## OBIEG
Operator → Evaluator → Obrona → Final Control → push -fc przez kierownika → integracja orkiestratora. Limit 10 rund.
