# 10-operator-r1 — R-CLAUDE-D5-TESTY-GRUPY-STABILNE-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-GRUPY-STABILNE-20261224
GOAL: Dodanie, usunięcie lub zmiana nazwy pliku testu zmienia najwyżej jedną grupę, a wolne testy biegną zawsze w CI, w osobnym kroku, bez pomijania czegokolwiek.
BAZA: af849cc061d421c0cd01d00b334900e7753f89fa; stan PRZED w commicie 9ab6cf777 (dispatch)
GAŁĄŹ / WORKTREE: claude-wip/d5-grupy-stabilne, /tmp/claude-0/s/978716030049/scratchpad/wt-grupy-stabilne
COMMIT: patrz sekcja ZMIANY/COMMIT (SHA w commicie końcowym tej rundy)

## ZMIANY/COMMIT

Allowlista (wszystko w zakresie; bez gra/, bez DZIALY.md, bez kodu silnika):
- `.github/workflows/rust-engine.yml`: w jobach Linux i Windows po kroku „All engine targets” krok „Slow engine targets” (`if: always() && !cancelled()`, `cargo test --locked --test <11 wolnych> --no-fail-fast`); po kroku „Clippy” krok „Clippy (slow targets)” (`cargo clippy --locked --test <11> -- -D warnings`).
- `rust-port/engine/tests/suites/generate.py`: przydział grupy = sha256(GROUP_SALT + ":" + stem) mod 12 (funkcja nazwy, nie zestawu); sól `d5-grupy-stabilne-2`; lista `SLOW_TESTS` (11 wpisów z pomiarem) i `SLOW_THRESHOLD_S = 60`; README bez listy plików; wolne targety z `test = false`.
- `rust-port/engine/tests/suites/test_generate.py`: testy przydziału (zależy tylko od nazwy), rozmiaru grup, wolnych targetów i progu.
- `rust-port/engine/tests/suite_guard.rs`: strażnik: plik musi należeć dokładnie do jednego kroku (główny albo wolny); wolny target musi mieć `cargo test --test` i `cargo clippy --test` w rust-engine.yml na obu systemach (liczba wystąpień ≥2); lista `SLOW_TESTS` w generate.py musi być równa zbiorowi `test = false` w Cargo.toml. 12 testów (było 7).
- `rust-port/engine/Cargo.toml`: tylko sekcja GENERATED (11 wpisów `test = false`, zmiany w hunkach poza nagłówkiem sekcji nie występują).
- `rust-port/engine/tests/suites/g01.rs` … `g12.rs`, `README.md`: wygenerowane przez generate.py.
- `dyspozycje/autobot/runs/R-CLAUDE-D5-TESTY-GRUPY-STABILNE-20261224/10-operator-r1.md`: ten raport.

Nie zmieniono: treści żadnego testu, żadnego `#[ignore]`, `src/`, `gra/`, DZIALY.md, WERSJE.md, Cargo.lock.

Commit: `git -c user.name=Claude -c user.email=noreply@anthropic.com commit` na gałęzi claude-wip/d5-grupy-stabilne, `git add` konkretnych plików. Trailery: patrz uwaga w BLOKADACH (pkt 6).

## TESTY

### PRZED (commit 9ab6cf777, generator sortowany)
- `tests/*.rs`: 618 plików = 37 samodzielnych + 581 w 12 grupach (rozmiary: 49×11 i 42).
- Dodanie jednego testu (probe na kopii): 13 zmienionych plików (12 × g*.rs + README) dla nazwy na początku/w środku alfabetu; 2 (g12 + README) dla nazwy na końcu.
- CI wip `rust-port-wip/civ3-claude-20261220`, krok „All engine targets” (dwa ostatnie zakończone przebiegi; `gh run view`):
  - run 51536482487 (push 07:30): Linux 2135 s (07:36:08–08:11:43), Windows 2123 s (07:36:31–08:11:54); oba kroki failure.
  - run 51524394030 (push 06:12): Linux 1459 s (06:17:12–06:41:31), Windows 2760 s (06:19:28–07:05:28); oba kroki failure.
