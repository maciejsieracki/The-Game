STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-DYSK-20261223
GOAL: Istnieje skrypt w tools/, ktory bezpiecznie usuwa przestarzale binarki testowe z podanego katalogu target i nigdy nie rusza binarek w uzyciu ani najnowszych.
ZMIANY/COMMIT: Ocenany commit fc98f4e0e74b90c8e99dd91afad85db189cc17d8 (claude-wip/d5-harness-dysk). Baza f212debbe. Diff baza..HEAD: 6 plikow, wszystkie w allowliscie: tools/clean-test-binaries.sh (+297), tools/clean-test-binaries.test.sh (+493), runs/R-CLAUDE-D5-HARNESS-DYSK-20261223/{00-dispatch,10-operator-r1,12-obrona-r1,14-operator-r2}.md. Brak zmian w gra/, .github/, rust-port/, src-tauri/. Evaluator nic nie zmienil w kodzie i nic nie commitowal.
TESTY (wykonane w wlasnym worktree fc98f4e, usunietym na koncu):
- tools/clean-test-binaries.test.sh (uid 0): 79 ok, 0 FAIL, 0 SKIP, rc 0. T12, T12b, T12c wykonane (nie pominiete), T10d z prawdziwym cargo wykonany. Zgodne z raportem operatora r2.
- tools/clean-test-binaries.test.sh --mutations: 14 z 14 zabitych, rc 0 (w tym "dopasowanie cmdline tylko po fizycznej sciezce" zabita przez T12c).
- bash -n (oba pliki): OK. shellcheck (oba pliki): 0 uwag. git diff --check base..HEAD: czysto.
- K6 (przeze mnie, osobny crate k6crate z feature alt, dwa buildy `cargo test --no-run` i `--features alt` -> dwa hasze w deps; starsza binarka i .d postarzone o 2 dni): podglad: 2 kandydaci, 1068370 B (binarka 1068096 + .d 274). --delete: rc 0, "usunieto: 2 plikow, odzyskano 1068370 B"; du katalogu deps 2150350 -> 1081980 B (roznica zgodna z raportem). Ponowny podglad: 0 kandydatow. `cargo test` (domyslne features) rc 0: cargo sam odbudowal usunieta binarke i ja uruchomil; `cargo test --features alt` rc 0; brak "never executed".
- Konstrukcja K2 (build.rs w dwoch pakietach): build-script binaries leza w build/<pkg>-<hash>/, nie w deps, wiec skrypt ich nie rusza (poprawne).
- Sprawdzone rownoczesnie: T12c-scenariusz (proces root przez dowiazanie, --delete jako nobody) jest pokryty przez test i mutacje; nie powtarzalem go recznie.
BLOKADY:
- Nie ma blokady formalnej po stronie srodowiska; ustalenia ponizej sa wadami w zakresie tematu (defenseNeeded=true).
USTALENIA (plik:linia, oczekiwana poprawka):
1. [important, K1] tools/clean-test-binaries.sh:178 uzywa `grep -Fxq` (grep nie nalezy do coreutils/findutils), a :129 i :144 wymagaja `flock` (util-linux). K1 z dispatchu wymaga "bash, bez zaleznosci poza coreutils/findutils". Raport operatora r2 tej rozbieznosci nie wykazuje. Oczekiwana poprawka: (a) zastapic linie 178 testem bashowym, np. `case $'\n'"$inuse" in *$'\n'"$id"$'\n'*) return 0 ;; esac; return 1` (zachowujac fail-closed przy stat, linia 177); (b) flock: albo jawnie udokumentowac jako wyjatek od K1 (naglowek, --help, raport) i zebrac akceptacje wlasciciela, albo oznaczyc DECISION_REQUIRED, bo bez flock nie ma wykrywania blokad cargo (K3); zamiany flock na inny mechanizm nie ma w dispatchu.
2. [nit, K2 podglad] tools/clean-test-binaries.sh:263 liczy plik .d tylko gdy csz > 0, a :258-261 oraz :287-291 pokazuja i usuwaja .d takze o rozmiarze 0. Repro (zz-0123456789abcdef + pusty .d, starszy 3 dni): podglad "kandydaci: 1 plikow, 4 B" i rc 0, --delete "usunieto: 2 plikow, odzyskano 4 B". Oczekiwana poprawka: liczyc .d na podstawie istnienia (`-f` i nie `-L`, np. flaga hasd=1 ustawiana w :258), a nie rozmiaru; wtedy podglad i --delete zgadzaja sie co do liczby plikow.
NASTEPNY KROK: Obrona R2: naprawa ustalen 1-2 w tools/clean-test-binaries.sh (ta sama allowlista, ten sam ID i galaz), ponowne test + --mutations + shellcheck + bash -n + git diff --check; decyzja wlasciciela co do flock (wyjatek od K1 albo DECISION_REQUIRED). Potem Evaluator r3 w nowym worktree i Final Control. Integracja wylacznie przez orkiestratora po Final Control.
RUNDY: 2/5 (ocena Evaluatora r2; limit 5, zuzycie: 2)
DEPLOY/PUSH: NIE WYKONANO
