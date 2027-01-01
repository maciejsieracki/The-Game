STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CZAS-SILNIKA-20261231
GOAL: Poz. 164: czas joba Rust engine. Rozbicie na kroki (gh api, tylko odczyt) i podział na równoległe części bez pomijania testów.
ZMIANY/COMMIT: Final Control nie zmienia kodu. Stan badany: 783f715cba146b91ef5cea22ebee4bf7b6ae59c2 (gałąź claude-wip/d5-czas). Baza: 61d616a9fb. Zakres 61d616a9fb..783f715 = 8 plików, wszystkie w allowliście: .github/workflows/rust-engine.yml; rust-port/engine/tests/suite_guard.rs; tools/ci-persist-credentials.mjs (tools/**); katalog runu (00/10/12/14/16). Zakres 257fbb9cbd..783f715 (zmiana rundy 2) = wyłącznie 16-obrona-r2.md. Brak zmian w gra/, tests/suites/*, Cargo.toml.
TESTY:
- Worktree: git worktree add --detach … 783f715cba146b91ef5cea22ebee4bf7b6ae59c2 (usunięty na końcu).
- actionlint .github/workflows/rust-engine.yml: rc=0.
- node --test tools/*.test.mjs: tests 746, pass 746, fail 0.
- node tools/rust-testy-po-lint.mjs: jobs=34 test-steps-after-lint=10 violations=0, rc=0.
- node tools/ci-persist-credentials.mjs: 0 violation(s), rc=0.
- cargo test --locked --test suite_guard (CARGO_TARGET_DIR prywatny w worktree, usunięty po bramce): 36 passed, 0 failed; real 2m51s, user 6m28s.
- git diff --check 61d616a9fb 783f715: rc=0.
- Zbiór poleceń cargo (grep cargo test|clippy|bench|build w workflow): baza 16 linii, HEAD 16 linii, diff pusty (ten sam multiset). Podział per job: linux i windows zawierają --all-targets, clippy --all-targets, bench, testy główne; linux-slow i windows-slow zawierają wyłącznie `cargo test --locked --test suite_slow --test p6_d4_relief_seeds --no-fail-fast` oraz `cargo clippy --locked --test suite_slow --test p6_d4_relief_seeds -- -D warnings`.
- Warunki kroków slow: HEAD workflow:287 i :343 `if: success() || failure()` (Clippy slow targets), baza 61d616a9fb:119 i :254 ten sam warunek. Teza z 14-operator-r2 (sekcja K2) jest prawdziwa.
- Czasy CI (gh run view, tylko odczyt): run 53025429063 (A) i 53003866027 (B), oba success, branch rust-port-wip/civ3-claude-20261220. Wartości z tabeli K1 zgodne z przebiegami.
- gh api repos/maciejsieracki/The-Game/rulesets → []; gh api …/branches/main/protection → HTTP 403 "Resource not accessible by integration".
BLOKADY:
- Pkt 2 (wymagane statusy, ochrona gałęzi): nie da się zmierzyć z tego tokenu. Właściciel potwierdza listę checków przed READY_FOR_DEPLOY. Nowe joby do ewentualnego dopisania: linux-slow (rust-engine.yml:242), windows-slow (rust-engine.yml:293).
- Pkt 3 (K2c: pomiar czasu linux-slow/windows-slow i netto kosztu minut CI): wymaga push i przebiegu CI po osobnej autoryzacji właściciela; agenci nie pushują. Szacunki z 10-operator-r1 są jawnie oznaczone jako szacunki. Blokada przed READY_FOR_DEPLOY.
RUNDY: 2/10
NASTĘPNY KROK: Decyzja właściciela w sprawie wymaganych checków (pkt 2) i autoryzacja push z pomiarem CI (pkt 3). Dopiero potem READY_FOR_DEPLOY przez orkiestrator po integracji. Nie jest wymagana kolejna runda Operatora.
DEPLOY/PUSH: NIE WYKONANO

## Tabela kryteriów końca (K1 z dispatchu i dopisków rund)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: tabela czasów kroków z ostatnich przebiegów (Linux, Windows) | `gh run view 53025429063` i `53003866027` (read-only): All engine targets Linux 36,25 / 33,92 min, Windows 49,52 / 43,85; Slow engine targets Linux 14,1 / 14,12, Windows 17,68 / 15,7; wall Linux 59,6 / 57,1, Windows 81,0 / 73,1; zgodne z tabelą w 10-operator-r1 | spełnione |
| K2a: podział na joby, ten sam zbiór testów (lista celów przed i po) | grep poleceń cargo test/clippy/bench/build: baza 16 linii, HEAD 16 linii, `diff` pusty; slow-polecenia tylko w linux-slow/windows-slow, główne w linux/windows | spełnione (porównanie na poziomie linii poleceń; nie wyliczono listy celów `--all-targets` przez cargo metadata) |
| K2b: strażnik suite/mapy bramek zielony | `cargo test --locked --test suite_guard`: 36 passed, 0 failed; `rust-testy-po-lint.mjs` violations=0 | spełnione |
| K2c: oczekiwany czas ścienny z liczb | Szacunki z K1: Linux główny job ok. 59,6−14,1−0,05 ≈ 45 min; Windows główny ok. 81,0−17,7−0,1 ≈ 63 min (57–63 wg run B); linux-slow 25–30 min i windows-slow 30–35 min to szacunki | spełnione jako szacunek z liczb; pomiar niemożliwy (patrz niżej) |
| K3: actionlint | `actionlint .github/workflows/rust-engine.yml`: rc=0 | spełnione |
| K3: tools/*.test.mjs | `node --test tools/*.test.mjs`: 746 pass, 0 fail | spełnione |
| K3: rust-testy-po-lint | `node tools/rust-testy-po-lint.mjs`: violations=0 | spełnione |
| K3: suite_guard | `cargo test --locked --test suite_guard`: 36 passed | spełnione |
| K3: git diff --check | `git diff --check 61d616a9fb 783f715`: rc=0 | spełnione |

Kryteria niemierzalne przed push (wymienione osobno):
- K2c, pomiar rzeczywistego czasu linux-slow i windows-slow (w tym czasu buildu od zera): wymaga przebiegu CI po push. Zakaz dla agentów.
- Koszt minut CI (netto ok. +35–50 min równoważnych Linux na przebieg wg 10-operator-r1): wartość szacunkowa, do potwierdzenia pierwszym przebiegiem CI.
- Wymagane statusy (ochrona gałęzi): token nie widzi listy checków (rulesets [], protection 403). Wymaga odczytu przez właściciela.

## Orzeczenia per zarzut

1. Zarzut 1 (brak ustaleń do naprawy w kodzie): ODDAL. Potwierdzone: między 257fbb9cbd a 783f715 zmienia się tylko 16-obrona-r2.md; kod workflow i suite_guard są identyczne z rundą 1 po poprawce warunku Clippy. Brak wady do naprawy.
2. Zarzut 2 (wymagane statusy, linux-slow i windows-slow): DO DECYZJI CZŁOWIEKA. Zweryfikowane: rulesets [], protection HTTP 403. Nazwy jobów: rust-engine.yml:242 i :293. Decyzja właściciela przed READY_FOR_DEPLOY, nie poprawka kodu. Uwaga: istniejące joby linux i windows zachowały nazwy, więc ewentualne wymagane checki o tych nazwach nadal się wykonują.
3. Zarzut 3 (K2c, czas i koszt minut CI są szacunkami): DO DECYZJI CZŁOWIEKA (pomiar). Szacunki są jawnie oznaczone (10-operator-r1, linie 45, 50, 53, 68–69), a K2 wymaga „oczekiwanego czasu z liczb”, co jest spełnione. Pomiar wymaga push i autoryzacji właściciela; to blokada przed READY_FOR_DEPLOY, nie wada kodu.

## Uwagi

- Odpowiedź 2 w 16-obrona-r2 (pkt 2) mówi „PRZYJMUJĘ” dla zarzutu o warunku Clippy; weryfikacja potwierdza, że warunek wrócił do stanu bazy (rust-engine.yml:287 i :343). Zdanie w 10-operator-r1 jest po poprawce prawdziwe.
- Final Control czytał pliki 10, 12, 14 i 16 z gałęzi, bo odpowiedzi i tezy odwołują się do ich linii (np. 10-operator-r1 linie 45–69). Nie czytał innych plików katalogu raportów.
- Worktree /tmp/claude-0/s/978716030049/scratchpad/fc-CI-CZAS-SILNIKA-20261231-r2 został usunięty; katalog .target usunięty po bramce cargo.
- Raport zapisany w repo, nie commitowany, nie pushowany.
