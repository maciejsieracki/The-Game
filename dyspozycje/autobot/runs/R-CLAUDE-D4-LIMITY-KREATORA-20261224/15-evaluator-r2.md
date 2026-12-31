STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-LIMITY-KREATORA-20261224
RUNDA: 2/5 (ocena Evaluatora, ocenione a2b9c64e17b9feee5fe1d8cd2b2b23d56812385e)
GOAL: W kreatorze nowej gry na mapach Malenki i Mały (kontynenty i wyspy) nie da się wybrać ani uruchomić pary „cywilizacje × miasta-państwa”, która w pomiarze mieści się na mniej niż 90% map; na pozostałych rozmiarach i typach wybór jest taki jak w webie.

ZMIANY/COMMIT:
- Zakres rundy 2: 0907b0eff..a2b9c64e1, 20 plików. Zakres rundy 1: b2ef3f454..03e040ccc, 22 pliki.
- Wszystkie pliki mieszczą się w allowliście z dispatchu i dopiskach kierownika (main.ts, main.newgame-limits.test.mjs, verify-repin-ui3-copies.test.mjs, newGameWizard.fixture.mjs, run-newgame-rust-path.mjs, repin-ui3-manifest.json). Pliki suites/g01..g12 z rundy 1 są wynikiem generate.py.
- Nie zmieniono gra/, ui-params.json, locales ani expected-newgame-diffs.json.
- repin-ui3-manifest.json: zmieniony tylko wpis newGameFlow.ts (sha256/bytes, onlyPort, onlyPortCount 566 → 597).
- verify-repin-ui3-copies.test.mjs: zmienione wyłącznie liczby w literałach M4 i M8.
- git diff --check: OK. Brak push, merge, PR i deployu.

TESTY (świeży worktree a2b9c64e1, Node v22.24.0, Rust 1.100.1, prywatny CARGO_TARGET_DIR usunięty, worktree usunięty):
- npm ci (src-tauri/frontend-v2): OK.
- npm run check: exit 0 (repin-ui3 niezgodnych=0; verify-port-completeness wyjątków=1).
- node --test src/**/*.test.mjs: 508 testów, pass 507, skipped 1 (pre-existing „on demand”), fail 0.
- node --test tools/**/*.test.mjs bez check-frontend-ci-paths: 240/240 pass.
- Nowe testy limitów (main.newgame-limits 5 scenariuszy, newGameCatalog, newGameQueries, verify-repin-ui3-copies): 58/58 pass.
- cargo test --locked --test suite_g04 d4_limits: 8 passed.
- cargo test --locked --test bridge_contract: 67 passed.
- cargo fmt --check: OK.
- cargo clippy --locked --all-targets -- -D warnings: exit 0.
- python3 rust-port/engine/tests/suites/generate.py --check: OK.
- python3 rust-port/engine/tests/p6_d4_new_game_limits_data/generate.py --check: aktualny.
- KOD-EN, komenda z dispatchu rundy 2 pkt 4: exit 1, 2 trafienia blokujące (patrz pkt 1 poniżej). Raport Operatora podaje 0 trafień blokujących, co nie zgadza się z a2b9c64e1.
- run-newgame-rust-path.mjs --pin-dir (gra/src i gra/data z edb8fb56 przez git archive): exit 0, 29 przypadków, 0 niespełnionych.
- run-newgame-current.mjs (domyślny pin 86d510c66): exit 0, oczekiwane=133, known_bug=6, nieoczekiwane=0, nieaktualne=0. Ta sama liczba na bazie 0907b0eff. Raport Operatora podaje 139.
- run-newgame-current.mjs z NEWGAME_PIN=07d2fbd72 (pin z dispatchu): exit 1, nieoczekiwane=52, nieaktualne=33. Identyczny wynik na bazie 0907b0eff, więc te różnice wynikają z dryfu pinu, nie z tematu.

MUTACJE EWALUATORA (każda cofnięta, cmp OK, git status czysty):
- M-K: main.ts baseKey bez input.landFractionPercent → czerwony test 2 (zmiana suwaka lądu).
- M-P: newGameFlow.ts syncCivTypesOptions bez clampowania prevNum → czerwone testy 1, 2, 3, 4; test 5 zielony.
- M-G: newGameFlow.ts guard przy Start (linia 2504) wyłączony → 5/5 zielone. Patrz pkt 3.
- M-E1: new_game_limits.rs SHARE_THRESHOLD 0.90 → 0.50 → czerwone d4_limits_every_offered_pair_has_margin i d4_limits_table_matches_generator.
- Mutacje silnika M2 i M3 z rundy 1 nie były powtarzane.

ZGODNOŚĆ Z KRYTERIAMI DISPATCHU:
1. Tabela ze skryptu z CSV, test porównuje z CSV: spełnione. d4_limits_json_measurement_matches_csv, d4_limits_table_matches_generator. Generator liczy regułę niezależnie z e-start-params.json.
2. Reguła w silniku, most addytywny: spełnione. Test bridge_contract; zapytanie bez pola nie zwraca limits.
3. Wszystkie oferowane pary ≥ 0,90 w CSV: spełnione. d4_limits_every_offered_pair_has_margin; w menu nie ma par bez pomiaru.
4. Menu Standardowy, Duży, Ogromny, Super Huge, Pangea, Ziemia jak dziś: NIE SPEŁNIONE w całości. Patrz pkt 2.
5. Test frontendu na newGameFlow.ts: w większości spełnione. Ścieżka startu z nieświeżą migawką nie ma testu. Patrz pkt 3.
6. Harness kreatora pokazuje skrócone menu dla Malenki 20%: spełnione harnessem jsdom run-newgame-rust-path (dopuszczone przez „albo”). Scenariusz dotyczy kontynentów. Patrz pkt 5.
7. expected-newgame-diffs.json: spełnione. Brak nowych różnic względem bazy pod żadnym pinem; raport mówi to wprost.
8. Co najmniej 3 mutacje czerwienią testy: spełnione dla silnika (M-E1, M1 z rundy 1) i frontendu (M-K, M-P). M-G przechodzi. Patrz pkt 3.

Rund 2 pkt 2 i 3 (frontend): reguły w kodzie są poprawne. render() czyści DOM przed ładowaniem, więc w czasie ładowania nie ma przycisku Dalej. Przy Start guard porównuje klucz migawki z bieżącym wejściem. Brakuje testów, które to wykazują (pkt 3).

Przegląd reguły (odczyt kodu): cap_from_offered zwraca pierwszą niespełnioną wartość − 1; najmniejsza opcja zostaje przez highest_allowed; pair_fits dla pary bez pomiaru bierze najbliższą parę k' ≥ k, c' ≥ c; snap_land_percent to clamp 20..80 zaokrąglony w dół do 10; rozmiary od Standardowego i Pangea/Ziemia dają measured=false bez limitu; limit miast-państw liczony jest dla efektywnej liczby cywilizacji (reguła 2 i 8). Zgodne z dispatchem.

ZNALEZISKA DO NAPRAWY: patrz pola findings w StructuredOutput (pkt 1–5). Pkt 6–7 to obserwacje.

NASTĘPNY KROK: Obrona/Operator napraw pkt 1–3 (pkt 4–5 zalecane), ponów komendy z dispatchu (KOD-EN 0 trafień blokujących, testy powyżej) i wróć do Evaluatora w rundzie 3/5. Dopiero po zielonych bramkach Final Control. Deploy i push wymagają osobnej autoryzacji.

DEPLOY/PUSH: NIE WYKONANO
