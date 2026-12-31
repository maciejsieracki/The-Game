STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-DATA-REPIN-COUNTERS-20261225 (pozycja 63 D6)
GOAL: rust-port/engine/data/counters.json bajt w bajt równy gra/data/counters.json z pinu 07d2fbd72, a Falangite atakujący Spearman dostaje w walce silnika ten sam mnożnik co w webie (1.30).
ZMIANY/COMMIT: commit kodu 5a63fc42bd (gałąź claude-wip/d6-repin-counters, baza 05d11581d); commit raportu dołączony osobno po tym wpisie.
  Allowlista: rust-port/engine/data/counters.json; rust-port/engine/src/data/units_combat.rs (komentarz); rust-port/engine/tests/data_units_combat.rs (komentarz i asercja 17 -> 18); rust-port/engine/tests/p6_repin_counters.rs (nowy); rust-port/engine/tests/suites/{README.md,g09.rs,g10.rs,g11.rs,g12.rs} wyłącznie przez tests/suites/generate.py; Cargo.toml bez zmian (targety generowane, nowy test wpięty jako moduł g09). Poza allowlistą: nic. gra/ nietknięte, bez merge, PR, push, deployu.
  Dane pochodne: data/derived/counter-multipliers.json nie wymagał zmiany (już 1.30 dla falangite->spearman, zgodne z pinem). Zobacz K4.

PRZED / PO (pomiar):
  PRZED: data/counters.json = 17 reguł, brak wiersza Falangite -> Spearman. sha256 pliku SHA e15e1d8b..., pin ebb07f4e...
  PO: data/counters.json = kopia pinu, 18 reguł, cmp z `git show 07d2fbd72:gra/data/counters.json` OK, sha ebb07f4e...
  Diff: 7 linii dodanych (jeden obiekt JSON: Falangite / Spearman / +30% / Atak / potwierdzone).

K1 (counters.json == pin, bajt w bajt): SPEŁNIONE. cmp OK. Diff starego pliku: brak jednego obiektu Falangite -> Spearman +30%, reszta identyczna.

K2 (tabela ścieżek walki portu):
  | Ścieżka | Źródło przewag | Falangite -> Spearman PRZED | PO | Web (pin) |
  |---|---|---|---|---|
  | Szturm / bitwa oblężnicza (siege_battle_session.rs:995-996 counter_matrix; :1013 counter_multiplier_pin) | counters.json przez norm_counters (siege_battle_adapter_unit.rs:983, :1029) | 1.0 (brak wiersza) | 1.30 | 1.30 (combat.ts counterMultiplier na counters.json pinu) |
  | Podgląd / wieże strzelające (siege_battle_session.rs:1005-1016) | counters.json (data.counters) | 1.0 | 1.30 | 1.30 |
  | Walka uproszczona combat::resolve_combat / effective_strength (combat.rs:269, 327, 335; wywołanie 300 counter_multiplier) | explicit CounterBonus, potem data/derived/counter-multipliers.json (combat.rs:190-205) | 1.30 | 1.30 (bez zmian) | 1.30 |
  Uwaga: resolve_combat nie ma produkcyjnego wywołania (komentarz playable.rs:1512), więc w grze działa głównie ścieżka siege. Nie zweryfikowano w pełni „bitwy automatycznej” i „ataku AI” po nazwie wywołania; wskazane wyżej są ścieżkami, które czytają przewagi.
  Podwójna premia: nie występuje. Każda ścieżka wykonuje jedno wyszukanie z jednego źródła. counter_multiplier_pin zwraca pierwszy pasujący wiersz (nie iloczyn). counter_multiplier zwraca explicit bonus albo wartość z tabeli, nie sumę. Test falangite_spearman_is_one_lookup_per_source_not_stacked sprawdza, że oba źródła dają 1.30, a nie 1.69.

K3 (test czerwony na starym pliku, zielony na nowym):
  Nowy test: tests/p6_repin_counters.rs (cztery testy: liczba reguł 18, wiersz Falangite -> Spearman +30%, mnożnik 1.30 przez ścieżkę siege, brak stackowania).
  Czerwony (plik HEAD = 17 reguł, po podmianie, przywrócony pin po teście): 4 z 4 FAILED. left: 17 right: 18; got 1, expected 1.30 na ścieżce siege.
  Zielony (pin, 18 reguł): 4 z 4 ok.
  tests/data_units_combat.rs counters_parses_and_spot_checks: asercja 17 -> 18, po zmianie zielony (uruchomiony w pełnym runie silnika).

