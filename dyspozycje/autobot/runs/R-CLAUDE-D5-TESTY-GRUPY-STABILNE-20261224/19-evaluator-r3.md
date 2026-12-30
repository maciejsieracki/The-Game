# 19-evaluator-r3 — R-CLAUDE-D5-TESTY-GRUPY-STABILNE-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-GRUPY-STABILNE-20261224
GOAL: Dodanie, usunięcie lub zmiana nazwy pliku testu zmienia najwyżej jedną grupę, a wolne testy biegną zawsze w CI, w osobnym kroku, bez pomijania czegokolwiek (bez zmian względem 00-dispatch.md).
OCENIANY COMMIT: 9e82013a23e5c5dfbb6189b793f80ce7681b4331 (claude-wip/d5-grupy-stabilne). Kod identyczny z 04d43dfc7 (diff poza dyspozycje/ pusty), więc logi Operatora dotyczą oceniane go stanu.
ZMIANY/COMMIT: brak (Evaluator nie zmieniał kodu i nie commitował). Worktree oceny: --detach 9e82013a2 w scratchpad, usunięty po ocenie.

## ZAKRES I ALLOWLISTA

- Zmiany tematu względem wip scalonego w 29d8b2d75 (parent 90bf5b6ed): 20 plików. Są to: .github/workflows/rust-engine.yml, rust-port/engine/Cargo.toml, tests/suite_guard.rs, tests/suites/{README.md, g01.rs–g12.rs, generate.py, slow.rs, test_generate.py}, tools/bramki-przed-push.map.json oraz raporty w runs/. Wszystko poza raportami mieści się w allowliście dispatchu albo w pliku map, który dopisek działu w 00-dispatch.md wprost dopuszcza.
- Poza zakresem: brak zmian w tests/*.rs (wolne testy bez #[ignore], treść bez zmian), w kodzie silnika, w DZIALY.md i w gra/.
- Diff od bazy af849cc (265 plików) zawiera wip scalony w 29d8b2d75, więc nie jest miarą zakresu tematu. Pliki g*.rs zmieniły się tylko w samym scaleniu, nie w commitach tematu po nim.

## BRAMKI (wykonane przez Evaluatora na własnym worktree)

- `generate.py --check`: OK (exit 0).
- `python3 -m unittest discover -s tests/suites -p 'test_*.py'`: 13/13 OK.
- suite_guard: 30/30 zielone na drzewie, skompilowane `rustc 1.100.1 --test` z CARGO_MANIFEST_DIR (bez pełnego `cargo test`, kod ten sam).
- `rustfmt --check` suite_guard.rs: OK. `actionlint` rust-engine.yml: OK.
- `node --test tools/bramki-przed-push.test.mjs`: 44/44. `tools/cargo-locked-check.mjs`: naruszeń 0.
- `git diff --check` na zakresie tematu: czysty.
- Semantyka celów (probe na cargo 1.97, osobny projekt): `cargo test --all-targets` i `cargo clippy --all-targets` pomijają target z `test = false`; `cargo test --test <nazwa>` go uruchamia. Zgodne z komentarzami w workflow.

## WERYFIKACJA KRYTERIÓW

- G1 — SPEŁNIONE. README nie zawiera już liczb zmieniających się z testem (ustalenie 1 r2 zamknięte). Przydział zależy tylko od nazwy (sha256 z solą). Rozmiary grup na HEAD: 41–55, max/min 1,34 (≤1,6, G6 też spełnione).
- G2 — NIESPEŁNIONE dla wolnych testów. Eksperyment na mini-repo z tym samym generatorem i testami:
  - A: dwa testy główne w różnych grupach: merge bez konfliktu, guard OK.
  - B: dwa testy główne w tej samej grupie (g05): konflikt tylko w g05.rs, usuwany przez uruchomienie generatora, guard OK. To jest dopuszczalne według dispatchu.
  - C: dwa testy wolne (każdy dopisuje wpis do SLOW_TESTS): KONFLIKT w generate.py (wpis kotwiczny "p6_d4_relief_seeds"), slow.rs bez konfliktu. Generator nie rozwiązuje konfliktu, bo SLOW_TESTS jest ręczne. Rozwiązanie „--ours” plus generator cicho przenosi drugi wolny test do grupy głównej g06, strażnik zostaje zielony, a test wraca do kroku głównego.
- G3 — SPEŁNIONE na logach Operatora (zweryfikowana spójność). d5r3/g3-main.log: 50 binarek, 5360 passed, 0 failed, 4 ignored, exit 0. d5r3/g3-slow.log: suite_slow 224 + p6_d4_relief_seeds 24 = 248, 0 failed, 0 ignored. d5r3/lists.json: 248 testów przed = 248 po (po prefiksie stemu), zbiory identyczne. Pełnego przebiegu nie powtarzałem (koszt na współdzielonych 4 rdzeniach); dowód pochodzi z logów sesji.
- G4 — SPEŁNIONE. 11 wpisów SLOW_TESTS = 10 modułów suite_slow + 1 standalone test = 11 targetów test = false. Każdy ma `--test` w kroku „Slow engine targets” i w „Clippy (slow targets)” na linux i windows (strażnik to sprawdza). Wyjątek relief potwierdzony: tests/p6_d4_relief_seeds_vectors/canon.rs:18 `use crate::golden`, w grupie E0432 (d5r3/trial-relief.log). Krok z `if: always() && !cancelled()`, krok główny nie uruchamia wolnych. Brak #[ignore].
- G5 — NIESPEŁNIONE. Mutacje na kopiach drzewa (11 wariantów, każdy na osobnej kopii, nie git checkout):
  - Wykryte (CZERWONO): usunięcie wolnych linii test w windows (m1), suite_slow w kroku głównym (m2), `if: success()` w kroku wolnym (m3), suite_slow bez test = false (m4), nowy nierejestrowany plik (m5), moduł wolny także w g01 (m6), moduł w slow.rs bez wpisu SLOW_TESTS (m7), relief bez linii w linux (m8), brak clippy wolnych na windows (m9), relief bez test = false (m11).
  - NIE wykryte (ZIELONO): m10, krok główny „All engine targets” zawężony z `--all-targets` do `--lib`. Testy główne znikają z każdego kroku CI, a strażnik tego nie widzi. Kryterium G5 mówi wprost „test nie należy do żadnego kroku CI”.
- G6 — NIEROZSTRZYGNIĘTE LOKALNIE (zgodnie z dopiskiem działu, nie jest powodem FAIL). Rozmiar grup spełniony. Pomiar lokalny (raport Operatora, PUNKT 3): wolny krok 3 pary, wall średnio +0,7% (rozrzut −12,7% … +10,0%), CPU +6,6% (+5,3% … +8,0%), szum do ok. 40%. Wymóg „Do zrobienia 3” (pełna para przed/po sumy obu kroków) NIE WYKONANY. Estymacja „+2,3%” z niesparowanych pomiarów z różnym obciążeniem nie jest dowodem. Rozstrzyga CI po pushu (G8).
- G7 — tekst w raporcie Operatora (dwa zdania) zgodny z wymaganiem. Brakuje w nim zdania o ręcznym rozwiązaniu konfliktów w SLOW_TESTS (ustalenie 2).
- G8 — NIE WYKONANO (push i CI poza rundą; nie jest powodem DECISION_REQUIRED).
- Ustalenia rund 1–2: ustalenie 1 (README z liczbami) zamknięte; ustalenie 2 (G7 z mapą bramek) zamknięte; ustalenie 3 (pełny przebieg) zamknięte logami; ustalenie 4 (warunek `if:` w strażniku) zamknięte, m3 czerwony; ustalenie 5 (FIX_CI) zamknięte, FIX_CI osobno. Ustalenie 6 (map poza allowlistą) rozstrzygnięte przez dopisek działu. Ustalenie 7 (timeout Windows 90 min) nadal otwarte, zostaje na G8.

## USTALENIA

1. [important, G5] Strażnik nie sprawdza kroku głównego. suite_guard.rs:216–241 (pętla `for run in &layout.ci_runs`) pilnuje tylko kroków wolnych i argumentów `--test`. Polecenie kroku głównego `cargo test --locked --all-targets --no-fail-fast` (rust-engine.yml:86 i 208) nie jest sprawdzane. Mutant m10 (`--lib`) przechodzi. Scenariusz: ktoś zawęża krok główny, standalone test przestaje być uruchamiany w CI, a strażnik jest zielony. Poprawka: w check() dla każdego joba (linux, windows) wymagać dokładnie jednej linii niewolnego kroku `cargo test` z `--all-targets`; dopisać test mutacyjny „krok główny zawężony do --lib → czerwono”; zaktualizować README (sekcja Wolne testy). Uwaga: brak tej kontroli istniał już przed tematem, ale kryterium G5 tego wymaga (pre_existing w kategorii, important w zakresie tematu).

2. [important, G2] Dwa wolne testy w różnych gałęziach dają konflikt w generate.py. generate.py:78–89 (SLOW_TESTS, kotwica wpis `"p6_d4_relief_seeds"` linia 89). Wpisy są ułożone wg czasu, a nie nazwy, więc dopisanie na tym samym miejscu zawsze daje konflikt (reprodukcja: merge slow_a + slow_b). Generator tego nie rozwiąże. Błędne ręczne rozwiązanie („ours” + generator) cicho przenosi wolny test do grupy głównej g06 i strażnik pozostaje zielony. Poprawka: (a) posortować SLOW_TESTS alfabetycznie po nazwie (zmniejsza kolizje, nie usuwa ich całkowicie); (b) w instrukcji G7 i w README napisać, że konflikt w SLOW_TESTS rozwiązuje się ręcznie (zachować obie linie), a potem uruchomić generator; (c) jeśli literalne G2 ma obowiązywać dla dowolnej pary wolnych testów, potrzebna decyzja orkiestratora o innym rejestrze (np. jeden plik na test), bo sortowanie nie daje gwarancji. Odnotować w raporcie, że ten przypadek jest wyjątkiem od „wystarczy uruchomić generator”.

3. [important, evidence, G6] Brak pełnej pary przed/po sumy obu kroków. Dispatch (Do zrobienia 3) wymagał jednej pary w tych samych warunkach. Operator oznaczył NIE WYKONANO. Poprawka: albo wykonać parę (co najmniej krok główny i wolny przed/po na tych samych binarkach), albo w meldunku o integracji wpisać G6 jako NIEROZSTRZYGNIĘTE i usunąć „+2,3%” jako dowód (lub oznaczyć jako nie-dowód). Nie ma znaczenia dla werdyktu, jeśli stan jest jawnie opisany.

4. [nit] Ustalenie 7 z r2 (timeout-minutes: 90 w jobie Windows, rust-engine.yml ok. linia 150) nadal otwarte. Krok wolny na Windows nie był mierzony. Zmierzyć w CI po pushu (G8).

5. [nit] p6_d4_relief_seeds w SLOW_TESTS ma 230,0 s, dispatch podaje ok. 279 s. Komentarz w generate.py powinien podać źródło pomiaru (r1). Nie blokuje.

## BLOKADY

- Ustalenia 1–3 do naprawy przez Operatora w tym samym temacie i na tej samej gałęzi, bez zmiany zakresu.
- G6 rozstrzyga CI po pushu (G8). G8 NIE WYKONANO.

RUNDY: 3/5
NASTĘPNY KROK: Operator r4 (ta sama gałąź, ten sam ID): ustalenia 1 i 2 (kod strażnika i test mutacyjny, sortowanie SLOW_TESTS, tekst G7 i README o konflikcie), ustalenie 3 (pełna para albo jawny zapis NIEROZSTRZYGNIĘTE). Potem Evaluator r4 na nowym SHA: m10 powinno być CZERWONE, scenariusz C powinien dać kontrolowany konflikt. Final Control dopiero po Evaluatorze.
DEPLOY/PUSH: NIE WYKONANO
