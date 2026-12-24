# 12-obrona-r1 — R-CLAUDE-D5-TESTY-GRUPY-STABILNE-20261224

STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-GRUPY-STABILNE-20261224
GOAL: Dodanie, usunięcie lub zmiana nazwy pliku testu zmienia najwyżej jedną grupę, a wolne testy biegną zawsze w CI, w osobnym kroku, bez pomijania czegokolwiek.
ZMIANY/COMMIT: commit `b176c8f44` (gałąź claude-wip/d5-grupy-stabilne, baza ad567adb8; pełny SHA w polu commit odpowiedzi). Dwa pliki kodu i jeden wygenerowany, w allowliście:
- `rust-port/engine/tests/suite_guard.rs`: strażnik per krok i per job (zmiany 1 i 2), 17 testów (było 12).
- `rust-port/engine/tests/suites/generate.py`: komentarz `GROUP_SALT` (nit 5); sekcja `render_readme` (zarzut 4) i opis strażnika w README.
- `rust-port/engine/tests/suites/README.md`: wygenerowany przez generate.py (sekcja „Koszt przebudowy” i „Wolne testy”); `generate.py --check` OK.
- Bez zmian: `.github/workflows/rust-engine.yml`, `Cargo.toml`, `g01..g12.rs`, treść testów, `#[ignore]`, `gra/`, DZIALY.md, WERSJE.md, src/.
- Plik `dyspozycje/.../11-evaluator-r1.md` pozostaje nieśledzony w worktree i nie jest częścią tego commita.
- Ten raport jest dodany osobnym commitem po commicie kodu (SHA w polu commit).

## ODPOWIEDZI NA ZARZUTY

1. PRZYJMUJĘ — strażnik nie wykrywał nie-wolnego targetu w kroku wolnym.
   Poprawka: `suite_guard.rs`, funkcja `check`, pętla po `layout.ci_runs`: krok, którego nazwa zawiera „slow” (`SLOW_STEP_MARK`), uruchamia tylko targety z `slow` (czyli `test = false` i wpis w SLOW_TESTS); wolny target w kroku głównym też czerwieni. Parser `parse_ci_runs` zapisuje dla każdej linii `cargo test`/`cargo clippy` job, nazwę kroku i stemy z `--test`. Nowe testy: `guard_rejects_main_target_in_slow_step`, `guard_rejects_slow_target_in_main_step`.
   Dowód mutacji M-A2 (`--test parity_suite` dopisany do linii 93 `rust-engine.yml`, job linux): `real_tree_is_fully_registered` FAILED z komunikatem „slow step 'Slow engine targets' (job linux) runs parity_suite, which is not a slow target (no test = false, no SLOW_TESTS entry)”. Plik przywrócony z kopii, `cmp` identyczny.

2. PRZYJMUJĘ — liczenie `--test` szło po całym pliku, nie per job.
   Poprawka: `parse_ci_runs` dzieli plik na joby (klucze o dwóch spacjach pod `jobs:`); `ci_count(runs, job, tool, stem)` liczy wystąpienia per job i per narzędzie. Dla każdego wolnego targetu i każdego z `SLOW_OSES = ["linux", "windows"]` wymagane jest dokładnie jedno wystąpienie `cargo test --test` i jedno `cargo clippy --test`. Wymóg „dokładnie jedno” (a nie „co najmniej jedno” z zarzutu) wyłapuje też duplikat w jednym OS. Nowe testy: `guard_rejects_slow_target_missing_on_one_os`, `guard_rejects_slow_target_duplicated_within_one_os`; `guard_rejects_slow_target_without_clippy_step` zmieniony na brak clippy tylko na windows.
   Dowód mutacji M-B (usunięte z kroku Windows, linia 215; dopisane w kroku Linux, linia 93): FAILED z komunikatami „slow target p4_1i6_dlugi: needs `cargo test --test p4_1i6_dlugi` in its own CI step on linux (found 2)” oraz „… on windows (found 0)”. Kontrola M-C (tylko usunięte z Windows): FAILED „… on windows (found 0)”. Kontrola M-D (plik bez zmian): 17/17 zielone. Plik przywrócony, `cmp` identyczny.

3. DO DECYZJI CZŁOWIEKA — G6 (suma czasu CPU nie rośnie o więcej niż 5%) nie jest rozstrzygnięte, a wytwór nie rozstrzyga progu.
   Dane (bez zmian w tej rundzie, bo nie wykonano nowego pomiaru):
   - Ewaluator, pomiar sparowany: przed 2965,7 s user; po 1528,0 + 1596,8 = 3124,8 s; +5,4%.
   - Operator (10-operator-r1.md), sparowany: przed 3323,0 s; po 1775,5 + 1707,9 = 3483,4 s; +4,8%.
   - Operator, sekwencyjny: 2707,2 s i 2868,3 s; +6,0%, ale kontrola 36 niezmienionych binarek w tym oknie: +10% (szum większy niż próg).
   Przyczyny nie ustalono i nie zgadywano. Jedyne różnice w pracy to podział na 60 binarek (49 + 11 wolnych zamiast 50) i 5 testów strażnika.
   Dwie drogi do decyzji właściciela:
   (a) zaakceptować narzut ok. 5% przy obecnym układzie (decyzja o progu G6);
   (b) zlecić powtórkę: co najmniej 3 naprzemienne pary przed/po w tych samych warunkach, z kontrolą i medianą. To ok. 6 pełnych przebiegów testów (ok. 25 min wall każdy przy 4 rdzeniach współdzielonych z innymi tematami) plus ponowny build drzewa przed zmianą (target usunięty). Szacunek: 2–3 h wall.
   Nie uruchomiłem powtórki w tej rundzie: koszt jest duży, a sam dispatch przypisuje decyzję progu właścicielowi.