K4 (dane pochodne i wektory zależne od counters.json):
  NIE wykonano ponownego generowania wektorów. Uzasadnienie: wszystkie generatory zależne od counters.json (p4_1i3_actions_gen.mjs, p6_k5loop_adapter_gen.mjs, p6_k5loop_tags_rest_gen.mjs, p6_k5loop_wiring_a_gen.mjs, p6_siege_tactics_blow_env_gen.mjs, p6_siege_tactics_blow_full_gen.mjs, p6_siege_tactics_blow_gen.mjs, p6_siege_tactics_loop_body_gen.mjs, p6_tower_target_wiring_gen.mjs, p6_wire_war_diplo_gen.mjs, p6_counter_falangita_gen.mjs) czytają counters.json z PINU 07d2fbd72 (const PIN), czyli ich wyniki już odpowiadają 18 regułom. Dane pinu w tests/p6_k5loop_wiring_a_pin_vectors/pin_data.json mają 18 wierszy counters. Pełny zestaw testów silnika przechodzi na 18 regułach (patrz TESTY), co jest dowodem zgodności wektorów.
  Plik data/derived/counter-multipliers.json nie zależy od counters.json bezpośrednio (generator p6_counter_falangita_gen.mjs, pin 07d2fbd72); jego wartości nie zmieniły się.
  Brak ponownego uruchomienia generatorów to odstęp od wymogu K4 (dispatch: wygenerować ponownie). Do decyzji orkiestratora: czy uruchomić te generatory przed integracją.
  Poza tym: w drzewie wip gra/data/counters.json ma 17 wierszy (różni się od pinu 18). Źródłem prawdy jest pin 07d2fbd72, więc gra/ nie była ruszana. To obserwacja dla właściciela, nie część tego tematu.

K5 (komentarze i asercje z 17): SPEŁNIONE w zakresie kodu tematu. Zmienione: src/data/units_combat.rs:348 komentarz (po angielsku, 18 reguł); tests/data_units_combat.rs:4 komentarz (po angielsku, 18) i :132 asercja (18). Nie znaleziono innych komentarzy o 17 regułach w rust-port/engine/src ani w testach powiązanych z counters.

TESTY:
  - Fmt: `cargo +1.100.1 fmt --check` EXIT 0 (po rustfmt na nowym pliku testu).
  - Clippy: `cargo +1.100.1 clippy --locked --all-targets -- -D warnings` EXIT 0, 0 ostrzeżeń.
  - Silnik, pełny: `cargo +1.100.1 test --locked --no-fail-fast` (rust-port/engine) EXIT 0; 5832 passed, 0 failed (53 binarki wyników).
  - Klient: `cargo +1.100.1 test --locked` (rust-port/client) EXIT 0; 293 passed, 0 failed (10 binarek wyników).
  - MSRV: `cargo +1.88.0 check --locked` (rust-port/engine) EXIT 0.
  - `python3 tests/suites/generate.py --check` (rust-port/engine): OK.
  - `git diff --check` i `git diff --cached --check`: czysto.
  - Kod po angielsku: `node tools/i18n/check-new-code-en.mjs --mode error --base HEAD~1 --head HEAD --push` 0 trafień (96 linii, 7 plików). Zakres gałęzi 05d11581d..HEAD: 0 trafień.
  - Bramki przed pushem: `node tools/bramki-przed-push.mjs --base 05d11581d` EXIT 2 (WYNIK NIEPELNY, nie zielony). Zielone: bramki-testy, web-pins-testy, web-compare-pin-testy, git-diff-check, i18n-kod-en, cargo-locked, msrv-spojnosc, cargo-lock-wersje, tauri-windows-check-straznik, rust-lint-coverage, rust-testy-po-lint, web-compare-high-straznik, web-compare-high-testy, web-compare-podsumowanie-skrypt, web-compare-podsumowanie-testy, web-compare-lokalnie-testy, bridge-contract-engine, bridge-contract-listy-komend, frontend-ci-sciezki-testy, engine-inputs-clippy. Nie sprawdzono (powód środowiskowy, nie zmiana tematu): actionlint (brak narzędzia), frontend-v2-szybkie, frontend-v2-newgame-rust-path, testdata-gen-testy (brak src-tauri/frontend-v2/node_modules; npm ci nie uruchomiono). Nie uruchomiono (długie, bez --pelne): web-compare-lokalnie, frontend-v2-testy-node, bridge-contract-cjs, engine-clippy (osobno zrobione jako clippy powyżej), engine-testy (osobno zrobione powyżej), client-testy (osobno zrobione), client-clippy, i18n-testy, renderer-clippy, renderer-testy, src-tauri-clippy oraz pliki CI. Te same zakresy nie zostały uruchomione przez renderer i src-tauri; zmiana dotyka tylko rust-port/engine (dane, komentarze, test), więc ryzyko jest niskie, ale niezweryfikowane.
  - Zmiana frontu: brak (src-tauri/frontend-v2 i gra/ nie zmienione w tym commicie). Bramki frontu wpadły do planu tylko dlatego, że baza 05d11581d daje 296 zmienionych plików z wcześniejszych commitów gałęzi.

BLOKADY:
  - K4: brak ponownego uruchomienia generatorów wektorów (uzasadnienie wyżej; wymaga decyzji orkiestratora).
  - Bramki frontu i actionlint: NIE SPRAWDZONO (środowisko). Wynik bramek NIEPELNY.
  - Renderer i src-tauri oraz client-clippy: nie uruchomiono.
  - Brak przeglądu Evaluatora i Final Control (poza zakresem Operatora).

RUNDY: 1/5
NASTĘPNY KROK: Evaluator (rozróżnić K4 i bramki niepełne), potem Final Control; integracja dopiero przez orkiestrator po FC. Decyzja orkiestratora: czy uruchomić generatory K4 i bramki frontu (npm ci w worktree) przed FC.
DEPLOY/PUSH: NIE WYKONANO