- Lokalnie (4 rdzenie, maszyna współdzielona z innymi tematami; `--test-threads` domyślny, binarki po kolei):
  - 50 binarek (w tym lib), 5501 testów, 0 nieudanych, 4 `#[ignore]`.
  - Suma: wall 1415,7 s, user 2707,2 s. Build od zera: real 7m13s, user 22m30s.
  - 10 najwolniejszych programów (wall): suite_g04 273,4 s; suite_g12 163,9 s; suite_g10 140,8 s; suite_g02 121,0 s; suite_g11 117,3 s; suite_g05 108,0 s; p6_d4_relief_seeds 100,7 s (user 237,6 s); civ_engine (lib) 57,3 s; suite_g07 40,9 s; suite_g08 40,5 s.
  - 10 najwolniejszych testów (pojedynczo, 1 wątek; grupy g02, g04, g05, g07, g08, g10, g11, g12 i relief per przypadek): (1) p6_d4_relief_seeds::p6_d4_relief_sweep_malenki_kontynenty_1548_l80_medium 93,3 s; (2) p6_d4_start_city_names::session_start_city_names_match_web 83,0 s; (3) p6_d4_golden_maps_168x120::p6_d4_168x120_seed_17 69,9 s; (4) …::p6_d4_168x120_seed_765432 67,0 s; (5) p6_ustaw_trudnosc_a::dipl_steps_inputs_carries_game_difficulty 64,0 s; (6) p6_sesja_ai_c_players::kryterium_1_po_zalozeniu_miasta_gracze_odpowiadaja_planowi 53,7 s; (7) p6_d4_relief_seeds::…_2096_l60_high 50,1 s; (8) p6_sesja_ai_b::liczba_ai_i_miast_panstw_wynika_z_parametrow 46,9 s; (9) p6_k5loop_wiring_a_pin::zmiana_predkosci_w_trakcie_mutanty_sterownika_daja_fail 43,5 s; (10) p6_sesja_ai_b::wiecej_miast_panstw_w_parametrach_to_wiecej_miast_w_stanie 37,0 s.
  - Uwaga: czas relief zmierzony tutaj to 230 s jako suma 24 przypadków (1 wątek) i 101 s wall całej binarki (4 wątki); wartość 279 s z dispatchu nie została odtworzona lokalnie.
  - Kandydaci na wolne (suma przypadków pliku, 1 wątek, ≥ 60 s): p4_1i6_dlugi 211,2; p6_d4_golden_maps_168x120 176,3; p6_k5loop_wiring_a_pin 147,6; p6_ustaw_adv_a 125,8; p6_sesja_ai_b 124,6; p6_d4_start_city_names 119,7; p4_407_fq_speed_bridge 110,5; p6_ustaw_trudnosc_a 83,2; p6_sesja_ai_c_players 78,0; r3d_bitwa_dto_kontrakt 65,8 (+ p6_d4_relief_seeds 230,0 jako samodzielny). Następny poniżej progu: p6_k5loop_wiring_b 54,4 s. Próg 60 s leży w przerwie 54,4–65,8 s.

### PO (układ z tego commita)
- `tests/*.rs`: 618 = 47 samodzielnych (36 w kroku głównym + 11 wolnych, `test = false`) + 571 w 12 grupach. Rozmiary grup (g01…g12): 43, 44, 41, 48, 48, 54, 48, 47, 47, 53, 53, 45 (zakres 41–54), max/min = 1,317 ≤ 1,6.
- Sól wybrana spośród 6 sprawdzonych (największa/najmniejsza grupa): "" 1,71; "-1" 1,48; "-2" 1,29; "-3" 1,74; "-4" 1,46; "-5" 1,97. Wybrano "-2" (najrówniejszy). Liczby z ostatecznego układu (po wydzieleniu wolnych) są podane wyżej.

G1 (`generate.py` na pełnej kopii drzewa):
- dodanie pliku: 1 plik g*.rs; 5 nazw w różnych grupach (g05, g11, g12, g07, g06) zmierzono na układzie pośrednim (przed wydzieleniem wolnych, ten sam przydział nazwa→grupa), 2 nazwy (g11, g12) na układzie końcowym; README i Cargo.toml bez zmian.
- usunięcie pliku (`p6_m03_centers`, układ końcowy): 1 plik (g08.rs).
- zmiana nazwy (układ końcowy): 2 pliki (g08 + g12 dla `zz_renamed_probe`; g01 + g08 dla `p6_m03_centers_b`); README i Cargo.toml bez zmian.
- README nie zawiera listy plików (sekcja „Grupy” usunięta; wskazówka: `grep -l '"../<stem>.rs"' tests/suites/g*.rs`).

