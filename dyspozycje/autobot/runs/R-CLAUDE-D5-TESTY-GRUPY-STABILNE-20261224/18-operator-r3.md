# 18-operator-r3 — R-CLAUDE-D5-TESTY-GRUPY-STABILNE-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-GRUPY-STABILNE-20261224
GOAL: Dodanie, usunięcie lub zmiana nazwy pliku testu zmienia najwyżej jedną grupę, a wolne testy biegną zawsze w CI, w osobnym kroku, bez pomijania czegokolwiek (bez zmian celu względem 00-dispatch.md). Runda 3: wolne testy w jednym programie suite_slow zamiast 11 osobnych programów (punkty 1–5 „DOPISEK DZIAŁU D5 — RUNDA 3”).
ZMIANY/COMMIT: kod i testy: 04d43dfc75a86e25010141a9ace65c6a904bfa78 (gałąź claude-wip/d5-grupy-stabilne, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-grupy-stabilne, baza dea595dfe; zawiera poprawki rundy 2, f56c6f4dd jest przodkiem). Raport: osobny commit po tym SHA (pełny SHA w polu `commit` wyniku).
  Allowlista, pliki w commicie 04d43dfc7 (git add konkretnych plików):
  - rust-port/engine/tests/suites/generate.py (SLOW_GROUP, slow_stems, standalone_reasons, render_cargo_block, build; docstring)
  - rust-port/engine/tests/suites/slow.rs (NOWY, wygenerowany: 10 modułów `#[path]`)
  - rust-port/engine/tests/suites/test_generate.py (testy wyjątku i grupy wolnej; 13 testów)
  - rust-port/engine/tests/suites/README.md (zregenerowany)
  - rust-port/engine/Cargo.toml (sekcja GENERATED: 10 wpisów wolnych usuniętych, wpis suite_slow test = false dodany; relief zostaje)
  - rust-port/engine/tests/suite_guard.rs (rozpoznaje grupę wolną; 7 nowych testów; sformatowany rustfmt)
  - .github/workflows/rust-engine.yml (kroki „Slow engine targets” i „Clippy (slow targets)”, Linux i Windows: `--test suite_slow --test p6_d4_relief_seeds`; komentarze)
  - tools/bramki-przed-push.map.json (bramki engine-testy i engine-clippy: ten sam argv co w workflow)
  Nie zmieniono: g01–g12.rs (grupy główne, identyczne z dea595dfe — przydział grup głównych nie zależy od wolnych plików), tools/bramki-przed-push.test.mjs (bez zmian, 44/44 zielone), DZIALY.md, gra/, kod silnika.
  Zmiana wobec rundy 2: 11 wolnych programów → 1 program suite_slow (10 modułów) + 1 wyjątek standalone (p6_d4_relief_seeds).

PUNKT 1 — WOLNE TESTY W JEDNYM PROGRAMIE, WYJĄTEK RELIEF_SEEDS
  - suite_slow: p4_1i6_dlugi, p4_407_fq_speed_bridge, p6_d4_golden_maps_168x120, p6_d4_start_city_names, p6_k5loop_wiring_a_pin, p6_sesja_ai_b, p6_sesja_ai_c_players, p6_ustaw_adv_a, p6_ustaw_trudnosc_a, r3d_bitwa_dto_kontrakt (tests/suites/slow.rs, test = false, `#[path]`).
  - p6_d4_relief_seeds zostaje samodzielnym targetem test = false. Dowód próbą: po dołączeniu do slow.rs `cargo test --no-run --test suite_slow` kończy się błędem `error[E0432]: unresolved import crate::golden` w tests/p6_d4_relief_seeds_vectors/canon.rs:18 (plik używa crate::, a w grupie crate to grupa). Log: d5r3/trial-relief.log; plik slow.rs przywrócony (cmp OK). Generator wykrywa to automatycznie (crate_root_source).
  - Żaden z pozostałych wolnych plików nie ma crate::, set_var/remove_var ani wątków zależnych od liczby rdzeni (sprawdzone grep-em i detektorem generatora). Wolne pliki są modułami; ich liczba testów i nazwy zgodne z listą (punkt 4).

