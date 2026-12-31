# 25-final-control-r4 — R-CLAUDE-D5-TESTY-GRUPY-STABILNE-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-GRUPY-STABILNE-20261224
GOAL: Dodanie, usunięcie lub zmiana nazwy pliku testu zmienia najwyżej jedną grupę; wolne testy biegną zawsze w CI, w osobnym kroku, bez pomijania czegokolwiek.
RUNDA: 4/10

## Zakres oceny

- Stan oceniany: `6a4bf0792fdec6e8a8f8164a41a1231153f3c941` (gałąź `claude-wip/d5-grupy-stabilne`), baza `af849cc061d421c0cd01d00b334900e7753f89fa` (merge-base potwierdzony).
- Runda 4 (commity `6bdba9de74..6a4bf0792f`): merge wip, przegenerowane grupy, dopisek r4, poprawka Obrony r4. Zmienione pliki w commicie poprawki Obrony: `rust-port/engine/Cargo.toml` i `.github/workflows/rust-engine.yml`.
- Obecność rundy 3 potwierdzona w historii (`f56c6f4dd`, `29cf24a252` są przodkami stanu oceny).
- Worktree FC `fc--GRUPY-STABILNE-20261224-r4` usunięty; katalog `target` i kopie mutacyjne usunięte. Nic nie wypchnięto.

## Zarzuty

1. **NAPRAW (zweryfikowane).** `rust-port/engine/Cargo.toml`: komentarz `# slow target: test = false, ...` stoi bezpośrednio nad `[[test]] name = "p6_d4_relief_seeds"`, a nad `p6_d4_deposit_stats` go nie ma. `python3 tests/suites/generate.py --check` zwraca 0 (`OK: grupy i Cargo.toml zgodne z generatorem`). Blob `a5920929b6` z `git show` potwierdzony.
2. **NAPRAW (zweryfikowane).** `.github/workflows/rust-engine.yml`: komentarze przy „Slow engine targets” (linie 103-106 i 234-237) zawinięte, nic nie przekracza 120 znaków (awk). `actionlint` rc=0.
3. **DO DECYZJI CZŁOWIEKA.** Warunek `if: always() && !cancelled()` kroku „Slow engine targets” (linie 108 i 239) pozostał zgodnie z G4. Zarzut „ponawia build” jest tylko częściowo trafny: krok wolny buduje wyłącznie `suite_slow` i `p6_d4_relief_seeds` (`test = false`, których krok główny `--all-targets` nie buduje), więc nie powtarza budowy celów kroku głównego. Zostawienie albo zawężenie wybiera dział/orkiestrator; przy zostawieniu odnotować w meldunku o integracji.

## Ustalenie FC (poza zarzutami)

- **Nieaktualna instrukcja w `dyspozycje/autobot/workflow/DZIALY.md`, linia 22** (sekcja D5). Mówi, że wolny test trzeba dopisać do kroków „Slow engine targets” i „Clippy (slow targets)” oraz do poleceń `cargo test --test <stem>` i `cargo clippy --test <stem>` w `tools/bramki-przed-push.map.json`. Po rundzie 3 to nieprawda: kroki i mapa wołają `--test suite_slow` i nie zmieniają się przy dodaniu wolnego testu (potwierdza `tests/suites/README.md`, sekcja „Wolne testy”, i strażnik `suite_guard`). Plik nie był zmieniany (wymóg dispatchu), więc poprawka należy do działu. Nowe brzmienie linii 22 (G7):
  > Test trwający ponad 60 s solo dopisz do `SLOW_TESTS` w `tests/suites/generate.py` z pomiarem, a następnie uruchom generator; trafi do `tests/suites/slow.rs`, bez zmian w `rust-engine.yml` i `tools/bramki-przed-push.map.json`, bo kroki wołają `--test suite_slow`. Wyjątek z `crate::` (jak `p6_d4_relief_seeds`) dostaje osobny cel `test = false`, własne kroki w `rust-engine.yml` na Linuksie i Windows oraz wpisy w mapie bramek.
- Linia 21 (grupy po skrócie nazwy, „zmienia co najwyżej jedną grupę”) jest zgodna z pomiarem z sekcji K1.
- Nie wpływa na werdykt, bo G7 wymaga podania nowego brzmienia w raporcie, a nie zmiany pliku.