G2 (scratch-repo, dwie gałęzie, po jednym nowym teście):
- testy w różnych grupach (d5_merge_a_test → g05, d5_merge_b_test → g06): `git merge` bez konfliktu; `generate.py --check` zielony bez regeneracji.
- testy w tej samej grupie (d5_merge_d_test + d5_merge_g_test → g08): konflikt tylko w g08.rs; rozwiązanie = samo `generate.py` (markery znikają, `--check` OK, unittest OK). Drugi przypadek (g03) analogicznie.
- częstość: 150 z 2000 losowych par (7,5%) w tej samej grupie; teoretycznie 1/12 (8,3%).
- Uwaga: „strażnik zielony” w G2 sprawdzony przez `generate.py --check` (ten sam warunek zgodności), nie przez cargo test suite_guard na scalonym drzewie.

G3:
- ID testów PRZED: 5501 (wszystkie `--list`, unikalne). PO: wszystkie 5501 ID obecne (0 brakujących, 0 duplikatów), plus nowe testy strażnika. Mapowanie ID: grupa już ma prefiks `stem::`; samodzielny `stem` ma `stem::<nazwa>`.
- Nowe testy: suite_guard 7 → 12 (5 nowych). Ostatnio dodany test (`guard_rejects_slow_target_missing_from_slow_list`) nie był w przebiegu pełnym (lista PO z 4 nowymi testami); po jego dodaniu suite_guard 12/12 zielony.
- ignored: PRZED 4 (r3d_podswietlenie_budowy ×2, suite_g12 playable_map_generation::pomiar_czasu…, suite_g08 p6_order_lane::e2e::dump_tick1_econ_for_web_generator); PO te same 4 ID (binarki inne dla dwóch z nich).
- Pełny przebieg PO (49 binarek głównych + 11 wolnych, `--no-fail-fast`, po kolei): wszystkie rc 0; 5266 + 239 testów zielonych (w tym 4 nowe testy strażnika; 5. dodany po przebiegu).
- `cargo +1.100.1 clippy --locked --all-targets -- -D warnings`: exit 0. `cargo +1.100.1 clippy --locked --test <11> -- -D warnings`: exit 0. `cargo fmt --all -- --check`: exit 0.

G4:
- 11 wolnych targetów (SLOW_TESTS): p4_1i6_dlugi, p6_d4_golden_maps_168x120, p6_k5loop_wiring_a_pin, p6_ustaw_adv_a, p6_sesja_ai_b, p6_d4_start_city_names, p4_407_fq_speed_bridge, p6_ustaw_trudnosc_a, p6_sesja_ai_c_players, r3d_bitwa_dto_kontrakt, p6_d4_relief_seeds. Próg wejścia 60 s solo (z pomiaru, przerwa 54,4–65,8 s).
- Krok główny (`cargo test --locked --all-targets`) nie buduje ani nie uruchamia wolnych: lista binarek głównych (49) nie zawiera żadnej nazwy wolnej (sprawdzone).
- Krok „Slow engine targets” w obu jobach (`if: always() && !cancelled()`); krok „Clippy (slow targets)” w obu jobach (`if: success() || failure()`). `cargo clippy --all-targets` nie obejmuje targetów `test = false` (sprawdzone: brak artefaktów), dlatego osobny krok `--test`.
- Testy i `#[ignore]` nietknięte.
- actionlint (`actionlint .github/workflows/rust-engine.yml`): exit 0. `tools/cargo-locked-check.mjs`: 0 naruszeń.
- Czasy wolnych (1 wątek, Linux, lokalnie): suma 1422 s user (wall 698 s przy współdzielonej maszynie). Windows nie mierzony lokalnie.

G5 (mutacje na prawdziwym drzewie, każda cofnięta kopią pliku, cmp byte-identical):
- M0 baseline: 12 passed.
- M1 wolny target usunięty z obu kroków CI (p4_1i6_dlugi): FAILED — „slow target p4_1i6_dlugi: needs `cargo test --test p4_1i6_dlugi` in its own CI step on Linux and Windows (found 0)” oraz analogicznie dla clippy.
- M2 wolny target także w grupie (g02.rs): FAILED — „tests/p4_1i6_dlugi.rs belongs to both the main and the slow CI step”, „zarejestrowany dwa razy”.
- M3 wolny target bez wpisu w Cargo.toml: FAILED — „nie ma rejestracji”.
- M4 wolny target bez `test = false`: FAILED — „SLOW_TESTS in generate.py … differs from test = false targets in Cargo.toml”.
- M5 po przywróceniu: 12 passed.

