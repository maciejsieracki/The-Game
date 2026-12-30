# 15-evaluator-r2 — R-CLAUDE-D5-TESTY-GRUPY-STABILNE-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-GRUPY-STABILNE-20261224
GOAL: Dodanie, usunięcie lub zmiana nazwy pliku testu zmienia najwyżej jedną grupę, a wolne testy biegną zawsze w CI, w osobnym kroku, bez pomijania czegokolwiek.
OCENIANY COMMIT: db25ca6da1c4a84da32ec91382342d0516548036 (gałąź claude-wip/d5-grupy-stabilne). Baza z dispatchu af849cc061d421c0cd01d00b334900e7753f89fa. Worktree oceny --detach db25ca6da, usunięty po ocenie.
ZMIANY/COMMIT:
- Ewaluator nie zmieniał kodu i nie commitował. Raport zapisany jako untracked w głównym checkoucie.
- Zmiany tematu po r1 (ad567adb8..db25ca6): b176c8f44 (strażnik per krok i per job, README, komentarz GROUP_SALT), 29d8b2d75 (scalenie wip, wygenerowane g08–g10, dopisek działu), 986c42f34 (wpisy w mapie bramek i dopisek w 00-dispatch.md), 9caa7c99b (zdanie o konkluzjach jobów CI), db25ca6 (raport Operatora r2).
- Allowlista liczona na ścieżkach tematu (rust-port/engine/tests/suites/**, tests/suite_guard.rs, rust-port/engine/Cargo.toml, .github/workflows/rust-engine.yml, runs/<ID>/): zgodna. Diff od bazy af849cc obejmuje całe wip scalone w 29d8b2d75 (248 plików), więc sam diff bazy nie jest miarą zakresu tematu.
- Poza allowlistą dispatchu: tools/bramki-przed-push.map.json (986c42f34, 2 wpisy `engine-testy` i `engine-clippy`). Autoryzuje to dopisek działu w 00-dispatch.md ("plik poza allowlistą, konieczny"). Patrz ustalenie 6.

## WERYFIKACJA KRYTERIÓW

- G1 — NIESPEŁNIONE (README). Mechanizm spełniony; zmierzone na kopii pełnego drzewa db25ca6:
  - dodanie zwykłego testu: 1 plik (g07.rs), Cargo.toml i README bez zmian;
  - usunięcie p6_m03_centers: 1 plik (g08.rs);
  - zmiana nazwy (p6_m03_centers -> zz_renamed): 1 plik (g08.rs, obie nazwy w tej samej grupie; przy dwóch grupach byłyby 2);
  - test z `crate::`: README i Cargo.toml (oczekiwane, zmienia się zestaw celów).
  README zawiera jednak liczby, które zmieniają się z każdym testem: "41–54 przy 571 plikach w grupach, max/min 1,317" (README:42, generate.py:229). Dispatch wprost zakazuje takich liczb w README. Liczby są też już nieaktualne na HEAD: generator daje 622 pliki top-level, 47 samodzielnych, 575 w grupach, rozmiary 41–55, max/min 1,341 (sprawdzone generatorem). Patrz ustalenie 1.
- G2 — SPEŁNIONE co do mechanizmu (pomiar r1 na ad567adb8: testy w różnych grupach scalają się bez konfliktu, w tej samej grupie konflikt tylko w gNN.rs i rozwiązanie przez generator). Logika przydziału (group_of, group_stems) nie zmieniła się od ad567adb8; zmiany b176c8f44 i 9caa7c99b dotyczą komentarza, tekstu README i strażnika. Na db25ca6: `generate.py --check` OK, suite_guard 17/17 zielone bez ponownego uruchomienia generatora.
- G3 — NIE POTWIERDZONE NA SCALONYM DRZEWIE. r1 (ad567adb8, przed scaleniem wip): przed 5501 passed, po 5267 + 239 = 5506 passed (+5 testów strażnika), 0 failed, 4 ignored. Od tego czasu zmieniły się: suite_guard.rs (+5 testów, już zielone) i drzewo po scaleniu wip (top-level 618 -> 622). Pełnego przebiegu na db25ca6 nie wykonano w r2 (koszt na współdzielonej maszynie). Przed integracją wymagany pełny przebieg `cargo test --locked --all-targets --no-fail-fast` oraz kroku wolnego na SHA, który pójdzie do integracji. Patrz ustalenie 3.
- G4 — SPEŁNIONE. 11 wpisów SLOW_TESTS = 11 targetów `test = false` (strażnik to sprawdza) = 11 linii `--test` w kroku „Slow engine targets” i 11 w „Clippy (slow targets)” na linux i windows. Oba kroki mają `if: always() && !cancelled()` (dla clippy `success() || failure()`), krok główny nie uruchamia wolnych. Brak #[ignore] i brak zmian w plikach wolnych testów względem bazy (sprawdzone). Próg 60 s z pomiarem zapisany w generate.py. Uwaga: strażnik nie pilnuje warunku `if:` kroku wolnego, patrz ustalenie 4.
- G5 — SPEŁNIONE. Mutacje na db25ca6 (kopia pliku, przywracanie przez cp, `cargo +1.100.1 test --locked --test suite_guard real_tree_is_fully_registered`):
  - MA2: `--test parity_suite` dopisany do kroku „Slow engine targets” (linux, linia 93): CZERWONO, "slow step 'Slow engine targets' (job linux) runs parity_suite, which is not a slow target";
  - MB: p4_1i6_dlugi przeniesiony z windows do linux: CZERWONO, "found 2" na linux i "found 0" na windows;
  - MC: p4_1i6_dlugi usunięty tylko z windows: CZERWONO, "on windows (found 0)";
  - MD: brak clippy p4_1i6_dlugi na windows: CZERWONO, "needs `cargo clippy --test p4_1i6_dlugi` on windows (found 0)";
  - MF: parity_suite w kroku wolnym windows: CZERWONO;
  - ME: krok „Slow engine targets” (linux) przemianowany na „Engine extras”: CZERWONO, 11 wolnych targetów "in main step";
  - MG: `if: always() && !cancelled()` zmieniony na `if: success()` w kroku wolnym linux: ZIELONO (strażnik nie pilnuje warunku; patrz ustalenie 4);
  - kontrola bez mutacji: ZIELONO. Przywrócenie pliku: cmp identyczny.
  Test "należy do obu" (guard_rejects_slow_target_also_in_main_group) jest w zestawie 17/17.
- G6 — NIEROZSTRZYGNIĘTE LOKALNIE (zgodnie z dopiskiem działu, nie jest powodem FAIL ani DECISION_REQUIRED). Dane lokalne bez zmian: r1 paired +5,4%, Operator r1 paired +4,8% i sekwencyjnie +6,0% (kontrola szumu +10%). Rozstrzygnie pomiar CI po pushu (G8). Rozmiary grup na HEAD: max/min 1,341 <= 1,6 (spełnione; liczba r1 1,317 jest już nieaktualna). Próg 60 s: najbliższe wartości 54,4 s i 65,8 s.
- G7 — NIESPEŁNIONE (w pełni). Dwa zdania w 10-operator-r1.md (sekcja G7, linie 90–91) są poprawne co do grup, SLOW_TESTS, kroków YAML i strażnika, ale zdanie 2 pomija wpisy w tools/bramki-przed-push.map.json (bramki `engine-testy` i `engine-clippy`). Dopisek działu w 00-dispatch.md wprost mówi, że przy dopisywaniu wolnego testu trzeba je zmienić, a wymusza to test K2 mapy (nie strażnik suite_guard). Bez tego dział dostanie czerwony K2 przy pushu. Patrz ustalenie 2.
- G8 — NIE WYKONANO (push i CI po pushu poza rundą; zgodnie z dispatchem, nie jest powodem DECISION_REQUIRED).

## CI (weryfikacja przez gh, read-only)

Potwierdzone wpisy z 9caa7c99b. Run 51536482487: konkluzja run `cancelled`, kroki „All engine targets” failure na obu jobach; czasy kroku Linux 2135 s, Windows 2123 s. Run 51524394030: konkluzja run `failure`, kroki „All engine targets” failure; Linux 1459 s, Windows 2760 s. Oba zgodne z README.

## BRAMKI (wykonane na db25ca6, worktree --detach)

- `generate.py --check`: OK (rc 0).
- `python3 -I -m unittest discover -s tests/suites -p 'test_*.py'`: 11 OK.
- `cargo +1.100.1 test --locked --test suite_guard`: 17 passed, 0 failed.
- `cargo +1.100.1 clippy --locked --test suite_guard -- -D warnings`: rc 0.
- `cargo +1.100.1 clippy --locked --all-targets -- -D warnings`: rc 0.
- `cargo +1.100.1 fmt --all -- --check`: rc 0.
- `actionlint .github/workflows/rust-engine.yml`: rc 0.
- `node tools/cargo-locked-check.mjs`: naruszeń 0 (workflow=12, komend-cargo=53, Cargo.lock=8).
- `node tools/bramki-przed-push.test.mjs`: 44/44 pass (w tym K2).
- `node tools/i18n/check-new-code-en.mjs --base af849cc...`: 0 trafień w ścieżkach tematu (257 łącznie, wszystkie poza tematem). Patrz ustalenie 5 (.py poza zakresem tego skryptu).
- `git diff --check` na ścieżkach tematu: rc 0.
- Mapa: lista 11 wolnych w `engine-testy` i `engine-clippy` równa SLOW_TESTS (brak braków i nadmiarów).
- Nie wykonano w r2: pełnego `cargo test` (G3), `cargo bench --no-run`, pełnego clippy na Windows.
- Cargo: prywatny CARGO_TARGET_DIR usunięty po bramkach; worktree oceny usunięty.

## USTALENIA

1. [important] README i generator podają liczby zmieniające się z każdym testem (G1). Plik `rust-port/engine/tests/suites/generate.py` linia 229 (`render_readme`, „Rozmiary grup … przy 571 plikach w grupach, max/min 1,317”) oraz wygenerowany `rust-port/engine/tests/suites/README.md` linia 42. Liczby są już nieaktualne na HEAD (575 w grupach, 47 samodzielnych, 622 plików, 41–55, 1,341). Poprawka: usunąć zdanie o rozmiarach z render_readme (lub zastąpić wskazaniem na 10-operator-r1.md bez liczb), uruchomić `python3 tests/suites/generate.py` i sprawdzić `--check`. Ten sam komentarz w generate.py linia 45 (max/min 1.317) zaktualizować do „pomiar r1” lub usunąć liczby.

2. [important] Zdanie 2 instrukcji G7 jest niekompletne (G7). Plik `dyspozycje/autobot/runs/R-CLAUDE-D5-TESTY-GRUPY-STABILNE-20261224/10-operator-r1.md` linia 91. Poprawka: dopisać, że trzeba też dodać to samo polecenie `cargo test --locked --test <stem>` do bramki `engine-testy` i `cargo clippy --locked --test <stem>` do bramki `engine-clippy` w `tools/bramki-przed-push.map.json` (test K2 to wymusza). Taki sam dopisek w tekście dla DZIALY.md.

3. [evidence gap, wymagane przed integracją] Brak pełnego przebiegu testów na scalonym drzewie (G3). Na db25ca6 nie uruchomiono `cargo test --locked --all-targets --no-fail-fast` ani kroku wolnego. Poprawka: wykonać i wpisać liczby do raportu następnej rundy (przed 5501/5506 z r1 nie są dowodem dla scalonego drzewa: top-level 618 -> 622).

4. [nit] Strażnik nie pilnuje warunku kroku wolnego (G4; mutacja MG zielona). Plik `rust-port/engine/tests/suite_guard.rs`, funkcja `parse_ci_runs`/`check` (linie ok. 191 i 82). Poprawka: dla kroków z nazwą zawierającą „slow” wymagać w tej samej linii `if: always() && !cancelled()`, dodać test mutacji. Obecny YAML spełnia wymóg, więc to nie blokuje.

5. [nit] Komunikat naprawy jest mylący dla braków w YAML (G5). `rust-port/engine/tests/suite_guard.rs` linia 20: stała `FIX` = „naprawa: python3 tests/suites/generate.py” jest dopisywana także do błędów „slow target … needs `cargo test --test …` in its own CI step”. Generator nie dopisze linii w rust-engine.yml. Poprawka: osobny tekst naprawy dla błędów kroków CI (ręczny wpis w rust-engine.yml i w bramkach mapy). Dodatkowo generate.py (docstring modułu, linie 2–24, i komunikaty `raise SystemExit`, linie 133 i 142) są po polsku, a dispatch wymaga komentarzy w nowym kodzie po angielsku. Skrypt check-new-code-en nie obejmuje .py, a plik był już po polsku w bazie, więc to nit, nie blokada.

6. [note, decyzja orkiestratora] Allowlista. `tools/bramki-przed-push.map.json` (986c42f34) jest poza allowlistą z 00-dispatch.md. Dopisek działu w tym samym pliku autoryzuje zmianę, ale Operator r2 (BLOKADY 1) prosi o decyzję właściciela/orkiestratora. Final Control powinien rozstrzygnąć i wpisać to do allowlisty, żeby nie było sprzeczności. Dodatkowo lista 11 wolnych targetów jest w mapie zduplikowana względem SLOW_TESTS. Dryf wykrywa K2 (testy mapy), więc to nie jest defekt.

7. [risk, nie defekt] Limit czasu jobu Windows. `.github/workflows/rust-engine.yml` linia 150: `timeout-minutes: 90`. Krok „All engine targets” na Windows trwał 2123–2760 s (35–46 min), a krok wolny jest nowy i na Windows nieperforowany. Wynik może zbliżyć się do limitu. Zmierzyć w CI po pushu (G8) razem z sumą kroków G6.

## NOTATKI (bez wpływu na werdykt)

- Pomiary G6 pochodzą sprzed scalenia wip; po scaleniu nie powtarzano pomiaru lokalnego (zgodnie z dopiskiem, rozstrzyga CI).
- Dispatch podaje dla p6_d4_relief_seeds ok. 279 s; w repo 230,0 s (suma 24 przypadków, r1). Operator i Evaluator r1 nie odtworzyli 279 s. Nie blokuje.
- Trailer commitów: Operator r2 użył `Co-Authored-By: Claude Haiku 5.5` zgodnie z atrybucją sesji, dispatch podawał `Claude`. Zgodne z aktualną regułą sesji.

## BLOKADY

- G7 i G1 (ustalenia 1–2): do poprawy przez Operatora w tym samym temacie, bez zmiany zakresu.
- G3 (ustalenie 3): pełny przebieg wymagany przed integracją.
- G8: CI po pushu, poza rundą.
- G6: NIEROZSTRZYGNIĘTE LOKALNIE, rozstrzyga pomiar CI działu.

RUNDY: 2/5
NASTĘPNY KROK: Operator r3 (ta sama gałąź, ten sam ID): ustalenia 1–2 (README bez liczb zmieniających się z testem; instrukcja G7 z mapą bramek); ustalenie 4 i 5 opcjonalnie. Następnie Evaluator r3 na nowym SHA oraz pełny przebieg testów (ustalenie 3). Final Control po Evaluatorze. Decyzja orkiestratora w sprawie allowlisty (ustalenie 6).
DEPLOY/PUSH: NIE WYKONANO
