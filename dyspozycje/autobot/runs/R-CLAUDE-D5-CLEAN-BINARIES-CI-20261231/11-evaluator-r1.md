STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CLEAN-BINARIES-CI-20261231
GOAL: Naprawić czerwony krok "Test clean-test-binaries.sh (as root)" w jobie "Tools tests" bez wyłączania i osłabiania testów (ocena commita 9b2d4a3763a52e3bc67f961e88110c7f5824fa97).
ZMIANY/COMMIT: Ocena względem bazy 99b3709d27. Diff: 3 pliki kodu, zgodne z allowlistą: tools/clean-test-binaries.test.sh (+24/-8 netto: FIFO, mkhold/start_hold zamiast cp /bin/sleep, 4 miejsca zamienione), .github/workflows/tools-testy.yml (krok testu: sudo env z HOME, CARGO_HOME, RUSTUP_HOME zamiast sudo -E; komentarz zaktualizowany). Plus katalog runu (00-dispatch.md, 10-operator-r1.md). Brak zmian w gra/, brak zmian w tools/*.test.mjs (wszystkie 22 śledzone pliki zielone bez modyfikacji). git diff --check: OK. Worktree ewaluatora usunięty, bez zmian.
TESTY (wykonane sam, świeży worktree --detach 9b2d4a3763, root, Ubuntu 24.04, sudo 1.9.15p5, GNU sleep 9.4):
- clean-test-binaries.test.sh jako root: 85 ok, 0 FAIL, 0 SKIP, rc=0, 14,1 s wall (user 8,5 s, sys 2,6 s). Po teście brak procesów held (ps: 0).
- --mutations: zabitych 15 z 15, rc=0, 4 min 8 s wall (user 2 min 8 s, sys 33 s). Brak procesów held po teście.
- node --test dla 22 śledzonych plików tools/*.test.mjs (git ls-files): 22 z 22 rc=0, 0 niezielonych.
- actionlint .github/workflows/tools-testy.yml: rc=0. shellcheck tools/clean-test-binaries.test.sh: rc=0. bash -n: OK.
- Przekazanie env przez sudo (ta sama linia co w workflow, sudo 1.9.15p5): HOME=/root, CARGO_HOME=/root/.cargo, RUSTUP_HOME=/root/.rustup, cargo 1.97.0 dostępny. Zweryfikowane.
- Brak katalogu .target w worktree (nie użyłem CARGO_TARGET_DIR, test tworzy własne katalogi w mktemp; nic nie zostało w repo).
KRYTERIA:
- K1 (przyczyny potwierdzone odtworzeniem): CZĘŚCIOWO. Przyczyna sudo/-E: potwierdzona przez sudo 1.9.15p5 z env (nie sudo-rs). Przyczyna multicall: odtworzona tylko symulacją (scratchpad/d5/mc.c, applet z argv[0], "unknown applet") — nie na uutils. Na tej maszynie /bin/sleep to GNU, więc nie da się zobaczyć czerwieni bezpośrednio. Co do poprawki: sprawdziłem, że kopia bash pod nazwą held-... żyje, że /proc/PID/exe wskazuje kopię (asercje "w uzyciu" i "proces held nadal zyje" przechodzą), i że nie osłabiono żadnej asercji (diff testu zmienia tylko tworzenie procesu trzymającego).
- K2 (root 0 FAIL, 0 SKIP; --mutations wszystkie zabite): SPEŁNIONE (85/0/0; 15/15).
- K3 (tools/*.test.mjs zielone, actionlint, shellcheck, git diff --check): SPEŁNIONE (22/22; rc=0; rc=0; OK).
- K4 (opis, czego bez runnera 26.04 nie zmierzono): SPEŁNIONE w raporcie operatora; potwierdzam, że nie zmierzono na uutils ani sudo-rs.
BLOKADY: Brak blokad po stronie ewaluacji. Ograniczenie znane (K4): czerwone CI na Ubuntu 26.04 nie zostało odtworzone; zielony wynik wymaga push i reruna, których nie wykonuję.
NOTATKI (nie wady zakresu):
1. Poprawka sudo zastępuje -E przekazaniem trzech zmiennych. Inne zmienne, które przed zmianą przechodziły przez sudo -E (np. RUSTUP_TOOLCHAIN, RUSTFLAGS, CARGO_TARGET_DIR, jeśli są ustawione w runnerze), teraz nie dochodzą do testu jako root. Test przeszedł tutaj bez nich, ale na runnerze środowisko może różnić się od sandboxa. Do potwierdzenia na reruncie CI.
2. Komentarz w workflow (linie ~149-155) nadal podaje czasy kroku sprzed zmiany (23,5 / 24,0 / 16,3 s). Pomiar tej rundy: 14,1 s i 17,2 s (operator). Nit dokumentacyjny, bez wpływu na bramki.
3. Trailer Co-Authored-By w commicie to Claude Haiku 5.5, zgodnie z regułami sesji, a nie linia z dispatchu. Nie jest to wada zakresu.
RUNDY: 1/10 (PASS-WITH-NOTES; brak wad do naprawy w zakresie tematu, Obrona nie jest potrzebna).
NASTĘPNY KROK: Final Control (haiku/medium) na podstawie tego raportu i raportu operatora; integracja i push tylko po READY_FOR_DEPLOY i osobnej autoryzacji właściciela.
DEPLOY/PUSH: NIE WYKONANO
