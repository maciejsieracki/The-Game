STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-LIMITY-KREATORA-20261224
GOAL: W kreatorze nowej gry na mapach Malenki i Mały (kontynenty i wyspy) nie da się wybrać ani uruchomić pary „cywilizacje × miasta-państwa”, która w pomiarze mieści się na mniej niż 90% map; na pozostałych rozmiarach i typach wybór jest taki jak w webie.

ZMIANY/COMMIT: gałąź claude-wip/d4-limity-kreatora, worktree /tmp/claude-0/s/130721666475/scratchpad/wt-limity-kreatora. Commity rundy 2 (od najstarszego):
- 2ba4c3e25 silnik: kod po angielsku (testy d4_limits_*, SHARE_THRESHOLD, MeasuredCell, measurement(), pola JSON measurement/table/size/world_type/land, generator po angielsku; wartości limitów bez zmian)
- 114bd1115 frontend: new_game_limits w żądaniu, walidacja limits, newGameLimits() (opcjonalne), petla przygotowania migawki w newGameFlow.ts, Start nie wysyła migawki starszej niż ustawienia, buildParams obniża do effective, klucz pamięci podręcznej (main.ts) z udziałem lądu i liczbą cywilizacji, wpis w repin-ui3-manifest.json
- 29feaeec3 harness rust-path (scenariusz limitów), rustfmt testu silnika, dopisek i18n w testach
- 2c60b268c, bcd7dd996 poprawki i18n-allow / stała OUTSIDE_SIZES (KOD-EN 0 trafień)
- 1b4396cd0 test zmiany rozmiaru mapy i ręcznego wyboru cywilizacji (main.newgame-limits.test.mjs)
- 7b9b2e357 tools/verify-repin-ui3-copies.test.mjs: dwa literały w testach M4/M8 (patrz BLOKADY 1)
Runda 1: 03e040ccc (bez zmian w tej rundzie).
Pliki spoza allowlisty: tools/verify-repin-ui3-copies.test.mjs (BLOKADY 1). Poza tym zmiany mieszczą się w allowliście rundy 2 (w tym main.ts i main.newgame-limits.test.mjs). Brak gra/, brak WERSJE.md, brak ui-params.json, brak locales, brak zmian expected-newgame-diffs.json.

TESTY:
Silnik (rust-port/engine, RUSTUP_TOOLCHAIN=1.100.1, CARGO_BUILD_JOBS=2, CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR):
- cargo fmt --check: OK (po rustfmt na p6_d4_new_game_limits.rs)
- cargo clippy --locked --all-targets -- -D warnings: OK
- cargo test --locked --test suite_g04 d4_limits: 8 passed (testy d4_limits_* z p6_d4_new_game_limits.rs; uwaga: p6_d4_new_game_limits NIE jest osobnym targetem Cargo, `cargo test --test p6_d4_new_game_limits` daje „no test target”)
- cargo test --locked --test suite_g04: 333 passed, 4 ignored (1149 s)
- cargo test --locked --test bridge_contract: 67 passed
- cargo test --locked --test suite_guard: 7 passed
- cargo test --locked --test suite_g04 p6_d4_genopts_session: OK (w pelnym przebiegu g04)
- cargo test --locked --test suite_g06 p6_m02_new_game: 11 passed
- python3 tests/suites/generate.py --check: OK; python3 tests/p6_d4_new_game_limits_data/generate.py --check: OK (wartosci JSON identyczne ze starym plikiem po zmianie kluczy)

