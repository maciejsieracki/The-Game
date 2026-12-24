# 11-evaluator-r1 — R-CLAUDE-D5-TESTY-GRUPY-STABILNE-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-GRUPY-STABILNE-20261224
GOAL: Dodanie, usunięcie lub zmiana nazwy pliku testu zmienia najwyżej jedną grupę, a wolne testy biegną zawsze w CI, w osobnym kroku, bez pomijania czegokolwiek.
OCENIANY COMMIT: ad567adb832420577fd1595e78f0606be885260f (gałąź claude-wip/d5-grupy-stabilne), baza af849cc061d421c0cd01d00b334900e7753f89fa
ZMIANY/COMMIT: Ewaluator nie zmieniał kodu i nie commitował. Diff względem bazy (20 plików) mieści się w allowliście: `.github/workflows/rust-engine.yml`, `rust-port/engine/Cargo.toml`, `tests/suite_guard.rs`, `tests/suites/{generate.py,test_generate.py,README.md,g01..g12.rs}`, `runs/<ID>/`. Żaden plik `tests/*.rs` (treść testów), `src/`, `gra/`, DZIALY.md ani WERSJE.md nie zmienił się. Hunki w Cargo.toml leżą w sekcji GENERATED. Worktree ewaluatora (ad567adb8 i baza af849cc) usunięte po pomiarach; targety i kopie robocze usunięte.

## WERYFIKACJA KRYTERIÓW (wynik per kryterium)

- G1 — SPEŁNIONE. Probe na kopii drzewa (`generate.py` z prawdziwym `src/`):
  - dodanie zwykłego testu: 1 plik g*.rs (5 nazw: g08, g11, g06, g12, g01);
  - dodanie testu z `crate::` (standalone): Cargo.toml + README (oczekiwane, zmienia się lista celów);
  - usunięcie `p6_m03_centers`: 1 plik (g08.rs);
  - zmiana nazwy: 2 pliki (g08 + g12), README i Cargo.toml bez zmian.
- G2 — SPEŁNIONE w zakresie merge (scratch-repo, dwie gałęzie): testy w różnych grupach (g05, g06): `git merge` bez konfliktu, `generate.py --check` OK bez regeneracji. Testy w tej samej grupie (g09): konflikt tylko w g09.rs, rozwiązanie = `generate.py`, `--check` OK. Uwaga: zielony strażnik sprawdzono `--check`, nie `cargo test --test suite_guard` na scalonym drzewie. Częstości 7,5% (operator) nie powtarzałem (teoretycznie 1/12).
- G3 — SPEŁNIONE. Lista ID (`<binarka> --list`, bez benchów): przed (af849cc) 5235 nazw i 266 testów lib; po (ad567adb8) 5240 nazw + 266 lib. Brakujących ID: 0; duplikatów: 0; nowe ID: 5 testów `suite_guard::guard_*`. Pełny przebieg (`cargo +1.100.1 test --locked --all-targets --no-fail-fast` + krok wolny `--test <11>`): przed 5501 passed, 0 failed, 4 ignored; po: główny 5267 passed + wolny 239 passed = 5506 passed, 0 failed, 4 ignored (+5 testów strażnika). Wolne targety nie występują w liście binarek `--all-targets` (sprawdzone w logu budowy: 0 wystąpień).
- G4 — SPEŁNIONE strukturalnie: 11 wpisów SLOW_TESTS = 11 `test = false` w Cargo.toml; osobne kroki „Slow engine targets” (`if: always() && !cancelled()`) i „Clippy (slow targets)” w jobach linux i windows (sprawdzone diffem i nazwami jobów); brak `#[ignore]` i zmian w treści testów. Uwaga: strażnik nie egzekwuje obecności kroku per job (patrz ustalenie 2).
- G5 — NIESPEŁNIONE (częściowo). Strażnik czerwieni brak rejestracji, podwójną rejestrację w grupach/Cargo, brak kroku CI dla wolnego targetu, niezgodność SLOW_TESTS z `test = false`. Mutacje ewaluatora (kopia pliku przywracana, `cargo test --test suite_guard`, 12 testów zielonych przed mutacją):
  - M-A2: standalone target główny (`parity_suite`, nie wolny) dopisany do kroku „Slow engine targets” na Linuksie → strażnik ZIELONY (exit 0). Test trafia do obu kroków CI, czyli dwa razy (główny + wolny). Kryterium „należy do obu” nie jest egzekwowane po stronie workflow.
  - M-B: `p4_1i6_dlugi` usunięty z kroku Windows, zduplikowany w kroku Linux → strażnik ZIELONY (exit 0). Liczenie `--test` idzie po całym pliku, nie per job; brak testu na Windows nie jest wykrywany.
  - M-C (kontrola): `p4_1i6_dlugi` usunięty tylko z Windows → strażnik CZERWONY (found 1). Działa, gdy liczba spada poniżej 2.
