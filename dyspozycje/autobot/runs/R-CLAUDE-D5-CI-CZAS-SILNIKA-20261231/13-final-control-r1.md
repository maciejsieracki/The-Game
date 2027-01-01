STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CZAS-SILNIKA-20261231
GOAL: Poz. 164: czas joba Rust engine. Rozbicie na kroki (gh api, tylko odczyt) i podział na równoległe części bez pomijania testów.
ZMIANY/COMMIT: Final Control nie zmienia kodu i nie commituje. Stan badany: 31f9705eafa1b7c69e8b327da3c5174a48dc3061 (claude-wip/d5-czas). Zakres względem bazy 61d616a9fb (merge-base zgodny): .github/workflows/rust-engine.yml, rust-port/engine/tests/suite_guard.rs, tools/ci-persist-credentials.mjs, katalog runu (00/10/12). Wszystko mieści się w allowliście. Brak zmian w gra/. Plik 11-evaluator-r1.md jest nieścigniony (poza zakresem). Ten raport jest jedynym nowym plikiem tej rundy.
TESTY:

Tabela kryteriów końca (dispatch K1-K3):

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: tabela czasów kroków z ostatnich przebiegów (Linux, Windows) | `gh run view 53025429063 --repo maciejsieracki/The-Game --json jobs`. Job Linux 59,6 min, job Windows 81,0 min. Kroki Linux/Windows: All engine targets 36,2/49,5; Slow engine targets 14,1/17,7; Clippy 1,3/1,7; Clippy (slow) 0,05/0,1; Benchmark 2,8/4,7; Public parity 2,9/5,4. Wszystkie wartości zgodne z tabelą w 10-operator-r1.md (przebieg A). | spełnione dla przebiegu A |
| K1 (część): przebieg B | Przebieg B (53003866027) nie był ponownie zmierzony przez Final Control. Operator podał jego wartości (Linux 57,1, Windows 73,0 min), bez weryfikacji. | nie zmierzono (wymienione osobno) |
| K2a: zbiór celów bez zmian (lista poleceń cargo przed/po) | `git show 61d616a9fb:.github/workflows/rust-engine.yml` i `git show HEAD:...`, grep `run: cargo (test\|clippy\|bench)`, sort, uniq -c. Multiset linii poleceń identyczny (9 unikalnych poleceń; m.in. `cargo test --locked --test suite_slow --test p6_d4_relief_seeds --no-fail-fast` x2, `cargo clippy --locked --test suite_slow --test p6_d4_relief_seeds -- -D warnings` x2, `cargo clippy --locked --all-targets -- -D warnings` x2, `cargo test --locked --all-targets --no-fail-fast` x2). | spełnione |
| K2b: strażnik suite/mapy bramek zielony | `cargo test --locked --test suite_guard` (CARGO_TARGET_DIR prywatny, CARGO_INCREMENTAL=0) → `test result: ok. 36 passed; 0 failed`, rc=0. | spełnione |
| K2c: oczekiwany czas ścienny z liczb | Liczby (linux-slow 25-30 min, windows-slow 30-35 min, wall ok. 45 / 57-63 min) są szacunkami operatora. Wymagają pomiaru na przebiegu CI po push; przed pushem nie da się ich zmierzyć. | nie da się zmierzyć (osobno) |
| K3a: actionlint | `actionlint .github/workflows/rust-engine.yml` → rc=0, bez komunikatów. | spełnione |
| K3b: tools/*.test.mjs | `node --test tools/*.test.mjs` → tests 746, pass 746, fail 0. | spełnione |
| K3c: rust-testy-po-lint | `node tools/rust-testy-po-lint.mjs` → jobs=34 test-steps-after-lint=10 violations=0, rc=0. | spełnione |
| K3d: suite_guard | patrz K2b. | spełnione |
| K3e: git diff --check | `git diff --check 61d616a9fb..31f9705` → rc=0. | spełnione |
| Koszt minut CI (opisać) | Opis jest w 10-operator-r1.md (netto ok. +35-50 min równoważnych Linux na przebieg). Są to szacunki operatora, nieweryfikowalne przed pierwszym przebiegiem CI po push. | opisane, liczby niezmierzone (osobno) |

Kryteria nieweryfikowalne przed pushem, wymienione osobno: K2c (czas ścienny nowych jobów), koszt minut CI (liczby), przebieg B z K1. Powód: wymagają przebiegu CI po push, którego ta runda nie wykonuje.

Zweryfikowane tezy zarzutów:
- Zarzut 1: nazwy nowych jobów potwierdzone w pliku: `linux-slow` (rust-engine.yml:242), `windows-slow` (rust-engine.yml:293). Nazwy jobów macierzystych (`linux`, `windows`) pozostały bez zmian. Nie mam dostępu do ustawień repo (branch protection / rulesets), więc nie rozstrzygam listy wymaganych checków.
- Zarzut 2: w bieżącym pliku workflow warunek kroku „Clippy (slow targets)” w jobach linux-slow i windows-slow to `if: success() || failure()` (rust-engine.yml:287 i :343). Jest to to samo, co w bazie 61d616a9fb i w diffie względem bazy; zmiana z 60d3145b19 została cofnięta przez 31f9705. Sama zmiana w workflow jest więc poprawna.
- Zarzut 2, teza raportu: w 10-operator-r1.md, sekcja K2, zdanie „Warunki bez zmian” ma nawias: „(ten sam warunek w Clippy slow, zamiast dawnego `success() || failure()`, bo job ma teraz własny krok rust)”. Ten nawias opisuje warunek `(success() || failure()) && steps.rust.outcome == 'success'` jako obecny w Clippy slow. Na HEAD to nieprawda. Raport nie został poprawiony po obronie, a obrona sama uznała ten wpis za nieaktualny, nie usuwając go. Teza raportu jest fałszywa.
- Obrona 12-obrona-r1.md, odpowiedź 2: linie 287 i 343 potwierdzone, actionlint i lint potwierdzone. Obrona twierdzi, że zdanie „Warunki bez zmian” jest po poprawce prawdziwe. Dla kroku Slow engine targets i Clippy (slow) zdanie jest prawdziwe, ale nawias w 10-operator-r1.md nadal opisuje warunek, którego nie ma.

BLOKADY:
- Zarzut 1 (wymagane statusy): nierozstrzygnięty kodem. Właściciel lub orkiestrator musi sprawdzić listę wymaganych checków repo i dopisać `linux-slow` oraz `windows-slow`, albo zapisać to jako blokadę przed READY_FOR_DEPLOY. Bez tego czerwony suite_slow lub p6_d4_relief_seeds może nie blokować merge.
- Zarzut 2: blokada raportu (fałszywa teza w 10-operator-r1.md, sekcja K2). Naprawialne w jednej rundzie.
- K2c i koszt minut CI: niezmierzalne przed pushem (patrz tabela).

ZARZUTY (orzeczenia):
1. DO DECYZJI CZŁOWIEKA. Kod nie rozstrzyga listy wymaganych checków. Nie sprawdzano ustawień repo, bo są poza dostępem agenta.
2. NAPRAW. Zmiana w workflow jest poprawna, ale fałszywe zdanie w raporcie operatora trzeba poprawić: 10-operator-r1.md, sekcja K2, zdanie „Warunki bez zmian” i jego nawias. Wpisać, że warunek Clippy (slow targets) jest taki sam jak w bazie (`if: success() || failure()`), bez wzmianki o zmianie. Alternatywnie usunąć nawias. Nie zmieniać workflow.

WERDYKT: FAIL. Powód: fałszywa teza w raporcie (zarzut 2). Kod i pozostałe bramki są zielone. Zarzut 1 wymaga decyzji człowieka, ale nie blokuje tej rundy.

RUNDY: 1/10
NASTĘPNY KROK: Operator, runda 2 (ten sam ID, ta sama gałąź claude-wip/d5-czas): poprawić 10-operator-r1.md, sekcja K2 (zarzut 2), bez zmian w workflow. Potem Evaluator i Final Control. Zarzut 1 zanieść do właściciela przed READY_FOR_DEPLOY.
DEPLOY/PUSH: NIE WYKONANO