Frontend (src-tauri/frontend-v2; node_modules z rundy 1, npm ci NIE uruchomiono ponownie):
- npm run check: OK (exit 0; repin-ui3: niezgodnych=0)
- npm run typecheck: OK
- node --test wszystkich src/**/*.test.mjs: 507 testow, 506 pass, 1 skipped, 0 fail
- node --test tools/**/*.test.mjs (bez check-frontend-ci-paths): 240 testow, 238 pass przed poprawka; 2 czerwone (M4, M8, patrz BLOKADY 1); po poprawce tools/verify-repin-ui3-copies.test.mjs: 25/25 pass
- harness:newgame (run-newgame-current.mjs, Chromium, web 86d510c66): exit 0; oczekiwane=139 known_bug=6 nieoczekiwane=0 nieaktualne=0. Brak nowych rekordow do bazy: port w tym harnessie dostaje reguly webu bez limitow, wiec roznice od limitow sie tu nie pojawiaja (kryterium 7: zero innych nowych roznic - spelnione)
- run-newgame-rust-path.mjs --pin-dir (edb8fb56, jsdom): exit 0, 29 przypadkow, 0 niespelnionych. Scenariusz limitow (Malenki, kontynenty): 30%: 5 cywilizacji wybieralne, miasta-panstwa 4 (tabela); zmiana na 20%: cywilizacje 5 -> 3, miasta-panstwa -> 3 (wartosci z data/new-game-limits.json, nie z kodu kreatora). Kryterium 6 realizowane tym harnessem (dopuszczone „albo” w zleceniu), nie harnessem Chromium.
- Testy main.newgame-limits.test.mjs (prawdziwy main.ts i newGameFlow.ts, atrapa silnika w newGameWizard.fixture.mjs): 5 scenariuszy, wszystkie pass: (1) preferencje ponad limit (Maly, 20%: civ 7 -> 6, miasta-panstwa -> 4) i parametry wyslane; (2) zmiana suwaka lądu 30% -> 20% przelicza kreator i obniza wybor przed Dalej; (3) zmiana typu swiata przejmuje domyslny udzial lądu nowego typu; (4) start nieudany, powrot z ekranu bledu wysyla ta sama ograniczona pare; (5) zmiana rozmiaru mapy na Malenki i reczny wybor cywilizacji. Wszystkie testy kontrolera (newGameCatalog, newGameQueries): pass.

Mutacje (frontend, kazda na kopii pliku, przywrocona i sprawdzona cmp):
- A: brak obnizenia wartosci z ustawien (syncCivTypesOptions -> domyslny): czerwone 3/3 scenariusze main.newgame-limits
- B: klucz pamieci podrecznej bez udzialu lądu (main.ts): czerwony scenariusz suwaka lądu
- C: zmiana suwaka lądu bez ponownego zapytania (render): czerwony scenariusz suwaka lądu
- D: klucz pamieci podrecznej bez liczby cywilizacji (main.ts): czerwony scenariusz preferencji
- Mutacje silnika z rundy 1 (M1 prog 0,50; M2 brak zaleznosci od liczby cywilizacji; M3 brak obnizenia): czerwone, bez zmian w tej rundzie.

KOD-EN: tools/i18n/check-new-code-en.mjs (tryb error): 0 trafien blokujacych; 26 ostrzezen (niebloakujace): slowo „miast” w istniejacych identyfikatorach API miasta_panstwa_*, ktore zostaja (nie wprowadzono nowych nazw po polsku).

Pre-push (node tools/bramki-przed-push.mjs --pelne --base b2ef3f454 --cel-cargo <scratchpad>/target-limity), uruchomienie w toku przy pisaniu raportu:
- ZIELONE: bramki-testy, git-diff-check, i18n-kod-en, i18n-kod-en-testy, cargo-locked, msrv-spojnosc, cargo-lock-wersje, rust-lint-coverage, bridge-contract-engine, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, engine-inputs-clippy, bridge-contract-cjs
- CZERWONA w pierwszym przebiegu: frontend-v2-testy-node (dwa testy M4/M8 w tools/verify-repin-ui3-copies.test.mjs; przyczyna i naprawa w 7b9b2e357; ta bramka nie zostala ponownie uruchomiona w calosci, tylko jej czesci: src 506/507 pass, tools 25/25 pass po poprawce)
- NIE SPRAWDZONO: actionlint, apt-install-test (brak narzedzi actionlint i shellcheck w tym srodowisku)
- W TOKU przy pisaniu raportu: engine-testy (ok. 2 h 20 min; limit 3 h); kolejne bramki dlugie (przegladarkowe harnessy, Tauri probe) nie zostaly osiagniete.