4. PRZYJMUJĘ — liczby w „Koszcie przebudowy” nie zgadzały się z R1 i nie miały źródła w repo.
   Poprawka: `generate.py`, `render_readme`, sekcja „Koszt przebudowy” zastąpiona liczbami z 10-operator-r1.md. Usunięto: 18m28s/16m03s, 3,7/1,5 GB, runy 51319405355/51350733561 i commity 3e55584ee/ecfcb2ee7, 2,7 s/22 s, „569 plików”, 1,94×/2,25× (grep po `dyspozycje/` nie znajduje źródła tych liczb poza niezwiązanym plikiem), „12 grup po ok. 48”.
   Zostało i jest zgodne z R1: build od zera 7m13s real / 22m30s user (przed zmianą, 9ab6cf777); przyrostowy 4m00s / 11m47s (po zmianie, z zastrzeżeniem o porównywalności); probe dodania pliku 13 plików przed zmianą (2 dla nazwy na końcu) i 1 plik po zmianie; rename 2 pliki; rozmiary grup 41–54 przy 571 plikach, max/min 1,317; CI runy 51536482487 (Linux 2135 s, Windows 2123 s) i 51524394030 (Linux 1459 s, Windows 2760 s), oba przed zmianą tematu.
   Pomiary lokalne i CI są w osobnych punktach. CI po zmianie: NIE WYKONANO.
   Sprawdzenie: `grep -rn "279\|1,94\|2,7 s\|18m28\|3,7 GB" rust-port/engine/tests/suites/ rust-port/engine/tests/suite_guard.rs` nie zwraca nic.

5. PRZYJMUJĘ — komentarz przy `GROUP_SALT` podawał 581 plików bez informacji, że pomiar był przed wydzieleniem wolnych.
   Poprawka: `generate.py` ok. linii 41–46: pomiar kandydatów soli opisany jako sprzed wydzielenia (581 plików, 42..54), a po wydzieleniu 571 plików, 41..54, max/min 1,317 (R1). Sprawdzone skryptem: `top_level_stems()` = 618, standalone = 47, grupy = 571, rozmiary [43,44,41,48,48,54,48,47,47,53,53,45].
   Wartość 279 s z dispatchu nie występuje w repo (grep `279` w `tests/suites/` pusty). Wpis `SLOW_TESTS["p6_d4_relief_seeds"]` = 230,0 s (suma 24 przypadków, R1) pozostaje bez zmian. Dispatch (`00-dispatch.md`) nie był przeze mnie edytowany.

## TESTY (ta runda, na commicie b176c8f44 i przed nim na drzewie roboczym)
- `cargo +1.100.1 test --locked --test suite_guard`: 17 passed, 0 failed (przed: 12; nowe: 5).
- Mutacje M-A2, M-B, M-C, M-D: wyniki jak w odpowiedziach 1–2; plik workflow przywrócony, `cmp` OK.
- `cargo +1.100.1 fmt --all -- --check`: rc 0.
- `cargo +1.100.1 clippy --locked --test suite_guard -- -D warnings`: rc 0.
- `cargo +1.100.1 clippy --locked --all-targets -- -D warnings`: rc 0 (53 s, check).
- `python3 tests/suites/generate.py --check`: OK; po regeneracji README `python3 tests/suites/generate.py` zapisał 1 plik (README).
- `python3 -m unittest discover -s tests/suites -p 'test_*.py'`: 11 OK.
- `actionlint .github/workflows/rust-engine.yml`: rc 0 (plik workflow bez zmian).
- `node tools/cargo-locked-check.mjs`: naruszeń=0 (workflow=12, komend-cargo=53, Cargo.lock=8).
- `node tools/i18n/check-new-code-en.mjs --base af849cc061d421c0cd01d00b334900e7753f89fa`: 0 trafień (1439 dodanych linii w 14 plikach), rc 0. Pierwsza wersja commita miała 4 trafienia w nowych literałach po polsku; przepisane na angielski, potem 0.
- `git diff --check af849cc… HEAD`: rc 0.
- Pełny przebieg testów silnika (`cargo test --all-targets` i krok wolny) w tej rundzie NIE został powtórzony: zmiana Rust dotyczy wyłącznie `suite_guard.rs` (cel testu, 17 testów przebiegło), a g*.rs i treść testów są niezmienione (`generate.py --check`). Pełny przebieg z R1 (G3) pozostaje ważny dla treści testów.
- Target prywatny `.target` w worktree usunięty po bramkach.

## BLOKADY
- G6: DO DECYZJI CZŁOWIEKA (odpowiedź 3).
- G8: push i przebieg CI po pushu NIE WYKONANO (poza rundą, zgodnie z dispatchem).
- Windows nie był uruchamiany lokalnie; zgodność kroków Windows sprawdza strażnik na tekście workflow.
- Trailery commita: dispatch podawał `Co-Authored-By: Claude <noreply@anthropic.com>`, a nadrzędna reguła atrybucji sesji podaje `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Użyto wersji z reguły sesji; `Claude-Session` bez zmian.
- Plik `11-evaluator-r1.md` jest nieśledzony w worktree (plik Evaluatora); nie został dodany do commita.

RUNDY: 1/5 (Obrona r1; kolejny etap po decyzji właściciela w G6 albo po zleceniu powtórki pomiaru)
NASTĘPNY KROK: decyzja właściciela w G6 (a: akceptacja narzutu ok. 5%; b: zlecenie powtórki sparowanej, ≥3 pary). Po decyzji Evaluator r2 na commicie b176c8f44 (+ commit raportu): sprawdzenie mutacji M-A2/M-B, pełnego G6 zgodnie z decyzją i G7–G8.
DEPLOY/PUSH: NIE WYKONANO