- G6 — NIE WYKAZANO (granica 5% przekroczona punktowo). Pomiar ewaluatora, paired (oba drzewa uruchomione jednocześnie): przed (af849cc) user 2965,7 s (wall 1983,8 s); po: główny user 1528,0 s + wolny user 1596,8 s = 3124,8 s → +5,4%. Operator: paired +4,8%, sekwencyjny +6,0% (jego kontrola 36 niezmienionych binarek: +10%, szum). Trzy pomiary: 4,8 / 5,4 / 6,0%. Rozmiary grup: 43, 44, 41, 48, 48, 54, 48, 47, 47, 53, 53, 45; max/min = 1,317 ≤ 1,6 (SPEŁNIONE). Próg 60 s: wartości 54,4 (p6_k5loop_wiring_b) i 65,8 (r3d_bitwa_dto_kontrakt) — próg w przerwie (SPEŁNIONE).
- G7 — SPEŁNIONE: dwa zdania w 10-operator-r1.md, sekcja G7, zgodne z mechanizmem (generate.py + SLOW_TESTS + kroki YAML + strażnik).
- G8 — NIE WYKONANO (push i CI po pushu poza rundą; zgodnie z dispatchem).

Bramki (wszystkie uruchomione przez ewaluatora na ad567adb8):
- `generate.py --check`: OK (rc 0). `python3 -m unittest discover -s tests/suites`: 11 testów OK.
- `cargo +1.100.1 test --locked --test suite_guard`: 12/12 OK.
- Mutacje strażnika (M-A2, M-B, M-C) jak wyżej.
- `cargo +1.100.1 fmt --all -- --check`: rc 0.
- `cargo +1.100.1 clippy --locked --all-targets -- -D warnings`: rc 0.
- `cargo +1.100.1 clippy --locked --test <11> -- -D warnings`: rc 0.
- `actionlint .github/workflows/rust-engine.yml`: rc 0.
- `node tools/cargo-locked-check.mjs`: 0 naruszeń (workflow=12, komend-cargo=53, Cargo.lock=8).
- `node tools/i18n/check-new-code-en.mjs --base af849cc...`: 0 trafień (1257 dodanych linii w 14 plikach, mode=warn).
- `git diff --check af849cc.. ad567adb8`: rc 0.

## USTALENIA

