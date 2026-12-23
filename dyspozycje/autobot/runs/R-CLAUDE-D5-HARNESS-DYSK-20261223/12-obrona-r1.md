STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-DYSK-20261223
GOAL: Istnieje skrypt w tools/, ktory bezpiecznie usuwa przestarzale binarki testowe z podanego katalogu target i nigdy nie rusza binarek w uzyciu ani najnowszych.
ZMIANY/COMMIT: Gałąź claude-wip/d5-harness-dysk, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-harness-dysk, baza 49d5ea965. Zmienione tylko pliki allowlisty: tools/clean-test-binaries.sh (291 linii), tools/clean-test-binaries.test.sh (435 linii), runs/R-CLAUDE-D5-HARNESS-DYSK-20261223/12-obrona-r1.md. Commit: patrz pole commit wyniku (SHA końcowego commita). Brak zmian w gra/, .github/, rust-port/, src-tauri/. Plik 11-evaluator-r1.md pozostaje nieśledzony (nie jest moją zmianą).

ODPOWIEDZI NA ZARZUTY EVALUATORA R1:

1. PRZYJMUJĘ — check_locks (tools/clean-test-binaries.sh:138) używa teraz `flock -x -n` i sprawdza .cargo-lock, .cargo-build-lock oraz .cargo-artifact-lock (linia 142, find -P, maxdepth 3). Dowód na żywym buildzie cargo 1.97.0 (build.rs śpi, cargo trzyma blokady): stara wersja z 49d5ea965 zwróciła rc 0 i usunęła 2 pliki (6 B); nowa wersja zwróciła rc 2 z komunikatem „KOMPILACJA W TOKU ... zablokowany .../debug/.cargo-artifact-lock - nic nie usunięto” i nic nie usunęła. Testy: T10a (wyłączna blokada .cargo-lock), T10b (wspólna blokada .cargo-lock, jak cargo), T10c (.cargo-build-lock), T10d (prawdziwy cargo build w toku → rc 2, stara binarka nietknięta). Mutacja „probe -s” (linia 32 w testach) jest zabita. Mutacja „pomija .cargo-build-lock” też zabita.

2. PRZYJMUJĘ — snapshot_inuse (tools/clean-test-binaries.sh:152-163) nie używa już `|| true`. Rozróżnienie: stat -L na /proc/PID/exe; gdy się nie udaje, czytany jest cmdline. Pusty cmdline (wątek jądra, proces zakończony) jest pomijany. Niepusty cmdline przy nieczytelnym exe (EACCES) zwiększa licznik unreadable tylko wtedy, gdy cmdline zawiera katalog target (linia 161, `*"$root"*`). Wtedy refresh_inuse (linie 175-184) dla podglądu wypisuje UWAGA, a dla --delete kończy się kodem 3 z komunikatem „NIE USUNIETO” (linie 179-180), zanim cokolwiek zostanie usunięte; sprawdzenie wywoływane jest też przed ponowną kontrolą. Dowód: T12 uruchomione jako nobody (proces held-cccc należy do roota): podgląd rc 0 + UWAGA, --delete rc 3 + NIE USUNIETO, stara foo-0123 nietknięta, drzewo bez zmian (wszystkie PASS). Zakres: nieczytelny proces, którego cmdline nie wskazuje na target, jest ignorowany. Bez tego --delete nie działa na tym hoście, bo PID 1 (/process_api) ma nieczytelne exe nawet dla roota. Dowód: T12b (nieczytelny root-proces spoza targetu nie blokuje, rc 0, stara foo-0123 usunięta, PASS). Ograniczenie jest opisane w --help (linie 52-60) i w BLOKADACH poniżej. Przy okazji naprawiony błąd, który nie był w zarzucie: `[ -s "$p/cmdline" ]` zawsze daje fałsz, bo pliki w /proc raportują rozmiar 0. Test T12 wykrył to przed commitem. Kod wyjścia 3 jest nowy i opisany w nagłówku, w --help i w testach (T1).