PUNKT 2 — KROKI CI, MAPA BRAMEK, STRAŻNIK, README, INSTRUKCJA
  - rust-engine.yml: oba kroki wołają `--test suite_slow --test p6_d4_relief_seeds --no-fail-fast` (test) i `cargo clippy --locked --test suite_slow --test p6_d4_relief_seeds -- -D warnings` (clippy); actionlint: zielony.
  - Mapa: engine-testy i engine-clippy mają ten sam argv (test K2 wymaga zgodności): node --test tools/bramki-przed-push.test.mjs: 44/44 zielone.
  - Strażnik (suite_guard.rs): grupa z test = false to grupa wolna; jej cel CI to `suite_slow`; wolne pliki = moduły grupy + standalone wolne; SLOW_TESTS musi być równe tej sumie. Testy (30/30 zielone, w tym real_tree_is_fully_registered):
    • guard_accepts_slow_group_run_by_ci_on_both_systems — poprawny układ przechodzi;
    • guard_rejects_slow_group_without_ci_step — brak `--test suite_slow` na Linuksie i Windows → błąd „slow target suite_slow: needs … (found 0)”;
    • guard_rejects_slow_group_in_main_step — `--test suite_slow` w kroku głównym → „slow target suite_slow in main step…”;
    • guard_rejects_slow_module_run_by_its_own_name — `--test slow_a` w kroku wolnym → „runs slow_a, which is not a slow target”;
    • guard_rejects_slow_module_also_in_main_group — moduł wolny także w g01 → „belongs to both the main and the slow CI step”;
    • guard_rejects_slow_module_missing_from_slow_list — brak wpisu w SLOW_TESTS → „differs from test = false targets”;
    • guard_rejects_file_in_two_groups — plik w g01 i g02 → „zarejestrowany dwa razy (w 2 grupach)”.
    Pozostałe testy strażnika (r2) bez zmian w oczekiwaniach.
  - Testy generatora: python3 -m unittest discover -s tests/suites -p 'test_*.py' → 13/13 OK; generate.py --check → OK.
  - README: sekcja „Wolne testy” opisuje suite_slow i wyjątek; tabela standalone zawiera p6_d4_relief_seeds z powodem crate::.

PUNKT 3 — POMIAR LOKALNY G6 (3 pary, czas ścienny i CPU, ta sama maszyna, pary naprzemiennie)
  Uwaga: maszyna współdzielona, load average 4–12 na 4 rdzeniach przez inne sesje; szum wall między identycznymi przebiegami sięga ok. 40% (before: 716 s i 999 s).
  Przebieg „przed”: 11 binarek z dea595dfe, uruchamianych kolejno (jak krok CI). Przebieg „po”: suite_slow, potem p6_d4_relief_seeds. Te same binarki, ten sam zestaw 248 testów, domyślna liczba wątków.
  | para | przed: real / user (s) | po: real / user (s) | Δ real | Δ user |
  | 1 | 715,8 / 1464,8 | 775,3 / 1582,3 | +8,3% | +8,0% |
  | 2 | 998,8 / 1697,5 | 871,5 / 1787,1 | −12,7% | +5,3% |
  | 3 | 856,2 / 1529,5 | 941,7 / 1633,9 | +10,0% | +6,8% |
  | średnia | 856,9 / 1563,9 | 862,8 / 1667,8 | +0,7% | +6,6% |
  Wniosek lokalny: NIE stwierdzono skrócenia czasu ściennego wolnego kroku (różnica w zakresie szumu, przy wyraźnie wyższym czasie CPU w każdej z 3 par: +5,3% do +8,0%). Oczekiwany zysk z łączenia programów nie widać lokalnie przy tym obciążeniu. Możliwe przyczyny (hipoteza, niesprawdzona): większa współbieżność testów w jednym procesie i rywalizacja o rdzenie z innymi sesjami. Rozstrzyga pomiar CI po pushu (G8).
  Szacunek (niesparowany, indykatywny): główny krok zmierzony raz w G3: real 1730,7 s, user 2871,6 s. Wzrost user sumy obu kroków ok. 104 s / ok. 4436 s ≈ +2,3%. Liczby są z różnych warunków obciążenia, więc to tylko rząd wielkości.
  Pełna para przed/po sumy obu kroków (dispatch: „jedna para”): NIE WYKONANO. Krok główny nie zmienił plików binarnych (g*.rs, cele bez zmian, `--all-targets` pomija test = false), a jedna pełna para kosztowałaby dwa przebiegi po ok. 29 min każdy plus kompilacje; zamiast tego krok główny zmierzony raz w G3.

