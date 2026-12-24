# 21-final-control-r3 — R-CLAUDE-D5-TESTY-ENGINE-BINARKI-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-ENGINE-BINARKI-20261223
GOAL: pełny zestaw testów silnika buduje się i biegnie w kilku–kilkunastu binarkach, z tą samą listą testów i asercji, wyraźnie szybciej niż przed zmianą (wariant A z DECYZJA-1: 12 grup + samodzielne cele).
RUNDA: 3/5 (Final Control r3)
STAN OCENIANY: b050adcc020cb1fa1d59b25df6e6c94aa7e2930e (gałąź claude-wip/d5-testy-engine-binarki)
PRZED (baza pomiarów K2): 794246a091bf001919ce942f788c0d0c8229a3a9 (wip rundy 2). Merge-base z 3c1077c6 potwierdzony. Świeży worktree FC na b050adcc usunięty po ocenie; worktree bazy i katalogi target usunięte.

## ZMIANY/COMMIT

Zakres względem 794246a09: 25 plików, wszystkie w allowliście.
- rust-port/engine/Cargo.toml: wyłącznie dopisane `autotests = false`, komentarz i blok GENERATED z `[[test]]` (0 usuniętych linii).
- rust-port/engine/tests/suites/: g01.rs–g12.rs, generate.py, README.md.
- rust-port/engine/tests/suite_guard.rs (strażnik K6).
- tools/clean-test-binaries.sh (tylko komentarz, R2-4).
- katalog runs/ tematu (nie oceniany treściowo, patrz uwagi).
- Brak zmian w rust-port/engine/src/**, .github/**, istniejących tests/*.rs, gra/. Brak commitów FC, brak push.
- `git diff --check` (zakres 794246a09..HEAD): rc 0.

## TESTY — tabela kryteriów końca (K1–K9, DECYZJA-1, R2-1..R2-6, bramki)

Legenda wyniku: spełnione / częściowo / niespełnione / niezmierzone (z powodem w sekcji BLOKADY).

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1 PRZED: lista, liczba, ignored, binarki, kompilacja, bieg, target | Na 794246a09 (własny CARGO_TARGET_DIR, od zera): `cargo test --locked --all-targets -- --list` → 4839 testów; 602 binarki z testami (603 nagłówków Running, jeden plik bez testów: tests/p6_m01_maphex_pin_snapshot.rs); ignored w źródle: 2 (tests/playable_map_generation.rs:259, tests/p6_order_lane.rs:1530). Kompilacja od zera `cargo test --locked --all-targets --no-fail-fast --no-run`: 564 s (9m23s) real. Target: 3.7 GB (du). Bieg PRZED: nie zmierzony (patrz BLOKADY). | częściowo (lista, liczby, kompilacja, target zmierzone; czas biegu PRZED nie) |
| K1 PO: to samo | Lista PO: 4846 wierszy (4844 passed + 2 ignored), 47 binarek z wynikiem. Kompilacja od zera: 469 s (7m48s). Target: 1.5 GB. Bieg PO: 764 s wall (host współdzielony). | spełnione dla PO |
| K2 identyczność list (mapowanie prefiksu modułu na dawną binarkę) | Skrypt porównujący: nazwa PO `suite_gNN` `<stem>::<reszta>` ↔ PRZED binarka `<stem>` nazwa `<reszta>`, standalone bez zmian. PRZED 4839, PO 4846. Tylko PRZED: 0 (0 utraconych testów). Tylko PO: 7 = suite_guard (guard_accepts_consistent_layout, guard_rejects_unregistered_new_file, guard_rejects_stale_standalone_registration, guard_rejects_stale_group_member, guard_rejects_group_without_cargo_target, guard_rejects_double_registration, real_tree_is_fully_registered). Różnica krotności: 0. Duplikaty: 0. Ignored: 2 w obu układach, te same pliki (źródłowo niezmienione). | spełnione |
| K3 wynik PO = wynik PRZED; znany czerwony edge_tax | PO, `cargo test --locked --all-targets --no-fail-fast` (dokładna komenda CI): 47 binarek z wynikiem, passed 4844, failed 0, ignored 2. `p6_repin_d_work_tax_edge::edge_tax_for_work_amount_bitexact ... ok`. Wynik PRZED: nie zmierzony (patrz BLOKADY). | spełnione po stronie PO; porównanie z PRZED niezmierzone |
| K4 stan współdzielony, 3 kolejne zielone biegi | Bieg 1: pełny zestaw (jak wyżej), 0 failed. Bieg 2: `cargo test --locked --no-fail-fast --test suite_g01 … --test suite_g12`: 12 binarek, passed 4306, failed 0, ignored 2. Bieg 3: ta sama komenda: 12 binarek, passed 4306, failed 0, ignored 2. Analiza źródeł: patrz sekcja K4 poniżej. | spełnione |
| K5 parity_suite osobnym targetem o tej samej nazwie; nazwy w workflow, skryptach, dokumentach; README z filtrem | `cargo test --locked --test parity_suite`: 11 passed. CI (.github/workflows/rust-engine.yml:74,184) nadal wywołuje `--test parity_suite`. Wszystkie `--test <nazwa>` w .github, tools, rust-port (poza dyspozycje) wskazują istniejące cele; nazwy wywoływane przez skrypty mutacji (p6_combat_harness, p6_combat_nan_inf, p6_m07b_turn, p6_m07b2_coast/edges/q2r4, p6_m07b3_q3, p6_m07b4_q4) są samodzielne i zachowane. Dokumenty żywe (README.md, docs/): brak nazw zgrupowanych. Historyczne logi w dyspozycje/rust-port (ok. 50 zgrupowanych nazw) objęte sekcją „Stare nazwy” w tests/suites/README.md. README, przepis: `cargo test --locked --test suite_g01 combat:: -- --skip data_units_combat::` → 7 passed (bez --skip: 13), zgodnie z README; `--test suite_g01 assets_manifest::` → 13 passed. | spełnione |
| K6 strażnik: nowy plik bez grupy czerwieni z komunikatem i naprawą; test w obie strony | `python3 -I tests/suites/generate.py --check` → „OK: grupy i Cargo.toml zgodne z generatorem”, rc 0. `cargo test --locked --test suite_guard`: 7 passed. Próba negatywna: dodano niezarejestrowany tests/zz_probe_nowy.rs → `real_tree_is_fully_registered` FAILED z komunikatem „tests/zz_probe_nowy.rs nie ma rejestracji (ani [[test]], ani w grupie tests/suites)” i „naprawa: python3 tests/suites/generate.py”, rc 101. Po usunięciu próbki: 7 passed (drzewo czyste). | spełnione |
| K7 (DECYZJA-1) krok testów w CI ≥1,5× krótszy niż 1779 s (Linux) i 3345 s (Windows); target mniejszy; koszt przebudowy opisany | Odczyt CI przez gh (zweryfikowany): run 51319405355 (commit 3e55584ee, PRZED): „All engine targets” Linux 1779 s, Windows 3345 s. Run 51350733561 (commit ecfcb2ee7, układ rundy 1, PO): Linux 919 s (1,94×), Windows 1486 s (2,25×) — porównanie międzycommitowe, zgodnie z README. Dla finalnego b050adcc: niezmierzone (wymaga push/CI). Target: 3.7 GB → 1.5 GB (lokalnie). Koszt przebudowy po edycji jednego pliku (touch tests/p6_m03_centers.rs, lokalnie): PRZED 0,7 s (1 binarka), PO 15,6 s (suite_g06, 48 modułów). Bieg „nie wolniejszy” w tych samych warunkach: niezmierzone. | częściowo: CI-próg spełniony na ecfcb2ee7 (zweryfikowany odczyt), na finalnym commicie niezmierzone; target i koszt przebudowy zmierzone |
| K8 fmt, clippy -D warnings, MSRV, ścieżki Windows | `cargo fmt --all -- --check`: rc 0. `cargo clippy --locked --all-targets -- -D warnings`: rc 0. MSRV: brak `rust-version` w rust-port/engine/Cargo.toml, kryterium nie dotyczy. Windows (statycznie): `find -type l` → 0 dowiązań; kolizje nazw bez względu na wielkość liter w tests/ → 0. Wykonanie na Windows: niezmierzone. | spełnione (Linux, statycznie Windows) |
| K9 przebieg rust-engine na gałęzi, Linux i Windows, czas względem 38/53 min | Wymaga push i ponownego uruchomienia CI, co agentom jest zakazane. | niezmierzone (patrz BLOKADY) |
| R2-1 rejestracja plików wip, strażnik zielony | Top-level: 602 pliki = 569 w grupach + 33 samodzielne (w tym suite_guard, parity_suite) — `Cargo.toml` ma 45 [[test]] = 33 + 12 grup. Strażnik zielony (K6). | spełnione |
| R2-2 K2 względem wip 794246a09 | Patrz K2. | spełnione |
| R2-3 pełny bieg 0 failed; dwa dalsze biegi grup | Patrz K3 i K4. | spełnione |
| R2-4 komentarz clean-test-binaries.sh:26 (opis liczby binarek); test skryptu zielony | Dispatch wskazał „opis liczby binarek” w :26; w 794246a09 linia 26 to zdanie o flock („czeka na decyzję właściciela”). Nie ma w skrypcie tekstu o liczbie binarek (grep 600/601/binark). Zmiana (e928b6da4) poprawia zdanie o flock. `bash tools/clean-test-binaries.test.sh`: 85 ok, 0 FAIL, rc 0. | spełnione z uwagą (N3) |
| R2-5 instrukcja jednego pliku + dodawanie nowego | Instrukcja w tests/suites/README.md zweryfikowana wykonaniem (K5). Fragment do DZIALY.md (w raporcie operatora) nie oceniany: katalog raportów poza zakresem. | spełnione (część w repo) |
| R2-6 skrypty mutacji i workflow z `--test <nazwa>` | Lista: patrz K5. Każda nazwa wywoływana przez CI, tools, rust-port (poza dyspozycje) istnieje jako cel Cargo. | spełnione |
| Bramka: `node tools/cargo-locked-check.mjs` | workflow=8, komend-cargo=35, Cargo.lock=7, naruszeń=0. | spełnione |
| Bramka: `node tools/rust-lint-coverage.mjs --root .` | pokryte=6, wyjątki=1 (rust-port/spike-gpu-embed, wyjątek istniejący przed rundą), brak=0, nieaktualne=0. | spełnione |
| Bramka: testy narzędzi | `node --test tools/cargo-locked-check.test.mjs`: 18/18; `node --test tools/rust-lint-coverage.test.mjs`: 13/13; `bash tools/clean-test-binaries.test.sh`: 85 ok. | spełnione |
| Bramka: git diff --check, zakres = allowlista | `git diff --check 794246a09..b050adcc`: rc 0. Zmienione pliki poza allowlistą: 0. | spełnione |

### K4 — analiza stanu współdzielonego

Wszystkie pliki testowe z jawnym stanem procesu są w osobnych celach: p6_m07a_grow (set_var CIV_RIVER_PROFILE, globalny profil rzek), p6_repin_wojna_d_nav (set_war_all_in_capital_override), p4_417a_manual_body_vectors (available_parallelism/thread::scope). Przeszukanie tests/*.rs i grupowanych plików:
- set_var, remove_var, set_current_dir, set_hook, take_hook, Mutex, RwLock, static mut, thread_local: brak w grupowanych plikach.
- Globalne statyki w src, których testy dotykają: war_all_in_capital::OVERRIDE (setter wołany tylko z p6_repin_wojna_d_nav, samodzielny); rivers_a::profile RIVER_PROFILE (zapis tylko przy CIV_RIVER_PROFILE=1, ustawianym tylko w samodzielnym p6_m07a_grow); bridge::NEXT_SESSION_GENERATION (asercje w bridge_contract są względne: assert_ne, równość do zapamiętanej wartości, brak literałów). thread_local (siege_battle_apply, freshwater, rivers_a/walk): per wątek, bezpieczne.
- OnceLock z danymi JSON (wzorzec WEB, read-only po inicjalizacji): idempotentne, współdzielenie bezpieczne.
- data_loader.rs: AtomicUsize COUNTER z process::id — unikalne nazwy katalogów tymczasowych także przy wielu plikach w jednej binarce.
- p6_8i_pick.rs: available_parallelism w grupie; wyniki składane po indeksie scenariusza, wynik deterministyczny (N2).
Wniosek: nie znaleziono stanu, który przy współdzieleniu procesu zmienia wynik. Trzy zielone biegi potwierdzają to empirycznie.

### Pozostałe sprawdzenia
- Weryfikacja tez zarzutów na stanie b050adcc: patrz sekcja ZARZUTY.
- Czasy CI odczytane przez gh są prawdziwe (start/koniec kroku „All engine targets”): 1779/3345 s oraz 919/1486 s, zgodnie z README.

## ZARZUTY (rozstrzygnięcie)

1. NAPRAW
- Teza zarzutu (komentarz „ten sam plik może być włączony w kilku grupach” jest nieprawdziwy) jest nieaktualna na b050adcc. generate.py:85-86 (render_group) i g01.rs–g12.rs:5-6 mówią: „każdy plik należy dokładnie do jednej grupy (generator tak przydziela)”.
- Dowody: fraza „ten sam plik” nie występuje w generate.py ani w tests/suites/g*.rs (trafienia w tests/*.rs dotyczą innych plików); `grep -ho '#\[path = "[^"]*"\]' tests/suites/g*.rs | sort | uniq -d` → 0 wierszy (569 rejestracji); group_stems dzieli listę na rozłączne przedziały; --check rc 0.
- Uwaga do odpowiedzi: odpowiedź twierdzi, że guard_rejects_double_registration (tests/suite_guard.rs:181 — linia zgodna) potwierdza odrzucanie podwójnej rejestracji. Test obejmuje tylko stem zarejestrowany jednocześnie jako samodzielny i w grupie. Ten sam stem w dwóch grupach gNN check() nie wykrywa (zbiór `grouped` spłaszcza duplikaty). Generator tego nie produkuje, więc zarzut nie wymaga poprawki (N1).

2. NAPRAW (przyczyna potwierdzona; wpis w dokumencie raportu niesprawdzony przez FC)
- Teza techniczna: 6 nieparsowanych wierszy na stronę to testy `#[should_panic]`, wiersze „… - should panic ... ok”. Potwierdzone: w pełnym biegu PO jest dokładnie 6 takich wierszy. Testy: src/domain/siege_tactics_loop.rs:11119 (drugi_marsz_w_slocie_to_blad_kontraktu); tests/p6_k5loop_close_r4.rs:1385 (ucieczka_kontrakt_stanu_miedzy_start_a_complete); tests/p6_siege_transfer_effects.rs:198 (niespojny_pop_loss_jest_wykrywany); tests/p4_1h_move_q6.rs:604 i :611 (movement_points_new_odrzuca_nan_w_debug, movement_points_from_f64_odrzuca_nieskonczonosc_w_debug); tests/p6_m03_jsmath.rs:118 (sin_beyond_reconstructed_domain_panics_in_debug_builds).
- Liczby: PO 4846 = PRZED 4839 + 7 (guard); 4846 − 6 = 4840 i 4839 − 6 = 4833 — zgodne z odpowiedzią.
- Zastrzeżenie: zgodnie z zakazem czytania katalogu raportów FC nie otwierał 14-operator-r2.md ani 18-operator-r3.md. Zmiany dokumentacyjne (14:45, Ustalenie 5) nie zostały zweryfikowane. Zarzut dotyczy wyłącznie dokumentu, bez wpływu na kod i testy.

## BLOKADY
Brak blokad technicznych. Kryteria niezmierzone, z powodem:
- K1/K3 — czas biegu PRZED i wynik PRZED: pełny bieg 60–75 min na współdzielonym hoście (4 rdzenie, równoległe tematy), poza zakresem tej oceny. Wynik PO jest zmierzony; równość wyników wynika z K2 (identyczne listy, identyczne pliki testów) i z K4.
- K7 — krok CI na finalnym commicie i „bieg nie wolniejszy” w tych samych warunkach: wymagają push i ponownego uruchomienia CI (zakazane agentom, R-PROC §9). Zmierzone są odczyty CI dla ecfcb2ee7 i 3e55584ee, a także target i koszt przebudowy lokalnie.
- K7/K8 — wykonanie na Windows: niezmierzone (brak runnera Windows w tej sesji).
- K9 — cały punkt: push i CI.

## RUNDY
3/5. Nie przekroczono limitu. Brak nowych zarzutów wymagających kolejnej rundy.

## NASTĘPNY KROK
Integracja orkiestratora dopiero po decyzji właściciela i osobnej autoryzacji push. Przed READY_FOR_DEPLOY wymagane: przebieg CI na commicie integracyjnym (Linux i Windows, krok „All engine targets”, K7 i K9), bo finalny układ (commit b050adcc) nie był jeszcze uruchomiony w CI. Krok ten sprawdza próg 1,5× i Windows.

## UWAGI (nie wymagają poprawki przed integracją)
- N1. Strażnik nie wykrywa tego samego stemu w dwóch grupach gNN (check() używa zbioru). Generator tego nie produkuje. Można dodać test i sprawdzenie liczności przy następnej okazji.
- N2. p6_8i_pick.rs (w grupie) używa available_parallelism, a p4_417a_manual_body_vectors (samodzielny) z tego samego powodu jest wyniesiony z grupy. Wynik p6_8i_pick jest deterministyczny (wyniki po indeksie), więc to niespójność uzasadnienia, nie błąd. Warto dopisać uzasadnienie w STANDALONE lub w komentarzu pliku.
- N3. R2-4: dispatch wskazał „opis liczby binarek” w clean-test-binaries.sh:26, a tam był komentarz o flock. Zmiana jest komentarzowa i sensowna. Nowy tekst odwołuje się do pliku 17-final-control-r2 innego tematu (katalog raportów, niesprawdzony).
- N4. Historyczne logi i dokumenty w dyspozycje/rust-port wywołują zgrupowane stemy przez `--test <stem>` (ok. 50 nazw). README tests/suites/README.md opisuje mapowanie („Stare nazwy”). Dokumenty żywe są czyste.
- N5. Liczby z README (kompilacja 18m28s/16m03s, przebudowa 22 s vs 2,7 s, CI) to pomiary operatora pod innym obciążeniem. Lokalne pomiary FC dają ten sam kierunek: kompilacja od zera 9m23s vs 7m48s (1,2×), przebudowa 15,6 s vs 0,7 s.
- N6. Podział na grupy jest zależny od kolejności (sortowana lista, równe porcje). Dodanie jednego pliku testu przesuwa moduły między grupami. README już to opisuje (runda 2). Warto wspomnieć w DZIALY.md, że regeneracja jest obowiązkowa.
- N7. tests/p6_m01_maphex_pin_snapshot.rs nie zawiera testów (w obu układach). Bez wpływu.
- N8. Czasy biegu PO lokalnie: 764 s (pełny), 1027 s i 822 s (grupy, runda 2 i 3) na współdzielonym hoście. Nie są porównywalne z CI ani z PRZED.

## DEPLOY/PUSH: NIE WYKONANO