## Tabela kryteriów końca (K1)

Kryteria: G1-G8 z dispatchu, dopiski działu (rundy 1, 3, 4, decyzje po FC r3) oraz bramki z dispatchu.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| G1: dodanie pliku zmienia najwyżej 1 `g*.rs`; Cargo.toml i README bez zmian | Kopia pełnego `rust-port/engine` (z `src/`). Dodanie `tests/p9_probe_add_zz.rs` i `generate.py`: zmieniony tylko `g01.rs`, Cargo.toml i README bez zmian. Usunięcie probe i ponowne generowanie: różnica z oryginałem 0 plików. Zmiana nazwy (usunięcie + dodanie `p9_probe_renamed_qq.rs`): zmieniony tylko `g09.rs` | spełnione |
| G1 (cd.): README bez list zmieniających się z testem | README bez zmian w każdej z powyższych prób | spełnione |
| G2: merge dwóch gałęzi z różnymi testami bez konfliktu, strażnik zielony bez ponownego uruchomienia generatora | Tymczasowe commity: probe A i probe B, obie w `g06`. Merge: konflikt tylko w `tests/suites/g06.rs` (wariant kolizji, dopuszczalny wg G2). Rozwiązanie generatorem: `--check` rc=0 | częściowo: wariant kolizji zmierzony i rozwiązany generatorem; wariant bez kolizji nie zmierzony osobno (wynika z G1: 1 grupa na plik, 11 z 12 par bez kolizji) |
| G3: przed = po (nazwy, liczba, ignored) | Nie zmierzono: nie zbudowano stanu sprzed zmiany, brak porównania list `-- --list` | niespełnione lokalnie (nie zmierzono) |
| G3 (cd.): pełny przebieg po zmianie zielony | `cargo +1.100.1 test --locked --all-targets --no-fail-fast`: MAIN_RC=0, 5766 passed, 0 failed, 8 ignored (22 min 06 s). `cargo +1.100.1 test --locked --test suite_slow --test p6_d4_relief_seeds --no-fail-fast`: SLOW_RC=0, 248 passed (224 + 24), 0 failed, 0 ignored (15 min 45 s) | spełnione |
| G4: lista wolnych w `generate.py` z zmierzonym czasem i progiem; krok w obu OS; krok główny bez wolnych; bez `#[ignore]` i bez zmian w treści | `SLOW_TESTS` z czasami; generator odrzuca wpisy poniżej `SLOW_THRESHOLD_S = 60`. Krok „Slow engine targets” w obu jobach (2 wystąpienia `suite_slow`). Krok główny `--all-targets` nie zawiera wolnych celów. `#[ignore]` w `tests/`: af849 = 4, 32d6295a3f = 11, 6bdba9de74 = 11, HEAD = 11; w plikach `g*.rs` brak `#[ignore]`. Nie rozstrzygnięto, czy 7 dodanych linii z zakresu af849..32d6295a3f pochodzi z D5, czy z merge wip; r4 nie dodaje żadnej | częściowo: lista i kroki spełnione; treści testów nie porównano literalnie |
| G5: strażnik czerwieni przy teście bez kroku lub w dwóch krokach; mutacje | `cargo +1.100.1 test --locked --test suite_guard`: 35 passed, 0 failed. Testy mutacyjne m.in. `guard_rejects_slow_target_without_any_ci_step`, `guard_rejects_slow_target_also_in_main_group`, `guard_rejects_slow_step_without_any_condition`, `guard_rejects_slow_step_that_is_skipped_after_a_failed_build`, `real_tree_is_fully_registered` | spełnione |
| G6: czas głównego kroku i sumy; suma nie rośnie o więcej niż 5%; rozmiary grup ≤ 1,6× | Rozmiary grup (liczba modułów w `g01`-`g12`): min 86, max 112, stosunek 1,30 (grep). Czas CI: nie mierzono w tym FC (wymaga pushu). Decyzja orkiestratora z dopisku D5 (wariant A, przyjęto +10,5% do +11%) i status NIEROZSTRZYGNIĘTE LOKALNIE zgodnie z dispatchem; to nie jest powód FAIL | rozmiar grup: spełnione; czas: nie mierzone w tym FC (poza zakresem) |
| G7: nowe brzmienie dwóch zdań do DZIALY.md w raporcie, plik nietknięty | Brzmienie podane wyżej (linia 22 nieaktualna); `DZIALY.md` nietknięty przez tę ocenę | spełnione (tekst podany, wykonanie w dziale) |
| G8: przebieg CI po pushu przez dział | NIE WYKONANO (wg dispatchu, poza zakresem agentów) | nie mierzone: poza zakresem |
| Round 3 p.1: `p6_d4_relief_seeds` samodzielny (potwierdzony) | Generator wykrywa `crate::` w `tests/p6_d4_relief_seeds_vectors/canon.rs`; wpis wyjątku w README i Cargo.toml | spełnione |
| Round 3 p.4: lista przed = po | patrz G3 | niespełnione lokalnie (nie zmierzono) |
| Round 4: po scaleniu wszystkie `tests/*.rs` w grupach albo jawnie osobne | `generate.py --check` rc=0 (wszystkie stemy zarejestrowane); `suite_guard::real_tree_is_fully_registered` ok; 640 plików `.rs` w `tests/` | spełnione |
| Round 4: mapa bramek (K2) | `node tools/bramki-przed-push.test.mjs`: rc=0 | spełnione |
| Bramka: `generate.py --check` | rc=0, `OK: grupy i Cargo.toml zgodne z generatorem` | spełnione |
| Bramka: `test_generate.py` | 14 testów, OK | spełnione |
| Bramka: `suite_guard` | 35 passed | spełnione |
| Bramka: `fmt` | `cargo +1.100.1 fmt --check`: rc=0 | spełnione |
| Bramka: `clippy --all-targets -D warnings` na 1.100.1 | rc=0 | spełnione |
| Bramka: `actionlint` | rc=0 | spełnione |
| Bramka: `tools/cargo-locked-check.mjs` | `workflow=13 komend-cargo=55 Cargo.lock=8 naruszeń=0`, rc=0 | spełnione |
| Bramka: `tools/i18n/check-new-code-en.mjs --base af849cc` | rc=0, 0 trafień, 10 ostrzeżeń (nie blokują; m.in. `gracz` w nazwie modułu `g08.rs:42`, kwestia działu I18N) | spełnione |
| Bramka: `git diff --check` | zakres rundy 4 (`6bdba9de74..6a4bf0792f`): rc=0. Zakres od bazy zgłasza białe znaki w `dyspozycje/.../R-CLAUDE-R3D-D1-...` (pliki innego tematu z wip, poza allowlistą tego tematu) | spełnione dla zakresu tematu |
| Build wszystkich celów testowych | `cargo +1.100.1 test --locked --all-targets --no-run`: rc=0 | spełnione |