G6 (pomiar lokalny przed/po):
- Metoda sparowana (oba stany jednocześnie, dwie kopie, 4 rdzenie współdzielone): PRZED user 3323,0 s (50 binarek); PO krok główny user 1775,5 s + krok wolny user 1707,9 s = 3483,4 s. Różnica CPU: +4,8% (≤5%). Wall nie jest porównywalny (współbieżność).
- Metoda sekwencyjna (dwa różne okna czasowe): PRZED user 2707,2 s; PO 1446,1 + 1422,2 = 2868,3 s; +6,0%. Kontrola (36 niezmienionych binarek) w tym oknie była wolniejsza o 10% — ta metoda ma szum większy niż 5% i nie rozstrzyga.
- Wniosek: sparowany pomiar mieści się w 5%; sekwencyjny nie, ale jego szum jest tego samego rzędu. Różnica jest zgodna z zerową zmianą pracy (te same 5501 testów, ten sam kod testów). Do potwierdzenia przez Evaluatora (zalecana powtórka sparowana).
- Suma nie zmienia kodu testów; zmiany to podział na binarki (49 + 11 zamiast 50) i 5 nowych testów strażnika.
- Build (przyrostowy po zmianie układu): real 4m00s, user 11m47s — nie porównywalny wprost z buildem od zera 7m13s (inne warunki: deps już skompilowane).
- Rozmiary grup: max/min 1,317 ≤ 1,6 (spełnione).

G7 (proponowane brzmienie dwóch zdań do DZIALY.md, pliku nie zmieniano):
1. Testy silnika dzielą się na grupy `suite_gNN` po skrócie nazwy pliku, więc nowy test wystarczy dodać jako `tests/<nazwa>.rs` i uruchomić `python3 tests/suites/generate.py`; zmienia to co najwyżej jedną grupę i nie wymaga ręcznej rejestracji.
2. Test trwający ponad 60 s solo dopisz do `SLOW_TESTS` w `tests/suites/generate.py` z pomiarem, do kroków „Slow engine targets” oraz „Clippy (slow targets)” w `.github/workflows/rust-engine.yml`, a także do poleceń `cargo test --locked --test <stem>` (bramka `engine-testy`) i `cargo clippy --locked --test <stem>` (bramka `engine-clippy`) w `tools/bramki-przed-push.map.json`; bez któregokolwiek z tych wpisów czerwieni `suite_guard` albo test K2 mapy bramek.

G8: NIE WYKONANO (push i przebieg CI po pushu przez dział; poza tą rundą).

## BLOKADY
1. Windows: nie uruchomiono lokalnie (tylko składnia actionlint i zgodność z generatorem). Przebieg CI Linux/Windows wymaga push (G8).
2. Limit czasu jobu CI (90 min) — zmierzone kroki wcześniej: Windows „All engine targets” 2135–2760 s; całkowity czas testów się nie zmienia, ale krok wolny dochodzi do czasu joba; sprawdzić w G8.
3. G6: patrz wyżej — sparowany pomiar +4,8% (w limicie), sekwencyjny +6,0% (szum). Niezamknięte dowodowo bez powtórki sparowanej.
4. Clippy na stabilnym (jak w CI) nie uruchomiono; uruchomiono wersję 1.100.1 wskazaną w dispatchu.
5. Strażnik w G2 sprawdzony przez generate.py --check (nie cargo) — patrz G2.
6. Trailery commita: dispatch podawał „Co-Authored-By: Claude <noreply@anthropic.com>”, a nadrzędna reguła atrybucji sesji podaje „Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>”; w commicie użyto wersji z reguły sesji (Claude-Session bez zmian).
7. Lokalne pomiary: maszyna współdzielona (inne tematy na 4 rdzeniach); wyniki są rzędu wielkości, nie benchmarkiem.
8. Decyzje wymagające zgody (nie podjęto): liczba grup (12) i próg 60 s pozostają bez zmian po pomiarze; zmiana progu lub liczby grup = DECISION_REQUIRED.

RUNDY: 1/5
NASTĘPNY KROK: Evaluator (11-evaluator-r1.md) — niezależna weryfikacja G1–G8, zwłaszcza sparowanego pomiaru G6 i kroku Windows w pliku YAML.
DEPLOY/PUSH: NIE WYKONANO
