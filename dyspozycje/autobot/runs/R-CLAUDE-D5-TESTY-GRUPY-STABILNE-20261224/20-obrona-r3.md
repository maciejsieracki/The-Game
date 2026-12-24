# 20-obrona-r3 — R-CLAUDE-D5-TESTY-GRUPY-STABILNE-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-GRUPY-STABILNE-20261224
GOAL: bez zmian (00-dispatch.md). Ta runda: odpowiedź na zarzuty 1–5 Evaluatora r3 (zarzut 3 dotyczy G6, zarzut 4 dotyczy G8).
ZMIANY/COMMIT:
  - Kod i testy: commit de1f49fed9ed7b91feecf955ce5da7f13ab7609b (gałąź claude-wip/d5-grupy-stabilne, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-grupy-stabilne). Baza tej rundy: 9e82013a2 (commit Operatora r3, 18-operator-r3.md). Pierwotny commit tej rundy został poprawiony (amend, bez pushu) po zmianie jednej asercji na angielski; ostateczny SHA to de1f49fe….
  - Pliki w allowliście (git add konkretnych plików):
    - rust-port/engine/tests/suite_guard.rs (kontrola `--all-targets` w kroku głównym, 5 nowych testów, rustfmt tylko na tym pliku)
    - rust-port/engine/tests/suites/generate.py (SLOW_TESTS posortowane, źródło pomiaru relief, reguła konfliktu, render_readme)
    - rust-port/engine/tests/suites/test_generate.py (test kolejności SLOW_TESTS)
    - rust-port/engine/tests/suites/README.md (zregenerowany przez generate.py)
    - .github/workflows/rust-engine.yml (tylko komentarz przy `timeout-minutes: 90` w jobie Windows, linia 150–151)
  - Bez zmian: g01–g12.rs, slow.rs, Cargo.toml (generator --check zgodny), tools/, DZIALY.md, gra/, kod silnika. Lista testów silnika nie zmieniła się (żaden plik testu nie został zmieniony).
  - Raport: osobny commit po tym SHA (pełny SHA w polu `commit` wyniku).

ODPOWIEDZI NA ZARZUTY EVALUATORA R3

1. PRZYJMUJĘ — kontrola kroku głównego `--all-targets` wdrożona.
   - suite_guard.rs:284 (funkcja check): dla każdego OS z SLOW_OSES (linux, windows) liczba linii `cargo test` z `--all-targets` w kroku niewolnym musi wynosić dokładnie 1; inaczej błąd „job {os}: needs exactly one `cargo test --all-targets` in a main step (found N)” z odsyłaczem do rust-engine.yml.
   - Druga kontrola: linia `--all-targets` w kroku wolnym czerwieni („slow step … runs `--all-targets`”).
   - parse_ci_runs ustawia `all_targets: line.contains("--all-targets")`; fixture consistent() ma główne kroki `All engine targets` dla obu OS.
   - Testy mutacyjne (suite_guard.rs:868–935): guard_rejects_main_step_without_all_targets; guard_rejects_two_all_targets_lines_in_main_steps; guard_rejects_all_targets_in_slow_step; guard_rejects_real_main_step_narrowed_to_lib (prawdziwy rust-engine.yml, w pamięci: `cargo test --locked --all-targets --no-fail-fast` → `--lib`, błąd dla obu OS).
   - Mutacja na PLIKU (cofnięta przez kopię, cmp OK): sed w .github/workflows/rust-engine.yml zamienił `--all-targets` na `--lib` (2 miejsca). `cargo +1.100.1 test --locked --test suite_guard real_tree_is_fully_registered`: FAILED, komunikaty „job linux: needs exactly one `cargo test --all-targets` in a main step (found 0)” i „job windows: … (found 0)”. Przed mutacją ten sam test był zielony.
   - README: render_readme w generate.py opisuje nową kontrolę; zregenerowany README.md, `generate.py --check`: OK.
   - Testy strażnika: 30/30 → 35/35 zielone (`cargo +1.100.1 test --locked --test suite_guard`).

