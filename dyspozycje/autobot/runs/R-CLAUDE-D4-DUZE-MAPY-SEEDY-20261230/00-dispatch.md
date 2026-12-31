TEMAT: R-CLAUDE-D4-DUZE-MAPY-SEEDY-20261230
RUNDA: 1/10
DATA: 2026-12-30
DOMAIN: GAME
ŚCIEŻKA: A (Workflow)
MODEL + EFFORT per rola: sonnet/high dla Operatora, Evaluatora, Obrony i Final Control (generator mapy pod 3D)

## WYZWALACZ
Pozycja 32 sekcji D4 w ZADANIA-DZIALOW.md.

## KONTEKST
Pin webu 07d2fbd72f758705f8e1d59cc4968027ffbafe75. Złote mapy portu kończą się na 168x120 (testy p6_d4_golden*). Czasy z poz. 26: Duży ok. 153 s, Superogromny ok. 929 s, Ogromny ponad 1800 s. Wektory tylko z uruchomionego kodu pinu (generator wektorów istniejących złotych map jako wzór).

## GOAL
Test złotych map dla rozmiarów Duży, Ogromny i Superogromny, 4 typy świata: port = web (teren, las, rzeki, złoża, wioski). Pełne mapy to test uruchamiany ręcznie.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Wektory z pinu dla 3 rozmiarów x 4 typów świata; identyczne wejście potwierdzone. Kombinacja nie do policzenia w rozsądnym czasie jest jawnie wymieniona z powodem, nie pominięta po cichu.
2. Port = web na każdej policzonej kombinacji; różnica ma przyczynę i jest naprawiona jak w webie (plik:linia). Brak różnicy = brak zmian kodu gry.
3. Test ręczny jest opisany (komenda uruchomienia i czas); w domyślnej serii CI zostaje szybka część do 90 s. Wolne testy nie dostają #[ignore]: uruchamianie ręczne przez zmienną środowiskową, a bez niej test jawnie wypisuje, czego nie sprawdził.
4. Mutacja skrótu lub generatora czerwieni test.
5. Istniejące złote mapy zielone.

## ALLOWLISTA
rust-port/engine/tests/p6_d4_golden_large*.rs i katalog _vectors; tests/suites/** i Cargo.toml tylko z generate.py; tylko przy udowodnionej różnicy rust-port/engine/src/domain/mapgen/** (bez nowych plików) i domain/playable_map_gen.rs; dyspozycje/autobot/runs/R-CLAUDE-D4-DUZE-MAPY-SEEDY-20261230/**.

## IZOLACJA
worktree /tmp/claude-0/s/130721666475/scratchpad/wt-duze-mapy, gałąź claude-wip/d4-duze-mapy, baza 819698b78722e63c1705ebd03178fe1c35dee0d0. Inne tematy działają równolegle; nie dotykaj ich plików ani procesów. Procesy tylko po własnym PID; bez pkill, killall, kill po wzorcu. Mało pamięci: CARGO_BUILD_JOBS=2, jeden ciężki pomiar naraz. Commit po każdym etapie. Na końcu etapu bez procesów w tle i własnych worktree.

## BRAMKI
RUSTUP_TOOLCHAIN=1.100.1, CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR usuwany po bramkach. Nowy test, suite z nim, suite z p6_m00_skeleton, suite_guard, generate.py, cargo fmt --check, clippy -D warnings, git diff --check, diff = allowlista. W gra/ bez build i dev. KOD-EN: komentarze i nazwy testów po angielsku, dane gry z `i18n-allow: <powód>`: node tools/i18n/check-new-code-en.mjs --mode error --base 0000000000000000000000000000000000000000 --fallback-base origin/main --base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*' --push

## GRANICE
Najpierw web. MSRV 1.88. R-PROC-AUTOBOT.md §9. Bez zmian gra/, merge do wip, PR, push, parity-v2, deployu.

## OBIEG
Operator → Evaluator → Obrona → Final Control → push -fc przez kierownika → integracja orkiestratora. Limit 10 rund.
