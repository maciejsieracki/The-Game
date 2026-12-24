# 00-dispatch — R-CLAUDE-D5-CI-WERSJA-RUST-PRZYPIETA-20261224

TEMAT: R-CLAUDE-D5-CI-WERSJA-RUST-PRZYPIETA-20261224 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-24
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 608ab023681d2a3bd64224e6c41e834b65964e7e
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-rust-przypiety, gałąź claude-wip/d5-rust-przypiety

## WYZWALACZ
Rejestr D5 poz. 58, decyzja orkiestratora 2026-12-24. Workflow biorą `dtolnay/rust-toolchain@stable`, więc nowe wydanie Rust (nowe ostrzeżenia clippy) czerwieni wspólną gałąź bez zmiany kodu. Ostatni zielony przebieg silnika na wip (51582413349, logi) używał rustc 1.100.1.

## GOAL
Zwykłe joby CI używają jednej, jawnie zapisanej wersji Rust 1.100.1, a jej podniesienie to świadoma zmiana w jednym opisanym kroku.

## KRYTERIA KOŃCA (binarne)
- V1: żaden workflow nie używa @stable, @beta, @nightly ani innego ruchomego kanału. Zwykłe joby: 1.100.1. Joby MSRV: 1.88.0 bez zmian. Sprawdź, że odwołanie akcji dla 1.100.1 istnieje (git ls-remote albo gh api); jeżeli nie, użyj akcji z jawnym `toolchain:` i zapisz powód.
- V2: jedno źródło wersji i strażnik: istniejący tools/msrv-spojnosc.mjs albo mały nowy skrypt czerwieni, gdy wersja w którymkolwiek workflow różni się od zapisanej, gdy pojawi się ruchomy kanał albo gdy workflow uruchamia cargo bez kroku instalacji toolchaina. Bez ręcznej listy workflow: skrypt sam przegląda katalog, a zero znalezionych pinów czerwieni.
- V3: strażnik działa w CI w istniejącym kroku podobnego strażnika; `paths` tego workflow obejmują wszystkie pliki, które on sprawdza.
- V4: mutacje: powrót do @stable w jednym jobie, inna wersja w jednym workflow, wersja MSRV w zwykłym jobie — każda czerwieni.
- V5: komponenty (rustfmt, clippy) i kroki jobów bez zmian; nazwy jobów i kroków, które mówią „stable”, poprawione, jeśli wprowadzają w błąd. Wypisz, co jeszcze zależy od nazwy kroku lub joba (mapa bramek, skrypty), i sprawdź to.
- V6: krótka instrukcja podniesienia wersji (jakie pliki, jakie bramki, kto) w komentarzu przy źródle wersji oraz propozycja 2 zdań do DZIALY.md w raporcie (pliku nie zmieniaj).
- V7: tools/bramki-przed-push.map.json i jego test zgodne ze zmianami.
- V8: przebieg CI po pushu przez dział; agenci wpisują NIE WYKONANO; to nie jest powód DECISION_REQUIRED.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Wersję z zielonego przebiegu potwierdź w logu, nie z tego opisu. Wynik strażnika podaje liczbę znalezionych pinów, bez przypinania jej w asercji.

## ALLOWLISTA
.github/workflows/*.yml (tylko instalacja Rust, nazwy kroków i `paths` strażnika), tools/msrv-spojnosc.mjs i test albo nowy strażnik z testem, tools/bramki-przed-push.map.json i test, komentarze o wersji w Cargo.toml tylko, gdy stają się nieprawdziwe, raporty w runs/<ID>/. Bez rust-toolchain.toml (zmieniłby środowiska działów; poz. 57 osobno), bez zmian kodu Rust i gra/. W rust-engine.yml równolegle zmienia kroki testów poz. 51: nie ruszaj ich.

## BRAMKI
actionlint, node --test wszystkich tools/*.test.mjs, tools/msrv-spojnosc.mjs, tools/cargo-locked-check.mjs, tools/rust-lint-coverage.mjs, git diff --check, tools/i18n/check-new-code-en.mjs. Kompilacja Rust niepotrzebna (1.100.1 jest lokalnie i była wersją z CI). Kod i komentarze po angielsku. Trailery z argumentów Workflow. Raporty jako .md w runs/<ID>/ (10-operator-r1.md, 11-evaluator-r1.md, 12-obrona-r1.md, 13-final-control-r1.md).

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
