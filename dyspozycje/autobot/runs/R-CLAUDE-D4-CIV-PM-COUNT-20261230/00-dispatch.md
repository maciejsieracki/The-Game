TEMAT: R-CLAUDE-D4-CIV-PM-COUNT-20261230
RUNDA: 1/5
DATA: 2026-12-30
DOMAIN: GAME
ŚCIEŻKA: A (Workflow)
MODEL + EFFORT per rola: sonnet/high dla Operatora, Evaluatora, Obrony i Final Control (generator mapy pod 3D)

## WYZWALACZ
Pozycja 10 sekcji D4 w ZADANIA-DZIALOW.md: civTypesCount/cityStatesCount przekazane do generatora jak w webie; „Trudność miast-państw: Wyłączone” ma blokować powstanie miast-państw.

## KONTEKST
Web (pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75):
- gra/src/main.ts:44429 (civTypesCount: params albo defaultCivTypesFromMapLabel), :44431-44443 (csOverrideRaw === 'off' zeruje liczbę miast-państw przed łańcuchem cityStatesCount || rivals || domyślna, z clampMiastaPanstwaCount), :44841-44842 i :44961-44962 (przekazanie do generatora);
- gra/src/map/generator.ts:663-672 (domyślne, gdy brak pola; 0 miast-państw jest dozwolone).
Port: rust-port/engine/src/domain/start_found.rs (ok. :62-69, poziomy trudności), domain/playable.rs (:140-170 domyślne, :264 walidacja, :1582), domain/playable_map_gen.rs (:154, :384-385), domain/mapgen/{generate.rs ok. :1015, params.rs ok. :956, villages.rs:62}, bridge.rs (:1324-1365 clamp). Frontend: src-tauri/frontend-v2 newGameFlow.ts (ok. :2305, sprawdź).
Numery linii portu to wskazówki: potwierdź je w kodzie.

## GOAL
Dla każdego ustawienia kreatora (rozmiar, liczba cywilizacji, suwak miast-państw, „Wyłączone”, brak pól) liczby trafiające do generatora i na start gry w porcie są takie jak w pinie.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Tabela ścieżki obu liczb od kreatora do generatora i startu: web (plik:linia) obok portu (plik:linia), z oznaczeniem zgodne/różne.
2. „Wyłączone”: w porcie zero miast-państw niezależnie od suwaka i rivals; mapa (wioski) i start liczone z 0 jak w webie.
3. Brak pola, 0, wartości poza zakresem i tekstowe zachowują się jak w webie (łańcuch ||, clamp); wektory z uruchomionego kodu pinu.
4. NOWY test tests/p6_d4_civ_pm_count.rs z tymi wektorami, przez publiczne wejście sesji/mostu, nie tylko funkcję pomocniczą.
5. Mutacja każdej poprawki czerwieni test; cofnięta przez kopię pliku.
6. Zielone: p6_d4_genopts_session, p6_d4_wizard_limits (jeśli istnieje w bazie), bridge_contract.
Jeśli port już jest zgodny: tylko test i tabela, bez zmian kodu gry.

## ALLOWLISTA
rust-port/engine/tests/p6_d4_civ_pm_count.rs, rust-port/engine/tests/p6_d4_civ_pm_count_vectors/**; rust-port/engine/tests/suites/** i rust-port/engine/Cargo.toml wyłącznie jako wynik tests/suites/generate.py; tylko przy udowodnionej różnicy: rust-port/engine/src/domain/{playable.rs,playable_map_gen.rs,start_found.rs}, src/bridge.rs, src/domain/mapgen/{generate.rs,params.rs}, src-tauri/frontend-v2/src/** (tylko przekazanie tych dwóch liczb i „off”); dyspozycje/autobot/runs/R-CLAUDE-D4-CIV-PM-COUNT-20261230/**
NIE zmieniasz src/domain/playable/first_city.rs (równoległy temat D4-30).

## IZOLACJA
worktree /tmp/claude-0/s/130721666475/scratchpad/wt-civ-pm, gałąź claude-wip/d4-civ-pm, baza 30fa6560b58c151c753109177ec25ed1dcb7d356 (wip). Równolegle działają inne tematy; nie dotykaj ich plików ani procesów. Procesy zatrzymuj wyłącznie po PID zapisanym przy uruchomieniu ($!); zakazane pkill, killall i kill po wzorcu. Na końcu etapu bez procesów w tle, mutacji i własnych worktree.

## BRAMKI
RUSTUP_TOOLCHAIN=1.100.1 (nie zmieniaj rustup default), CARGO_BUILD_JOBS=2, CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR usuwany po bramkach. Nowy test; PEŁNE suite, w którym on jest; suite z p6_m00_skeleton; suite_guard; bridge_contract; python3 tests/suites/generate.py i zatwierdzenie wyniku; cargo fmt --check; cargo clippy --locked --all-targets -- -D warnings; przy zmianie mostu lub silnika testy rust-port/client; przy zmianie frontu npm ci, npm run check, typecheck i testy node; git diff --check; diff wobec bazy = allowlista. Nowy test do 90 s, bez #[ignore]. W gra/ nie uruchamiaj npm run build ani dev. Pełny przebieg --pelne robi kierownik.
KOD-EN (blokuje CI): komentarze i nazwy testów po angielsku, bez polskich znaków w kodzie; dane gry z dopiskiem `i18n-allow: <powód>`. Kontrola, 0 trafień: node tools/i18n/check-new-code-en.mjs --mode error --base 0000000000000000000000000000000000000000 --fallback-base origin/main --base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*' --push

## PROCEDURA NAPRAWCZA PRZY FAIL
Evaluator: ponumerowane zarzuty (plik:linia, oczekiwana poprawka). Obrona: PRZYJMUJĘ/ODRZUCAM z dowodem, poprawki na tej samej gałęzi. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
Najpierw web: jeśli kod pinu rozstrzyga, robisz jak web i podajesz plik:linia; DECISION_REQUIRED tylko gdy web nie rozstrzyga albo jest konflikt. Nie dodawaj nowych plików w src/domain/mapgen/. MSRV Rust 1.88. R-PROC-AUTOBOT.md §9. Bez zmian gra/, merge do wip, PR, push, parity-v2, deployu. Nie osłabiaj istniejących asercji bez dowodu odstępstwa od webu.

## OBIEG
Operator → Evaluator → Obrona (gdy są zarzuty) → Final Control → push -fc przez kierownika działu → integracja orkiestratora.