BLOKADY:
1. Plik spoza allowlisty: tools/verify-repin-ui3-copies.test.mjs. Powod: po przeliczeniu wpisu newGameFlow.ts w repin-ui3-manifest.json (onlyPort 566 -> 597, wylaczeniaRazem 729 -> 760) dwa literaly oczekiwanych komunikatow w testach mutacyjnych M4 i M8 nie pasowaly. Zmieniono tylko liczby: M4 „onlyPortCount=567 ≠ wpisów onlyPort 566” -> „onlyPortCount=598 ≠ wpisów onlyPort 597”; M8 „onlyPortKlasa ma 565 wpisów, onlyPort 566” -> „onlyPortKlasa ma 596 wpisów, onlyPort 597”. Mutacje dalej czerwienia bramke. Do decyzji: dopisac plik do allowlisty albo inaczej zaakceptowac te dwie zmiany. Bez tego bramka frontend-v2-testy-node jest czerwona.
2. Bramka --pelne nie zakonczyla sie w czasie tej rundy (patrz TESTY). Pelny wynik trzeba dopisac po zakonczeniu.
3. Kryterium 7 („harness web vs port”): nic nie dopisano do expected-newgame-diffs.json, bo harness Chromium nie zawiera limitow. To nie jest blad, ale kryterium 6 zrealizowano harnessem jsdom, nie Chromium.

ODSTEPSTWA I DECYZJE (do wiadomosci FC):
- Trailer commitow: zlecenie prosilo o Co-Authored-By: Claude Opus 5.6; atrybucja systemowa wymaga Claude Haiku 5.5. Uzyto Haiku 5.5 we wszystkich commitach rundy 2.
- Metoda newGameLimits() w interfejsie NewGameQueriesProvider jest opcjonalna: inne harnessy (run-repin-ui2f, run-repin-ui3b, run-newgame.mjs) buduja providery bez niego i nie sa na allowliscie.
- Wpis repin-ui3-manifest.json (newGameFlow.ts): przeliczony skryptem wedlug reguly: onlyPort = stare wpisy + roznica linii (nowy plik minus HEAD). Usunieto 11 wpisow, dodano 42. Nowa klasa D4-LIMITY-KREATORA z uzasadnieniem; komentarze -> KOMENT-komentarze, puste/nawiasy -> STRUKT-nawiasy-puste; sha256/bytes po pinnedBytes; onlyPortCount 566 -> 597. Stary wpis nie jest zachowany w historii poza gitem.
- Testy silnika: p6_d4_new_game_limits.rs uruchamiane przez suite_g04 (nie samodzielny target). Testy z rundy 1 przemianowane (nazwy, nie oslabienie asercji). Fixture kolejnosc udzialu lądu zostaje rosnaca (stand-in); silnik ma malejaca (data/derived/mapgen-nowa-gra.json); kreator nie zalezy od kolejnosci, a harness rust-path uzywa kolejnosci pinu weba (malejaca).
- Zmiana literalow w M4/M8 (patrz BLOKADY 1) - zmiana istniejacych asercji, uzasadniona zmiana liczby wpisow manifestu.
- worktree: katalog .target przeniesiony do <scratchpad>/target-limity (bramka --cel-cargo go uzywa). Po zakonczeniu bramki nalezy go usunac.
- npm ci nie uruchomiono ponownie (node_modules z rundy 1).

NASTEPNY KROK: (a) decyzja o allowliscie dla tools/verify-repin-ui3-copies.test.mjs (BLOKADY 1); (b) dokonczyc bramke --pelne (engine-testy i kolejne) i ponownie frontend-v2-testy-node; (c) po zielonych bramkach FC i integracja orkiestratora.

DEPLOY/PUSH: NIE WYKONANO