2. PRZYJMUJĘ w części — poprawki wykonane; jedno pytanie zostaje do decyzji człowieka (wskazane niżej).
   - generate.py:82–97: SLOW_TESTS posortowane alfabetycznie (kolejność kluczy sprawdza test_generate.py: test_slow_tests_keys_are_in_alphabetical_order, 14/14 zielone).
   - generate.py:76–81: komentarz reguły: konflikt w tym bloku rozwiązuje się ręcznie (obie linie, posortowane), potem generator; usunięcie linii przy rozwiązaniu jest ciche.
   - README (render_readme, „Dodanie wolnego pliku”): ta sama reguła w tekście dla działów.
   - Zarzut o scenariuszu „ours + generator” jest trafny: po usunięciu wpisu B z SLOW_TESTS plik B staje się modułem grupy głównej, a strażnik pozostaje zielony. Przyczyna: strażnik porównuje SLOW_TESTS wyłącznie z samym sobą (slow_listed vs slow_files, suite_guard.rs check), nie ma niezależnego rejestru wolnych testów. Samej luki strażnik nie zamyka; poprawka to instrukcja i ręczna kontrola listy po scaleniu.
   - DO DECYZJI CZŁOWIEKA (wskazane wprost): czy literalne G2 („merge bez konfliktu”) ma obowiązywać dla każdej pary wolnych testów. Sortowanie zmniejsza, ale nie usuwa konfliktu: dwa nowe pliki w sąsiednich miejscach porządku alfabetycznego (lub w tym samym miejscu) nadal dają konflikt w SLOW_TESTS. Literalne G2 wymagałoby innego rejestru (np. jeden plik na wolny test albo niezależny rejestr, który strażnik porównuje z SLOW_TESTS). To zmiana projektu, nie poprawka rundy.

3. PRZYJMUJĘ — wybrana druga możliwość z zarzutu: pełna para przed/po NIE została wykonana, G6 zapisuję jako NIEROZSTRZYGNIONE LOKALNIE.
   - Powód: jedna para to dwa przebiegi po ok. 29 min plus kompilacje na współdzielonej maszynie (4 rdzenie, load 4–12). Pomiar 3 par z r3 (18-operator-r3.md, punkt 3) ma szum wall do ok. 40%: Δ wall średnio +0,7%, Δ CPU średnio +6,6%. Ten wynik nie rozstrzyga progu 5%.
   - Estymacja „+2,3%” (18-operator-r3.md, punkt 3) jest niesparowana i z różnych warunków obciążenia. NIE JEST DOWODEM. Nie wolno jej cytować jako wyniku G6.
   - Rozstrzyga pomiar CI po pushu przez dział (G8): suma „All engine targets” + „Slow engine targets” wobec punktu odniesienia z dispatchu (Linux 23 min 08 s / 27 min 01 s; Windows 50 min 06 s).

4. PRZYJMUJĘ (nit) — zarzut trafny; ustalenie pozostaje otwarte i nie jest zamknięte w tej rundzie.
   - Naprawa w tej rundzie: .github/workflows/rust-engine.yml:150–151 (komentarz w jobie Windows) zapisuje, że limit 90 min jest bez zmian, a czas joba po zmianie układu nie jest zmierzony i wymaga CI po pushu (G8). Limit nie został zmieniony.
   - Pomiar CI: NIE WYKONANO (push poza zakresem Obrony). Nie jest to powód DECISION_REQUIRED (G8).

5. PRZYJMUJĘ — źródło pomiaru dodane do komentarza.
   - generate.py:86–88: „Source: 10-operator-r1.md (R1 local measurement, 2026-12-24): sum of the 24 cases, 1 thread, 230,0 s; the wall time of the whole binary with 4 threads was 101 s. The 279 s in the dispatch of round 3 was not reproduced locally (Evaluator r1 and Operator r1 both failed to reproduce it).”
   - Wartość 230,0 s pozostaje bez zmian (źródło: 10-operator-r1.md, sekcja pomiarów; 15-evaluator-r2.md również odnotowuje brak odtworzenia 279 s).

