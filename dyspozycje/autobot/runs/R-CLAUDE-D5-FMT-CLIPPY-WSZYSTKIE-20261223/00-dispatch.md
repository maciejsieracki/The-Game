# 00-dispatch — R-CLAUDE-D5-FMT-CLIPPY-WSZYSTKIE-20261223

TEMAT: R-CLAUDE-D5-FMT-CLIPPY-WSZYSTKIE-20261223 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: d2dfefdb9b2d36a45695c1b764474685419be0ce
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-fmt-clippy, gałąź claude-wip/d5-fmt-clippy

## WYZWALACZ
Rejestr D5 poz. 17. Recon na BAZIE: fmt i clippy w CI mają tylko rust-port/engine, rust-port/i18n (rust-engine.yml) i rust-port/renderer (rust-renderer.yml). Bez kontroli są rust-port/view-model, rust-port/client, rust-port/spike-gpu-embed i src-tauri.

## NAJPIERW — stan PRZED
Dla każdego z 7 crate'ów: czy CI ma fmt i clippy (plik:linia), kod wyjścia `cargo fmt -- --check` oraz `cargo clippy --locked --all-targets -- -D warnings`, liczba różnic/ostrzeżeń, czas ścienny i CPU. CI ma rustc stable (ostatnio 1.100.1), lokalnie jest 1.97.0: jeśli da się doinstalować bieżący stable przez rustup bez zmiany domyślnego toolchainu, mierz na nim (`cargo +<wersja>`); jeśli nie, zapisz to jako ograniczenie, bo nowszy clippy może dać inne ostrzeżenia.

## GOAL
Każdy utrzymywany crate w repo ma w CI kontrolę fmt i clippy z -D warnings, a nowy crate bez tej kontroli daje czerwone CI.

## KRYTERIA KOŃCA (binarne)
- K1: tabela 7 crate'ów PRZED/PO z kodami wyjścia i miejscem kontroli w CI.
- K2: brakujące crate'y dostają fmt + clippy (`--locked`, `-D warnings`) w nowym .github/workflows/rust-lint.yml. Kontroli już istniejących nie dubluj i nie przenoś. src-tauri na Linuksie potrzebuje bibliotek systemowych: zainstaluj je w jobie według listy z tools/cloud-setup.sh lub frontend-v2.yml. Wyzwalacze obejmują ścieżki tych crate'ów i ich zależności lokalnych (path = "…").
- K3: spike-gpu-embed: sprawdź, czy ktokolwiek go używa. Jeśli to porzucona próba, wpisz go jako jawny wyjątek z powodem zamiast budować go w CI; nie usuwaj go.
- K4: strażnik: skrypt tools/rust-lint-coverage.mjs z testem, czerwony, gdy śledzony Cargo.toml (poza gra*) nie ma fmt i clippy w żadnym workflow ani jawnego wyjątku z powodem. Pokaż, że czerwienieje na BAZIE oraz po dodaniu sztucznego crate'a w kopii.
- K5: istniejące naruszenia w view-model, client i src-tauri. Formatowanie: jeżeli różnice są tylko z rustfmt, popraw rustfmt (osobny commit, zero zmian zachowania). Ostrzeżenia clippy poprawiaj minimalnie, bez zmiany zachowania. src-tauri/src/gpu3d/** i src-tauri/src/render_payload.rs należą do działów D2/D3, które teraz nad nimi pracują: NIE edytuj ich. Naruszenia tam wypisz w raporcie z plik:linia i zaproponuj, jak je czasowo wyłączyć jawnym, wąskim wyjątkiem w CI (bez #![allow] na cały crate), tak żeby CI było zielone, a nowe naruszenia w innych plikach czerwone.
- K6: przebieg CI na gałęzi — po pushu przez dział; w raporcie NIE WYKONANO.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz pisania „crate jest czysty” bez wklejonego kodu wyjścia clippy z --all-targets dla tego crate'a i podanej wersji toolchainu. Zakaz globalnego wyciszania lintów.

## ALLOWLISTA
.github/workflows/rust-lint.yml (nowy), tools/rust-lint-coverage.mjs, tools/rust-lint-coverage.test.mjs, rust-port/view-model/**, rust-port/client/** (tylko fmt/clippy), src-tauri/** z wyłączeniem src/gpu3d/** i src/render_payload.rs oraz bez Cargo.toml/Cargo.lock (tylko fmt/clippy), raporty w runs/<ID>/.
Nie zmieniaj rust-engine.yml, rust-renderer.yml, tauri-windows.yml ani frontend-v2.yml: pracują nad nimi inne tematy.

## BRAMKI
fmt + clippy dla zmienionych crate'ów, `cargo test --locked` dla każdego crate'a, w którym zmieniono kod inaczej niż przez rustfmt, test strażnika, strażnik na repo exit 0, `actionlint` (/usr/local/bin), `git diff --check`.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