3. PRZYJMUJĘ — in_use (tools/clean-test-binaries.sh:169-173) porównuje pary (urządzenie, inode): stat -c '%d:%i' kandydata względem wierszy stat -L -c '%d:%i' /proc/PID/exe. Dowód: T11 — `ln` dowiązania twardego do uruchomionego held-cccc pod inną nazwą (hl-1212121212121212, stara) → plik zostaje, raport zawiera „[w uzyciu] ... hl-1212121212121212” (PASS). Mutacja „porównuje ścieżkę zamiast inode” (linia 34 w testach) jest zabita.

4. PRZYJMUJĘ — ponowione bramki po poprawkach, w worktree claude-wip/d5-harness-dysk:
- tools/clean-test-binaries.test.sh: 71 ok, 0 FAIL, 0 SKIP, rc 0 (real 6,0 s, user 3,1 s, sys 0,75 s).
- tools/clean-test-binaries.test.sh --mutations: 13 z 13 zabitych (real 3 min 16 s, user 1 min 23 s). Mutacje dotyczą: filtra w użyciu, kolejności, walidacji, --delete, find -L, progu wieku, blokady .cargo-lock, pliku .d, keep, probe -s, .cargo-build-lock, porównania ścieżki i nieczytelnego exe.
- K6 (prawdziwy crate k6crate, dwa buildy testów z różnym haszem: `cargo test` i `cargo test --features alt`; starsza binarka i .d postarzone o 2 dni, CARGO_TARGET_DIR prywatny w scratchpadzie, CARGO_INCREMENTAL=0): podgląd 2 kandydatów; --delete rc 0, usunięto 2 pliki, odzyskano 1068114 B (binarka 1067896 B + .d 218 B). Potem `cargo test` rc 0 (1 passed), `cargo test --features alt` rc 0 (1 passed). Brak „never executed”. Cargo sam odbudował usuniętą binarkę. Katalog docelowy usunięty.
- Live build (punkt 1), te same binarki i ten sam stan: oryginał 49d5ea965 → rc 0, usunięto 2 pliki; nowa wersja → rc 2, nic nie usunięto. Katalog docelowy usunięty.
- bash -n i shellcheck na obu plikach: 0 uwag. git diff --check: czysto.
- Procesy testowe i katalogi tymczasowe zakończone/usunięte.

BLOKADY:
1. Nieczytelne exe procesu, którego cmdline nie wskazuje na katalog target, jest ignorowane (heurystyka). Proces uruchomiony ze ścieżką względną albo ze zmienionym argv nie zostanie wykryty jako trzymający binarkę. Konsekwencja zapisana w --help. To jest wybór projektowy między zasadą fail-closed dla wszystkich nieczytelnych procesów (wtedy --delete nie działa na tym hoście, bo PID 1 jest nieczytelny nawet dla roota) a tą wąską regułą. Wybrałem wąską regułę. Evaluator może ją ocenić.
2. Okno wyścigu między ponowną kontrolą a rm pozostaje (pozycja 3 Operatora). Build, który wystartuje w tej chwili, nie zostanie wykryty. Nie blokuje, zgodnie z oceną Evaluatora.
3. Kod wyjścia 3 jest nowy. Nagłówek, --help i testy są zsynchronizowane.
4. Trailery commita: zastosowałem Co-Authored-By: Claude Haiku 5.5 oraz Claude-Session zgodnie z atrybucją sesji, a nie literalnie linię z dispatchu („Claude <noreply@anthropic.com>”). Jeśli orkiestrator wymaga literalnej linii z dispatchu, trzeba ją zmienić.

RUNDY: 2/5 (obrona po werdykcie Evaluatora R1; ten sam TEMAT i ten sam ID).

NASTĘPNY KROK: Evaluator R2 z ponowionymi bramkami (K5 test + --mutations, K6, live build) w swoim worktree. Potem Final Control. Bez integracji przez Obronę.

DEPLOY/PUSH: NIE WYKONANO
