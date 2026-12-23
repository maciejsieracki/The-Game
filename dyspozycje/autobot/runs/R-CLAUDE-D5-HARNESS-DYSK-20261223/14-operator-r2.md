STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-DYSK-20261223
GOAL: Istnieje skrypt w tools/, ktory bezpiecznie usuwa przestarzale binarki testowe z podanego katalogu target i nigdy nie rusza binarek w uzyciu ani najnowszych.
RUNDY: 2/5

ZMIANY/COMMIT:
- Runda 2 naprawia ustalenia Final Control 1-3 z rundy 1. Allowlista: tools/clean-test-binaries.sh, tools/clean-test-binaries.test.sh, katalog runs/ tematu (ten raport). Poza allowlista nic nie zmieniono: gra/, .github/, rust-port/, src-tauri/ nietkniete. Bez push, merge, PR, deployu, uruchomienia natywnej aplikacji Tauri.
- Commit kodu: 246389b0e (tools/clean-test-binaries.sh, tools/clean-test-binaries.test.sh). Commit tego raportu jest kolejnym, ostatnim commitem na galezi claude-wip/d5-harness-dysk; jego pelny SHA jest w polu commit wyniku.
- Ustalenie 1 (dowiazanie symboliczne, wykonanie): snapshot_inuse dopasowuje cmdline procesu z nieczytelnym exe do $root (sciezka fizyczna, cd -P ... pwd -P) i do nowej zmiennej $logical (cd -- "$target" && pwd, bez -P). Naglowek, komentarze i sekcja "Ograniczenia" w --help zaktualizowane. Ograniczenie zapisane jawnie (patrz BLOKADY 1).
- Ustalenie 2 (test T12c): nowy test po T12b. Uruchomienie jako nobody (setpriv), proces root trzymajacy held-cccc przez dowiazanie <LNK>, --delete wywolany przez to samo dowiazanie. Oczekiwane: kod 3, komunikat NIE USUNIETO, held-cccc i stara foo-0123 nietkniete, proces zyje, drzewo bez zmian. Pliki fixture sa wlasnoscia nobody, wiec gdyby skrypt nie wykryl procesu, usuniecie by sie udalo (kontrola skutku). Dodana mutacja "dopasowanie cmdline tylko po fizycznej sciezce" (sed na linii case w snapshot_inuse), ktora czerwieni T12c (5 FAIL).
- Ustalenie 3 (sprzatanie cargo w tescie, nit): stop_cargo nie uzywa juz pkill przed zabiciem cargo. Najpierw SIGKILL cargo (nie moze zaspawnowac kolejnych procesow), potem petla do 5 s: pkill -KILL -f po wzorcach CARGO_PATS ("$ROOT/debug/build/" i "$LIVE/"). Zwraca 1, gdy zostal zywy proces pasujacy do wzorca, wtedy check w T10d daje FAIL. Przyczyna poprzedniego osieroconego build-script: pkill wykonywal sie przed zabiciem cargo, a cargo w tym oknie mogl zaspawnowac build-script-build, ktory po zabiciu cargo przechodzil pod PID 1. T10d sprawdza teraz najpierw, ze build-script-build wystartowal (check), potem uruchamia --delete. Launch cargo to "( cd -- \"$LIVE\" || exit 1; exec env ... cargo build ) &", wiec $! jest PID cargo.
- Dodatkowe drobne zmiany (poza lista FC, wykryte podczas K6 na zywym targecie): (a) tr '\0' ' ' <"$p/cmdline" 2>/dev/null zmienione na tr ... 2>/dev/null <"$p/cmdline" — przy procesie znikajacym w trakcie skanu bash wypisywal "No such file" na stderr, bo przekierowanie wejscia bylo oceniane przed 2>/dev/null; zmiana tylko stderr. (b) zmienna petli bez uzycia w stop_cargo (SC2034 z shellchecka) zmieniona na "_".
- Commit konwencja: trailery wg reguly atrybucji tej sesji (Co-Authored-By: Claude Haiku 5.5, Claude-Session), a nie dosłowny "Claude <noreply@anthropic.com>" z zlecenia; ta sama decyzja co w rundzie 1.
- Plik dyspozycje/autobot/runs/.../11-evaluator-r1.md (nieśledzony, artefakt Evaluatora r1) NIE zostal dodany do commita.

