STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-DYSK-20261223
GOAL: Istnieje skrypt w tools/, ktory bezpiecznie usuwa przestarzale binarki testowe z podanego katalogu target i nigdy nie rusza binarek w uzyciu ani najnowszych.
RUNDY: 1/5 (ostatni werdykt: FAIL, decyzja: powrot do Operatora z tym samym ID)

ZMIANY/COMMIT:
- Ocenione: 49d5ea9654f59aee4669c6c1ee89edb9c2d30f46 (claude-wip/d5-harness-dysk), baza f212debbe08d1492058f1038894b4a5455af9e79.
- Zakres diffu (git diff --name-only, 4 pliki, +623/-0): tools/clean-test-binaries.sh (+239), tools/clean-test-binaries.test.sh (+286), runs/R-CLAUDE-D5-HARNESS-DYSK-20261223/00-dispatch.md (+44, commit ce3dc74d6), runs/R-CLAUDE-D5-HARNESS-DYSK-20261223/10-operator-r1.md (+54).
- Zakres = allowlista (tools/ + katalog runs/ tematu). Brak zmian w gra/, .github/, rust-port/, src-tauri/. git diff --check f212debbe..HEAD: czysto. Trailery commita zgodne z regula sesji (Haiku 5.5).
- Evaluator nic nie zmienil w repo ani w gałęzi. Worktree ewaluacji usuniety.

TESTY (wlasny worktree na 49d5ea9, scratchpad/eval-D5-HARNESS-DYSK-20261223-r1, usuniety):
- bash -n tools/clean-test-binaries.sh oraz .test.sh: OK.
- shellcheck (oba pliki): 0 uwag, rc 0.
- tools/clean-test-binaries.test.sh: 50 ok, 0 FAIL, rc 0 (zgodne z raportem Operatora).
- tools/clean-test-binaries.test.sh --mutations: 9 z 9 zabitych (zgodne z raportem).
- K6 niezaleznie (crate k6crate w scratchpad, prywatny CARGO_TARGET_DIR, CARGO_INCREMENTAL=0; dwa buildy: cargo test i cargo test --features alt; starsza binarka postarzona touch -2 dni): podglad 2 kandydatow (binarka + .d, 1068172 B); --delete: usunieto 2 pliki, odzyskano 1068172 B, rc 0; kolejne cargo test (domyslne i alt): rc 0, 1 passed, brak "never executed"; cargo odbudowal usunieta binarke. K6 SPELNIONE.
- TEST KRYTYCZNY K3 (live build) - ZAWIEDZIONY, patrz ustalenie 1: w trakcie prawdziwego `cargo build` (cargo 1.97.0, build.rs z sleep 120 s) skrypt z --delete usunal stara binarke (stale-0123456789abcdef + .d, 4 B) i zakonczyl sie rc 0. Pomiar /proc/locks w trakcie buildu: cargo trzyma SHARED (READ) na .cargo-lock, EXCLUSIVE (WRITE) na .cargo-build-lock i .cargo-artifact-lock. Check blokady w skrypcie (flock -s -n) przechodzi, bo shared nie koliduje z shared. Dla porownania flock -x -n na .cargo-lock w trakcie buildu: ZABLOKOWANY (wlasciwy test).
- Procesy testowe i probe zakonczone (brak pozostalych procesow). Katalogi probe (k6, lock-probe, targety) usuniete.

MAPOWANIE K1-K7:
- K1 OK: brak domyslnej wartosci katalogu, is_cargo_target wymaga CACHEDIR.TAG i .rustc_info.json, odrzucenie kodem 1 (testy T2, T3).
- K2 OK: domyslnie podglad, usuwanie tylko z --delete; grupowanie po nazwie crate, --keep N; .d usuwany razem z binarka; rlib/rmeta/so/fingerprinty nie sa brane pod uwage (regex ^[^.]...-[0-9a-f]{16}$ + -perm u+x w deps).
- K3 NIESPELNIONE: pomijanie binarek w uzyciu i mlodych dziala dla procesow czytelnych (test z prawdziwym procesem), ale blokada .cargo-lock nie dziala przy prawdziwym buildzie (ustalenie 1). Ustalenie 2 (ukryte bledy readlink) dotyczy tego samego kryterium.
- K4 OK: find -P, pliki-dowiazania i katalogi deps przez symlink nie sa tykane (testy T6).
- K5 OK: 50 przypadkow, uruchamia prawdziwy skrypt; mutacje 9/9 (wymagane >= 3). Uwaga: test blokady (T10) uzywa flock -x, a nie trybu, jakim faktycznie trzyma blokade cargo, wiec nie wykrywa ustalenia 1.
- K6 OK (patrz TESTY).
- K7 OK: --help z przykladami; bash -n i shellcheck bez bledow.