Zakres zmian: w rundzie 4 zmieniono dwa pliki (`Cargo.toml`, `rust-engine.yml`). Allowlista tematu (`tests/suites/**`, `suite_guard.rs`, `Cargo.toml`, `rust-engine.yml`, `runs/`) nie jest naruszona; `DZIALY.md` i `tools/bramki-przed-push.map.json` zmieniono w scalonym wip/D5 zgodnie z dopiskami działu, poza tą rundą.

## Pomiary, których nie wykonano

- G3 (porównanie list przed/po) i G8 (CI po pushu) nie zostały wykonane w tym FC; G6 (czas CI) również, zgodnie z dispatchem.
- G2 w wariancie bez kolizji nie został zmierzony bezpośrednio.

## BLOKADY

Brak blokad dla integracji. Otwarte: decyzja z zarzutu 3 (`if: always()`), poprawka linii 22 DZIALY.md (dział), pomiar CI po pushu (G6/G8).

## RUNDY

4/10. Werdykt bez kolejnej rundy poprawkowej.

## NASTĘPNY KROK

Orkiestrator: (a) decyzja w zarzucie 3 odnotowana w meldunku; (b) dział zamienia linię 22 DZIALY.md na podane brzmienie; (c) pomiar G6 w CI po pushu, przez dział.

## DEPLOY/PUSH: NIE WYKONANO
