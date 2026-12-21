STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-CI-UNICODE-A-20261221
GOAL: test strip_diacritics_matches_web_function_cut_verbatim deterministyczny na kazdym stable (CI: hash BMP 12cc31aa31b5d688 zamiast 5e5e4051ab607c5e)
ZMIANY/COMMIT: rust-port/engine/tests/p6_1d_civ_bonuses.rs (jedyny plik); commit w claude-wip/ci-unicode-a (SHA w zwrocie struktury). Bez zmian src/Cargo.
PRZYCZYNA (zmierzona): CI stable = rustc 1.100.1 (log joba 156443665076), lokalnie 1.97.0. Zainstalowano 1.100.1 i zrzucono strip_diacritics dla calego BMP na obu toolchainach; roznica = 4 znaki, wszystkie z char::to_lowercase (nowsze Unicode): U+A7DD (1.97: A7DD; 1.100.1: 0277), U+A7E2 (A7E2 -> 027C), U+AB6C (AB6C -> AB4B), U+AB6D (AB6D -> AB4C). Hipoteza o crate normalizacji nieprawdziwa: strip_diacritics uzywa tabeli JSON + std to_lowercase; unicode-normalization nie wystepuje w Cargo.lock.
PARYTET: wektor weba (ICU Node, starsze Unicode) zostawia te 4 znaki bez zmian (generator pomija tylko A7CE/A7D2/A7D4). Test: pierwsza proba (pominiecie 4 znakow) dala FAIL na obu toolchainach, bo wektor je zawiera; poprawka: dla 4 znakow test liczy wynik ICU (znak bez zmian). Oczekiwany hash NIE zmieniony. Dodana asercja, ze civs/units JSON nie zawieraja tych znakow (produkcyjne strip_diacritics nie zmienione; dla danych gry bez wplywu, dataStringXor zielony).
TESTY: PRZED: 1.97 zielone, 1.100.1 FAILED (BMP). PO: cargo test --locked --test p6_1d_civ_bonuses 14/14 na 1.97.0 i 1.100.1; pelny engine cargo test --locked --no-fail-fast na 1.97.0: 573 suity, 4576 passed, 0 FAILED; cargo fmt --check OK; cargo clippy --locked --all-targets -D warnings (1.97) czyste; git diff --check OK.
BLOKADY: pelny engine nie uruchomiony na 1.100.1 (tylko p6_1d_civ_bonuses); clippy na 1.100.1 niedostepny (brak komponentu, nie doinstalowywano). Uwaga: przy kolejnym bumpie Unicode lista UNCHANGED_IN_ICU wymaga rozszerzenia (test wskaze nowy hash).
RUNDY: 1/5
NASTĘPNY KROK: Evaluator, potem Final Control; Czesc B: potwierdzenie w CI po pushu (poza zakresem operatora).
DEPLOY/PUSH: NIE WYKONANO