1. [important] Strażnik nie wykrywa testu głównego (nie-wolnego) dopisanego do kroku „Slow engine targets” — wada w zakresie G5 („albo należy do obu”). Dowód: mutacja M-A2 (`parity_suite` dopisany do linii `cargo test ... --test p4_1i6_dlugi ...` w `.github/workflows/rust-engine.yml` linia 93, job linux) → `suite_guard` zielony, test uruchamiany w kroku głównym i wolnym. Poprawka: w `rust-port/engine/tests/suite_guard.rs`, funkcja `count_ci_runs`/`check`: dla każdej linii kroku wolnego (linia zawierająca „Slow engine targets” lub `run:` z `--test`, która należy do jobu) każdy `--test <stem>` musi być w zbiorze `slow`; inaczej błąd „nie-wolny target w kroku wolnym: <stem>”. Dodać test `guard_rejects_main_target_in_slow_step` z mutacją (layout z `slow_ci_runs` zawierającym stem spoza `slow_paths`).
2. [important] Strażnik liczy wystąpienia `--test <stem>` w całym pliku, nie per job, więc brak wolnego testu na Windows przy duplikacie na Linuksie przechodzi. Dowód: mutacja M-B (`p4_1i6_dlugi` usunięty z kroku Windows, dopisany w kroku Linux, liczba 2) → `suite_guard` zielony, a komunikat strażnika i README obiecują „na obu systemach”. Poprawka: w `read_layout`/`count_ci_runs` dzielić plik YAML na sekcje jobów (`\n  linux:` i `\n  windows:`, z `runs-on`), liczyć per job i wymagać co najmniej 1 wystąpienia testu i 1 clippy w każdym jobie; dodać test `guard_rejects_slow_target_missing_on_one_os` z mutacją M-B.
3. [important] G6 (suma CPU ≤ +5%) nie jest wykazana. Trzy niezależne pomiary: ewaluator +5,4% (3124,8 s vs 2965,7 s user, paired), operator +4,8% (paired) i +6,0% (sekwencyjny, kontrola szumu +10%). Wszystkie punkty leżą wokół granicy, więc kryterium nie jest rozstrzygnięte. Poprawka (jedna z dwóch): (a) powtórzyć pomiar w kontrolowanych warunkach: naprzemiennie PRZED/PO, co najmniej 3 powtórzenia każdego, na tym samym obciążeniu, z kontrolą (lib test binary, identyczny kod w obu drzewach) i z wynikiem medianowym; albo (b) jeśli narzut ~5% jest akceptowany, zgłosić to właścicielowi jako DECISION_REQUIRED (zmiana progu z 5% — decyzja produktowa, nie operatora). Źródło narzutu nieznane (kandydaci: inna optymalizacja/codegen przy zgrupowaniu modułów w jednej binarce, 10 dodatkowych binarek, harness). Nie zgadywać przyczyny bez pomiaru.
4. [important] Sekcja „Koszt przebudowy” w `rust-port/engine/tests/suites/README.md` podaje liczby oznaczone jako „Pomiar lokalny (operator R1)”, które nie zgadzają się z raportem R1 ani z pomiarem ewaluatora: (a) „Build od zera PRZED real 18m28s, target 3,7 GB; PO real 16m03s, target 1,5 GB” — R1 podaje real 7m13s; ewaluator: base 6m55s, PO 7m49s; rozmiary targetów: base 1,6 GB, PO 1,9 GB (PO nie mniejszy); (b) „Krok All engine targets: PRZED Linux 1779 s, Windows 3345 s (run 51319405355); PO Linux 919 s, Windows 1486 s (run 51350733561)” — to inne uruchomienia niż cytowane w R1 (51536482487, 51524394030) i zawierają zdarzenie failure; (c) „przebudowa po edycji PRZED 2,7 s, PO 22 s” — R1 nie raportuje tego pomiaru; (d) „569 plików, 12 grup po ok. 48” — stan obecny to 618 plików, 47 standalone, 571 w grupach. Poprawka: zastąpić liczby wyłącznie pomiarami R1 (z nazwą runu/commit) albo usunąć niepotwierdzone; poprawić nagłówek „Pomiar lokalny” tak, by oddzielał pomiary lokalne od CI.
5. [nit] Komentarz w `generate.py` (przy `GROUP_SALT`) podaje „sizes 42..54 for 581 grouped files”, a obecny stan to 571 plików w grupach (rozmiary 41..54, max/min 1,317). Liczba pozostaje poprawna przy wyborze soli, ale komentarz powinien mówić, że pomiar był przed wydzieleniem wolnych. Dodatkowo `SLOW_TESTS["p6_d4_relief_seeds"]` = 230,0 s (suma przypadków) — dispatch podawał ok. 279 s dla jednego przypadku; ewaluator i operator nie odtworzyli tej wartości (największy przypadek 93,3 s wg R1). Nie blokuje, ale warto poprawić zapis w dispatchu/README.

## NOTATKI (bez wpływu na werdykt)

- Ryzyko limitu czasu joba CI (90 min, z R1 blokada 2) nie zostało zmierzone w CI; w lokalnym pełnym przebiegu łączny czas (main 1386 s + wolny 946 s, obciążone) mieści się, ale wall CI Windows nie był mierzony.
- Kroki wolne uruchamiają się przez `always() && !cancelled()`; nie sprawdzono, czy w razie padnięcia kompilacji głównego kroku wolne targety nie kumulują timeoutu.
- Test `suite_guard` działa na drzewie roboczym (czyta `.github/workflows`); po scaleniu z konfliktem w g*.rs strażnik nie był uruchamiany przez cargo (tylko `--check`).

## TESTY (surowe wyniki)
- Przed: 5501 passed, 0 failed, 4 ignored (51 binarek w logu, w tym bench). Log: `eval-r1-logs/run-base-main.log`.
- Po, główny: 5267 passed, 0 failed, 4 ignored (50 binarek). Po, wolny: 239 passed, 0 failed (11 binarek). Logi: `run-po-main.log`, `run-po-slow.log`.
- Czasy (user): przed 2965,7 s; po 1528,0 + 1596,8 = 3124,8 s.
- Lokalne logi ewaluatora: `/tmp/claude-0/s/978716030049/scratchpad/eval-r1-logs/`.

## BLOKADY
- Brak przebiegu CI po pushu (G8, poza rundą).
- Windows nie uruchamiany lokalnie (tylko składnia actionlint i kroki w YAML).
- G6 wymaga powtórki pomiaru w kontrolowanych warunkach albo decyzji właściciela o progu (ustalenie 3).

RUNDY: 1/5
NASTĘPNY KROK: Operator (ta sama gałąź, ten sam ID): ustalenia 1–4 (strażnik: kroki wolne tylko dla wolnych, per job; README: liczby tylko z pomiarów R1). Ustalenie 3: powtórzony pomiar G6 albo DECISION_REQUIRED do właściciela. Następnie Evaluator r2 i Final Control.
DEPLOY/PUSH: NIE WYKONANO
