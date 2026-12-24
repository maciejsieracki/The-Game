# 00-dispatch — R-CLAUDE-D5-CI-TESTY-WOLNE-20261223

TEMAT: R-CLAUDE-D5-CI-TESTY-WOLNE-20261223 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: d2d838efc9d26064b290a5962db3d19c51da1184
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-ci-testy-wolne, gałąź claude-wip/d5-ci-testy-wolne

## WYZWALACZ
Rejestr ZADANIA-DZIALOW.md, D5 poz. 2 (Q67); dyspozycja orkiestratora o 3 równoległych tematach.

## STAN PRZED
rust-port/engine/tests/p6_8i_pick.rs (opisany jako >3,5 min) i rust-port/engine/tests/p6_k5loop_wiring_a_pin.rs z wektorami *_vectors/*.json (ok. 26 MB). Krok „All engine targets” w rust-engine.yml: historycznie ok. 38 min Linux, 53–61 min Windows. Od tego czasu [profile.dev] dostał opt-level=1, więc opis czasów może być nieaktualny: najpierw zmierz. Czasy z CI: logi ostatniego przebiegu rust-engine na wip (gh api, tylko odczyt), wyszukując „finished in” dla obu binarek.

## GOAL
Oba testy wykonują się wyraźnie krócej, z tym samym pokryciem i bez #[ignore], albo jest dowiedzione pomiarem, że po opt-level=1 problem już nie istnieje.

## KRYTERIA KOŃCA — binarne
K1. Pomiar PRZED: czas każdego #[test] w obu binarkach (czas ścienny i CPU, min. 2 przebiegi) oraz czasy z logu CI; wskazane wąskie gardło (profil lub pomiar odcinków, nie domysł).
K2. Pomiar PO w tych samych warunkach. Cel: p6_8i_pick poniżej 60 s i każda z binarek co najmniej 2× szybsza niż PRZED. Gdy PRZED jest już poniżej 60 s dla obu: status „nie dotyczy”, raport bez zmian kodu.
K3. Pokrycie bez zmian: ta sama liczba testów i ta sama liczba sprawdzonych przypadków/wektorów (policzona programowo przed i po), brak #[ignore], brak usuniętych asercji i skróconych pętli.
K4. Nietautologiczność: co najmniej 2 mutacje kodu silnika, które czerwieniły test PRZED, czerwienią go też PO (mutacje cofnięte, git diff czysty).
K5. Oba testy zielone lokalnie; cargo fmt --check i clippy -D warnings dla zmienionych targetów.

## ALLOWLISTA
rust-port/engine/tests/p6_8i_pick.rs, rust-port/engine/tests/p6_k5loop_wiring_a_pin.rs, ich katalogi *_vectors, nowe pliki pomocnicze wyłącznie dla nich w rust-port/engine/tests/, katalog runs/ tematu. Kod rust-port/engine/src/** i Cargo.toml: NIE zmieniać; jeśli przyczyna leży tam → opisz jako kandydata.

## BRAMKI
Testy tematu (cargo test --locked --test …), fmt, clippy targetów, git diff --check, zakres = allowlista. Pełnego „All engine targets” nie uruchamiaj lokalnie (dysk, czas). Test edge_tax_for_work_amount_bitexact jest znanym czerwonym (naprawia D6) — poza tematem.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz przyspieszania przez sprawdzanie mniejszej liczby przypadków. Zakaz podawania czasów z pamięci lub z opisu tematu jako pomiaru.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## DOPISEK — DECYZJA ORKIESTRATORA (2026-12-23 08:43 UTC, runda 1/5 trwa)
Po DECISION_REQUIRED Operatora r1 (3189505d5) orkiestrator wybrał A. K2 brzmi teraz:
K2'. p6_8i_pick: PO poniżej 60 s i co najmniej 2× szybciej niż PRZED (czas ścienny, te same warunki). p6_k5loop_wiring_a_pin: bez zmiany kodu, z dowodem pomiarowym, że ogranicza go praca CPU silnika; profilowanie silnika to osobna pozycja D6-22.
Powód zmiany: próg 2× dla obu testów był założeniem działu, rejestr mówi o skróceniu. Pozostałe kryteria bez zmian. Evaluator sprawdza też, czy podział na wątki nie gubi paniki ani komunikatu o numerze scenariusza i nie szkodzi na runnerze z 2 rdzeniami.
Pętlę od Evaluatora prowadzi skrypt z wip (d1ec17fb2).

## DOPISEK — RUNDA 2/5 (2026-12-23, po FC r1 PASS-WITH-NOTES z defenseNeeded na 498b03f0e)
Korekta działu: decyzja A orkiestratora brzmi „rejestr mówi tylko o skróceniu, przyjmij skrócenie p6_8i_pick”. Próg 2× i 60 s w K2' był ponownym założeniem działu, niezgodnym z tą decyzją. K2'' (zastępuje K2'):
K2''. p6_8i_pick trwa krócej niż PRZED w każdej zmierzonej parze w tych samych warunkach, przy tym samym pokryciu; raport podaje wszystkie przebiegi z obciążeniem i zmiennymi, bez twierdzenia o stałym 2×. p6_k5loop_wiring_a_pin bez zmiany kodu, z opisem przyczyny (wniosek pośredni oznaczony jako taki).
Zakres rundy 2: wyłącznie 10-operator-r1.md według ustaleń 1–3 FC r1. Kod testu bez zmian (3189505d5), więc długich pomiarów, mutacji, fmt i clippy NIE powtarzać; Evaluator i FC sprawdzają git diff (kod identyczny z dc0badfc4) i zgodność liczb z zapisanymi raportami oraz logami.