PUNKT 4 — G3: PEŁNE PRZEBIEGI NA KOŃCOWYM COMMICIE (raz)
  - Krok wolny (polecenie CI, `cargo test --locked --test suite_slow --test p6_d4_relief_seeds --no-fail-fast`): suite_slow 224 passed, 0 failed, 0 ignored (621,7 s); p6_d4_relief_seeds 24 passed, 0 failed, 0 ignored (137,2 s); razem 248 testów, cargo real 759,0 s, user 1538,9 s. Log: d5r3/g3-slow.log.
  - Krok główny (`cargo test --locked --all-targets --no-fail-fast`): exit 0; 50 binarek z wynikiem, 5360 passed, 0 failed, 4 ignored (ignored w kroku głównym, bez zmian); real 1730,7 s, user 2871,6 s. Log: d5r3/g3-main.log.
  - Lista testów przed = po (punkt 4 dispatchu): `<binarka> --list` i `--list --ignored` dla 11 binarek przed (dea595dfe) i dla suite_slow + relief po (04d43dfc7). Przed: 248 testów, ignored 0. Po: 248 testów, ignored 0. Po zmapowaniu nazw (prefiks `<stem>::` z modułu) zbiory są identyczne dla każdego z 11 plików (dane: d5r3/lists.json). Wszystkie testy zielone, więc lista wykonanych = lista zarejestrowanych.
  - Commit 04d43dfc7: git diff --check czysty.

PUNKT 5 — POPRAWKI RUNDY 2 ZACHOWANE
  - f56c6f4dd jest przodkiem 04d43dfc7 (git merge-base --is-ancestor: tak). Krok główny i strażnik zawierają poprawki rundy 2.

BRAMKI (pozostałe)
  - cargo +1.100.1 fmt --all -- --check: exit 0 (po rustfmt na suite_guard.rs).
  - cargo +1.100.1 clippy --locked --all-targets -- -D warnings: exit 0.
  - cargo +1.100.1 clippy --locked --test suite_slow --test p6_d4_relief_seeds -- -D warnings: exit 0.
  - actionlint .github/workflows/rust-engine.yml: OK.
  - tools/cargo-locked-check.mjs: workflow=12 komend-cargo=53 Cargo.lock=8 naruszeń=0.
  - tools/i18n/check-new-code-en.mjs --base af849cc061d421c0cd01d00b334900e7753f89fa: 0 trafień w zmienionych plikach (257 trafień jest w innych plikach gałęzi, poza tym tematem).
  - node --test tools/bramki-przed-push.test.mjs: 44/44 OK.
  - python3 -m unittest (generator): 13/13 OK; generate.py --check: OK.

G5 — MUTACJE
  Mutacje są w testach jednostkowych strażnika (fixtury, nie edycja plików tree): patrz lista w punkcie 2. Kontrola przy dodaniu wolnego pliku na realnym drzewie nie była wykonana osobno; test real_tree_is_fully_registered przechodzi na tym drzewie.

G7 — INSTRUKCJA DLA DZIAŁÓW (tekst do DZIALY.md, plik nie zmieniany)
  „Wolny test (ponad 60 s solo) dopisujesz do SLOW_TESTS w rust-port/engine/tests/suites/generate.py z zmierzonym czasem solo i powodem, a plik tests/<nazwa>.rs zostawiasz bez zmian; potem z katalogu rust-port/engine uruchamiasz `python3 tests/suites/generate.py`, który dołączy go do wspólnego targetu suite_slow (tests/suites/slow.rs). Cargo.toml, kroki „Slow engine targets” i „Clippy (slow targets)” oraz mapa bramek nie zmieniają się; wyjątkiem jest plik z `crate::`, który zostaje osobnym targetem i wymaga wpisu `--test <nazwa>` w obu krokach rust-engine.yml oraz w mapie (strażnik to wymusi).”

G8 — CI PO PUSHU: NIE WYKONANO (push i CI poza zakresem Operatora; nie jest powodem DECISION_REQUIRED). Windows nie był uruchamiany lokalnie.

RUNDY: 3/5
NASTĘPNY KROK: Evaluator (runda 3): sprawdzić commit 04d43dfc7 i ten raport; w szczególności punkt 3 (lokalny G6: brak lokalnego zysku wall, CPU +6,6%) do rozstrzygnięcia przez pomiar CI po pushu zgodnie z G8. Brak pushu, PR, merge i deployu w tym etapie.
BLOKADY: brak blokad technicznych. Nierozstrzygnięte lokalnie: G6 (wall wolnego kroku nie poprawiony lokalnie, CPU +6,6%); pełna para przed/po sumy obu kroków NIE WYKONANO; G8 NIE WYKONANO.
DEPLOY/PUSH: NIE WYKONANO

Uwagi operacyjne
  - Trailery commitu: użyto trailerów z dispatchu (Co-Authored-By: Claude <noreply@anthropic.com> oraz Claude-Session), w tej kolejności. Trailer Co-Authored-By: Claude Haiku 5.5 z przypomnienia sesji nie został dodany; do decyzji orkiestratora.
  - Sprzątanie: katalog .target w worktree tematu usunięty po bramkach; tymczasowy worktree dea595dfe (wt-grupy-before) do pomiaru „przed” usunięty; binarki w scratchpad/d5r3/bin usunięte; logi i lists.json zachowane w scratchpad/d5r3. Worktree tematu nie został usunięty.