TESTY:
- tools/clean-test-binaries.test.sh (po poprawkach): 79 ok, 0 FAIL, 0 SKIP, rc 0. Poprzednio 71 ok. Testy uruchomione jako root (uid 0), wiec T12, T12b i T12c nie zostaly pominiete. T10d: prawdziwy cargo build, build-script-build wystartowal, --delete zwrocil kod 2, stara binarka nietknieta, po sprzataniu brak procesow grupy (pgrep: none).
- Sabotaz sprzatania T10d: pkill -KILL -f w stop_cargo zastapiony przez true. Wynik: check "po zakonczeniu nie zostal zaden proces grupy cargo" daje FAIL (78 ok, 1 FAIL), czyli sprawdzenie osieroconego procesu jest czule. Pozostalosc po sabotazu usunieta recznie.
- tools/clean-test-binaries.test.sh --mutations: 14 z 14 zabitych, rc 0 (13 starych mutacji + nowa "dopasowanie cmdline tylko po fizycznej sciezce"). Brak pozostalych procesow testowych po przebiegu.
- Repro ustalenia 1 PRZED poprawka (prawdziwy proces root, held-cccc uruchomiony przez dowiazanie, setpriv nobody, --delete <dowiazanie>): "usunieto: 1 plikow, odzyskano 35336 B", rc 0, held-cccc usunieta, proces zyje. Ten sam scenariusz PO poprawce: "NIE USUNIETO: 1 proces(ow) ... (kod 3)", rc 3, held-cccc i held-dddd na miejscu, proces zyje.
- bash -n (oba pliki): OK. shellcheck (oba pliki): 0 uwag. git diff --check: OK.
- K6 na prawdziwym crate (k6crate, bez zaleznosci, feature alt; CARGO_TARGET_DIR w worktree, CARGO_INCREMENTAL=0, CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0): build 1 = cargo test (domyslne features) -> k6crate-b08628af1015a9d8 (1068144 B + .d 243 B); build 2 = cargo test --features alt -> k6crate-2a446d4002e9ea1e. Starsza binarka (build 1) oznaczona touch -d "2 days ago" (wiek sztuczny, jak w rundzie 1, bo buildy trwaly sekundy). Podglad: 2 kandydaci, 1068387 B. --delete: "usunieto: 2 plikow, odzyskano 1068387 B", rc 0. du -cb katalogu deps: 2136758 -> 1068371 B (roznica 1068387 zgadza sie z raportem skryptu). Ponowny podglad: 0 kandydatow. cargo test (domyslne features) odtworzyl usunieta binarke: "Running ... k6crate-b08628af1015a9d8", "test result: ok. 1 passed; 0 failed", rc 0, bez "never executed". cargo test --features alt po tym: ok, rc 0.
- Czas (jeden pomiar przed ostatnimi drobnymi zmianami, maszyna wspoldzielona z innymi tematami): test real 12.9 s / user 7.0 s.
- Sprzatanie po bramkach: katalog .target w worktree usuniety, katalogi repro i fixture usuniete (fixture tworzone przez mktemp i usuwane przez trap). Katalog worktree tematu nie usuniety.
- §0c (informacyjnie, CLAUDE.md): grep -nE 'STATUS:[[:space:]]*\*{0,2}OTWARTE' na dyspozycje/PYTANIA-OTWARTE.md zwraca 72 trafienia. Temat nie rejestruje nowych pytan, wiec nie rozstrzyga zadnego z nich.

BLOKADY / OGRANICZENIA:
1. Dopasowanie cmdline obejmuje dwie postacie sciezki: fizyczna i podana w wywolaniu (logiczna). Nie wykrywa: innego dowiazania symbolicznego w tej samej sciezce, sciezki wzglednej (np. ./held-cccc z cwd w deps) ani zmienionego argv. Pelnego pokrycia nie ma bez zaufania do cmdline; ograniczenie jest opisane w --help (sekcja Ograniczenia) i w tym raporcie. Zgodnie z ustaleniem FC nie jest to pelne pokrycie.
2. Okno wyscigu z rundy 1 (kontrola /proc/*/exe i usuniecie to dwie operacje) nadal istnieje; ponowna kontrola przed usunieciem ogranicza, ale nie zamyka.
3. Uzywanie binarki sprawdzane tylko przez /proc/*/exe i cmdline; proces dzialajacy na kopii lub hardlinku pod inna nazwa nie jest wykrywany poza przypadkiem dowiazania twardego do tego samego inode.
4. T10d zalezy od cargo w PATH i wymaga, aby build-script-build wystartowal w 30 s. Na bardzo obciazonej maszynie test moze dac FAIL (nie SKIP) bez bledu skryptu; tak jest zaprojektowane, bo brak uruchomienia builda nie moze byc zielony.
5. Wiek plikow w K6 ustawiony recznie (touch), wiec prog 24 h zweryfikowany na sztucznie starym pliku.
6. Atrybucja commita: patrz ZMIANY/COMMIT.
7. Informacyjnie: §0c (72 trafienia grepa), bez wplywu na ten temat.

NASTEPNY KROK: Evaluator r2 (niezalezny przeglad w wlasnym worktree): ponowne uruchomienie tools/clean-test-binaries.test.sh oraz --mutations, powtorzenie repro dowiazania przed/po (proces root, setpriv nobody), sabotaz check T10d, przeglad allowlisty i git diff --check. Potem Final Control. Integracja wylacznie przez orkiestratora po Final Control.

DEPLOY/PUSH: NIE WYKONANO