Zalozenie Operatora (BLOKADY pkt 1) o .cargo-lock: ZWERYFIKOWANE NEGATYWNIE na zywym buildzie cargo 1.97.0 (patrz ustalenie 1).

BLOKADY:
1. Ustalenie 1 (K3, wada w zakresie tematu): blokada .cargo-lock nie chroni przed usuwaniem w trakcie buildu. Konkretnie tools/clean-test-binaries.sh:113-121, funkcja check_locks, uzywa `flock -s -n "$lock" -c true`. Cargo trzyma shared lock na .cargo-lock, wiec shared probe zawsze przechodzi. Zmierzone: live build, stara binarka usunieta, rc 0.
2. Ustalenie 2 (K3/GOAL, ukryte pominiecie): tools/clean-test-binaries.sh:124-128, snapshot_inuse, `readlink "$p/exe" 2>/dev/null || true`. Blad EACCES (proces innego uzytkownika lub root, gdy skrypt dziala bez uprawnien ptrace) jest po cichu traktowany jak brak procesu. Binarka uruchomiona przez taki proces nie trafia do [w uzyciu] i moze zostac usunieta. Operator nie wymienil tego w BLOKADY 1-7. Ta sandboxa ma 82 wpisy /proc bez exe, ale wszystkie to watki jadra (pusty cmdline), wiec tutaj nie odtworzono przypadku miedzyuzytkownikowego; to wada kodu, nie zmierzony skutek.
3. Ograniczenie zgloszone (nie blokuje): okno wyscigu miedzy kontrola a rm; pozycja 2 Operatora.

NASTEPNY KROK: powrot do Operatora (ten sam ID, runda 2/5) z poprawkami:
1. tools/clean-test-binaries.sh:113-121 (check_locks): zmienic na `flock -x -n "$lock" -c true` dla .cargo-lock i dodatkowo sprawdzic exclusive na .cargo-build-lock oraz .cargo-artifact-lock (w profilach, glebokosc <= 3). Zamiast `exit 2` przy zajetym locku pozostaje bez zmian. Dodac do testu T10 odtworzenie trybu cargo: shared na .cargo-lock + exclusive na .cargo-build-lock, a nie tylko flock -x na .cargo-lock; dodac test z PRAWDZIWYM cargo build (build.rs ze sleep), ktory musi dac kod 2 i nic nie usunac. Dodac mutacje "check_locks z -s" do --mutations (musi czerwienic test).
2. tools/clean-test-binaries.sh:124-128 (snapshot_inuse): rozrozniac ENOENT (watek jadra: pusty /proc/PID/cmdline) od bledu odczytu. Przy nieczytelnym exe procesu z niepustym cmdline: zakonczyc z kodem 2 bez usuwania (fail-closed) albo wyraznie zglosic w komunikacie i nie usuwac. Dopisac do BLOKADY/--help, jesli zostaje ograniczenie. Dodac test lub udokumentowac, ze nie da sie go wykonac w srodowisku.
3. (nit) tools/clean-test-binaries.sh:174 `in_use "$f"` porownuje sciezke deps z /proc/PID/exe. Binarka uruchomiona przez dowiazanie twarde target/<profil>/<nazwa> (ten sam inode) nie jest wykryta. Poprawka: porownanie (st_dev, st_ino) albo zapis tej granicy w --help. Wplyw ograniczony (unlink nie zabija dzialajacego procesu w Linuksie).
4. Po poprawkach: ponowic K5 (test + --mutations), K6 (ponownie), oraz live-build test z pkt 1 w wlasnym worktree i Evaluator R2.

DEPLOY/PUSH: NIE WYKONANO