ZMIANA G7 — NOWE BRZMIENIE DLA DZIALY.md (plik NIE zmieniany; dwa zdania):
  „Wolny test (ponad 60 s solo) dopisz do SLOW_TESTS w rust-port/engine/tests/suites/generate.py (w porządku alfabetycznym, z zmierzonym czasem i powodem), zostaw jego plik bez zmian i uruchom z rust-port/engine `python3 tests/suites/generate.py`; Cargo.toml, kroki „Slow engine targets” i „Clippy (slow targets)” oraz mapa bramek się nie zmieniają, chyba że plik ma `crate::` (wtedy osobny target i wpisy `--test <nazwa>` w obu krokach rust-engine.yml oraz w mapie). Konflikt git w SLOW_TESTS rozwiązujesz ręcznie: zostaw obie linie posortowane, potem generator; linia usunięta przy rozwiązaniu cicho przenosi test do grupy głównej, więc po scaleniu sprawdź listę.”

TESTY (wszystkie na commicie de1f49fed9…; wyniki dokładne):
  - python3 -m unittest discover -s tests/suites -p 'test_*.py' (w rust-port/engine): Ran 14 tests, OK (13 przed rundą + 1 nowy).
  - python3 tests/suites/generate.py --check: OK (grupy i Cargo.toml zgodne; generate.py zapisał tylko README.md).
  - cargo +1.100.1 test --locked --test suite_guard: 35 passed, 0 failed, 0 ignored.
  - Mutacja w pamięci (guard_rejects_real_main_step_narrowed_to_lib) i mutacja na pliku (opisana w p. 1): RED z oczekiwanymi komunikatami; plik przywrócony (cmp OK).
  - cargo +1.100.1 fmt --all -- --check: exit 0 (po rustfmt wyłącznie suite_guard.rs; dwa miejsca asercji).
  - cargo +1.100.1 clippy --locked --test suite_guard -- -D warnings: exit 0.
  - actionlint .github/workflows/rust-engine.yml: exit 0.
  - node --test tools/bramki-przed-push.test.mjs: 44 pass, 0 fail.
  - node tools/cargo-locked-check.mjs: workflow=12 komend-cargo=53 Cargo.lock=8 naruszeń=0.
  - node tools/i18n/check-new-code-en.mjs --base 9e82013a2: 0 trafień w 138 dodanych liniach zmienionych plików (tryb warn). Przed poprawką jedna asercja po polsku została znaleziona i przepisana na angielski (commit poprawiony).
  - Uwaga do i18n: check-new-code-en.mjs --base af849cc06 zgłasza ostrzeżenia w slow.rs i w g*.rs (polskie komentarze generatora) oraz w plikach innych tematów. To trafienia z commitów r3 i wcześniejszych (renderowane przez render_group), nie z tej rundy; tryb warn, poza zakresem zarzutów.
  - git diff --check: czysto.
  - Lista testów silnika: bez zmian (żaden g*.rs, slow.rs ani plik testu nie zmienił się: `git diff --name-only 9e82013a2` nie zawiera tych plików).
  - Pomiary czasu: w tej rundzie nie wykonywano (G6 jak w p. 3; czas CI po pushu, G8).

BLOKADY:
  - G6: NIEROZSTRZYGNIONE LOKALNIE (p. 3). Estymacja +2,3% nie jest dowodem.
  - G8: NIE WYKONANO (push i CI poza zakresem Operatora i Obrony).
  - Decyzja człowieka: literalne G2 dla każdej pary wolnych testów (p. 2). Wymaga innego rejestru; nie jest powodem FAIL.
  - Luka strażnika: usunięty wpis SLOW_TESTS nie jest wykrywalny bez niezależnego rejestru (p. 2). Decyzja projektowa, nie poprawka rundy.
  - Trailer commitu: użyto atrybucji z przypomnienia sesji (Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com> oraz Claude-Session), a nie linii `Co-Authored-By: Claude <noreply@anthropic.com>` z dispatchu. Do decyzji orkiestratora, jeśli dispatch ma pierwszeństwo.
  - Sprzątanie: katalog .target w worktree tematu usunięty po bramkach. Worktree tematu nie został usunięty.

RUNDY: 3/5 (ta runda: obrona r3; limit 5 nieprzekroczony)
NASTĘPNY KROK: Evaluator (r3, ponowna ocena po obronie) i Final Control. Orkiestrator: decyzja o literalnym G2 dla par wolnych testów; G6 w meldunku integracji jako NIEROZSTRZYGNIONE LOKALNIE; czas CI po pushu (G8) przez dział.
DEPLOY/PUSH: NIE WYKONANO
