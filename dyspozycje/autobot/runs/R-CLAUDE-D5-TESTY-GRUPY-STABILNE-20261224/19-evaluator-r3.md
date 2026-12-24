> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 19-evaluator-r3 — R-CLAUDE-D5-TESTY-GRUPY-STABILNE-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-GRUPY-STABILNE-20261224
GOAL: Dodanie, usunięcie lub zmiana nazwy pliku testu zmienia najwyżej jedną grupę, a wolne testy biegną zawsze w CI, w osobnym kroku, bez pomijania czegokolwiek (bez zmian względem 00-dispatch.md).
OCENIANY COMMIT: 9e82013a23e5c5dfbb6189b793f80ce7681b4331 (claude-wip/d5-grupy-stabilne). Kod identyczny z 04d43dfc7 (diff poza dyspozycje/ pusty), więc logi Operatora dotyczą oceniane go stanu.
ZMIANY/COMMIT: brak (Evaluator nie zmieniał kodu i nie commitował). Worktree oceny: --detach 9e82013a2 w scratchpad, usunięty po ocenie.

## ZAKRES I ALLOWLISTA
- Zmiany tematu względem wip scalonego w 29d8b2d75 (parent 90bf5b6ed): 20 plików: rust-engine.yml, Cargo.toml, suite_guard.rs, suites/{README.md, g01–g12.rs, generate.py, slow.rs, test_generate.py}, tools/bramki-przed-push.map.json oraz raporty runs/. Poza raportami mieści się w allowliście albo w pliku map, który dopisek działu dopuszcza.
- Poza zakresem: brak zmian w tests/*.rs, kodzie silnika, DZIALY.md i gra/.
- Diff od bazy af849cc obejmuje wip scalony w 29d8b2d75, więc nie jest miarą zakresu. Pliki g*.rs zmieniły się tylko w samym scaleniu.

## BRAMKI (Evaluator, własny worktree)
- generate.py --check: OK. unittest test_generate.py: 13/13 OK.
- suite_guard: 30/30 na drzewie (rustc 1.100.1 --test z CARGO_MANIFEST_DIR).
- rustfmt --check suite_guard.rs: OK. actionlint: OK. node --test bramki-przed-push: 44/44. cargo-locked-check: naruszeń 0. git diff --check: czysty.
- Probe cargo 1.97: `cargo test --all-targets` i `cargo clippy --all-targets` pomijają test = false; `cargo test --test <nazwa>` go uruchamia.

## KRYTERIA
- G1 SPEŁNIONE. README bez liczb zmieniających się z testem. Rozmiary grup 41–55 (1,34 ≤ 1,6).
- G2 NIESPEŁNIONE dla wolnych testów. Mini-repo z tym samym generatorem: A) dwa testy główne w różnych grupach: merge czysty, guard OK. B) dwa główne w tej samej grupie (g05): konflikt tylko w g05.rs, generator go usuwa, guard OK (dopuszczalne). C) dwa wolne (wpisy SLOW_TESTS): KONFLIKT w generate.py; generator nie rozwiązuje; „ours” plus generator cicho przenosi drugi wolny test do g06, guard zielony.
- G3 SPEŁNIONE na logach Operatora: d5r3/g3-main.log 50 binarek, 5360 passed, 0 failed, 4 ignored; d5r3/g3-slow.log 224 + 24 = 248, 0 failed; lists.json 248 przed = 248 po. Pełnego przebiegu nie powtarzano.
- G4 SPEŁNIONE. 11 wpisów SLOW_TESTS = 10 modułów suite_slow + relief standalone; `--test` w obu krokach wolnych na linux i windows. Wyjątek relief potwierdzony: tests/p6_d4_relief_seeds_vectors/canon.rs:18 `use crate::golden` (E0432 w d5r3/trial-relief.log). `if: always() && !cancelled()`. Brak #[ignore].
- G5 NIESPEŁNIONE. Mutanty na kopiach drzewa: wykryte m1–m9, m11 (CZERWONO). Niewykryte m10: krok główny zawężony do `--lib` (ZIELONO).
- G6 NIEROZSTRZYGNIĘTE LOKALNIE (nie powód FAIL). Wall slow +0,7% średnio (rozrzut do ±12%), CPU +6,6%, szum do 40%. Pełna para sumy NIE WYKONANA; estymacja +2,3% nie jest dowodem. Rozstrzyga CI (G8).
- G7 zgodny z wymaganiem dwóch zdań, brak zdania o ręcznym rozwiązaniu konfliktu SLOW_TESTS.
- G8 NIE WYKONANO (poza rundą).
- Ustalenia r1–r2: 1, 2, 3, 4, 5 zamknięte; 7 otwarte (timeout Windows, CI).

## USTALENIA
1. [important, G5] suite_guard.rs:216–241 nie sprawdza polecenia kroku głównego (rust-engine.yml:86 i 208). Mutant `--lib` przechodzi. Poprawka: dla każdego joba wymagać jednej linii `cargo test` z `--all-targets` w kroku niewolnym; test mutacyjny; README. Pre_existing w kategorii, ale G5 tego wymaga.
2. [important, G2] generate.py:78–89 (SLOW_TESTS). Dwa wolne testy w różnych gałęziach dają konflikt, którego generator nie rozwiązuje. „ours” plus generator cicho przenosi wolny test do g06, guard zielony. Poprawka: sortować SLOW_TESTS po nazwie; G7 i README: konflikt rozwiązywać ręcznie (obie linie), potem generator; literalne G2 dla każdej pary wymaga decyzji orkiestratora o innym rejestrze.
3. [important, evidence, G6] Pełna para przed/po sumy obu kroków nie wykonana (NIE WYKONANO w 18-operator-r3.md). Poprawka: wykonać parę albo w meldunku zapisać G6 jako NIEROZSTRZYGNIĘTE LOKALNIE i oznaczyć estymację +2,3% jako nie-dowód.
4. [nit] Timeout-minutes 90 na Windows (rust-engine.yml ok. linia 150), ustalenie r2 nadal otwarte; zmierzyć w CI (G8).
5. [nit] relief_seeds 230,0 s w SLOW_TESTS (generate.py:89) przy dispatchu ok. 279 s; podać źródło pomiaru.

## BLOKADY
- Ustalenia 1–3 do naprawy przez Operatora r4 na tej samej gałęzi i w tym samym ID.
- G6 i G8: CI po pushu.

RUNDY: 3/5
NASTĘPNY KROK: Operator r4: ustalenia 1–2 (kod, test mutacyjny, sortowanie SLOW_TESTS, G7 i README o konflikcie) i 3 (para albo jawny zapis). Evaluator r4 na nowym SHA: m10 CZERWONE, scenariusz C kontrolowany. Final Control po Evaluatorze.
DEPLOY/PUSH: NIE WYKONANO
