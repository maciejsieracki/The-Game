# Final Control r2: R-CLAUDE-D4-LIMITY-KREATORA-20261224

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-LIMITY-KREATORA-20261224
GOAL: W kreatorze nowej gry na mapach Malenki i Mały (kontynenty i wyspy) nie da się wybrać ani uruchomić pary „cywilizacje × miasta-państwa”, która w pomiarze mieści się na mniej niż 90% map; na pozostałych rozmiarach i typach wybór jest taki jak w webie.
ZMIANY/COMMIT: Final Control nie zmienia kodu i nie commituje. Badany stan: b4d5d2fae1e5a95b308ef4536e451a9692f998a0 (świeży worktree detached). Merge-base z wip 037c0e9ee to 037c0e9ee, zakres 33 pliki, wszystkie na allowliście rund 1 i 2 oraz dopisków (sekcja 4). `git diff --check` czysty. Gałąź ani wip nie zostały ruszone.
TESTY: patrz sekcja 2 (tabela kryteriów) i sekcja 5 (bramki i mutacje).
BLOKADY: (1) harness rust-path nie ma scenariusza Wyspy 20% (kryterium 6). (2) Raport obrony podaje liczby harnessu, których pomiar FC nie potwierdza (5b, 5c). Brak blokad środowiskowych dla pomiarów. Sprzątanie worktree i targetu zablokowane przez kontrolę bezpieczeństwa usuwania (sekcja 6).
RUNDY: 2/5 (Final Control). Wymagana runda obrony 3 przed integracją.
NASTĘPNY KROK: Obrona, runda 3: poprawki z sekcji 3 (pkt 1 do 4 obowiązkowe). Po nich Evaluator i Final Control na tym samym ID. Integracja dopiero po PASS.
DEPLOY/PUSH: NIE WYKONANO

## 1. Orzeczenia per zarzut

1. Zarzut 1 (KOD-EN, polskie słowa w verify-repin-ui3-copies.test.mjs): NAPRAW (potwierdzone). Komenda KOD-EN z dispatchu z korzenia worktree: exit 0, „new-code-en: 0 hit(s)”. Linie 162 i 226 mają znacznik `// i18n-allow: ...`. `node --test` (verify-repin-ui3-copies.test.mjs) pass. Obrona dodatkowo naprawiła trafienia w p6_d4_new_game_limits.rs (linie 25 i 27 po rustfmt).
2. Zarzut 2 (menu Super Huge i pętla Pangea/Ziemia dla sześciu rozmiarów): NAPRAW (potwierdzone). OUTSIDE_SIZES ma cztery rozmiary, ALL_SIZES sześć, pętla Pangea/Ziemia obejmuje wszystkie sześć. Literały Super Huge: civ ["7","8","8"], miasta-państwa ["8","9","9"]. Etykieta „Super Huge” istnieje w data/ui-params.json:108. Uwaga do rozumowania (nie do kodu): obrona napisała, że funkcje menu bez limitu zmieniły tylko komentarze względem 0907b0eff. Względem pre-tematowej bazy b2ef3f45 `menu_bundle_from_triple` został zrefaktoryzowany do `menu_bundle_from_triple_capped`. Dla cap=None to jest równoważne ze starym kodem (te same opcje z duplikatami, ten sam domyslny), a dane silnika poza new-game-limits.json są identyczne z b2ef3f45. Wniosek obrony jest więc prawdziwy, ale uzasadnienie wymaga poprawki w tekście raportu.
3. Zarzut 3 (guard przy Start, brak dowodu): NAPRAW (potwierdzone). Guard i installedQueryKey usunięto (grep: brak pozostałości). Ścieżka nieosiągalna zweryfikowana: renderGenStep (newGameFlow.ts:2394) wywoływany jest tylko z renderReady (:2689); renderReady wywoływany tylko z render() po zsynchronizowanym snapshotcie (pętla w render, :2583-2605) albo bez prepareQueries; krok 5 nie ma kontrolek wejściowych poza Start; buildParams w Start używa p zbudowanego w renderGenStep. Szybkie Dalej: test „a fast Dalej empties the step…” (main.newgame-limits.test.mjs:181-199) jest czerwony przy mutacji M5 (usunięte czyszczenie DOM w render), zielony w HEAD.
4. Zarzut 4 (tytuł testu 158): NAPRAW (potwierdzone). Tytuł „a map-size change lowers the civilization choice to the limit; a manual choice below the limit is kept” zgadza się z asercjami (ręczny wybór 2 zostaje).
5. Zarzut 5 (korekta raportu 14), pkt po pkcie:
   - 5a (KOD-EN „0 trafień” było błędne przed poprawką): NAPRAW. Na HEAD: 0 trafień blokujących, exit 0. 27 ostrzeżeń nieblokujących (słowo „miast” w identyfikatorach zgodnych z webem; nie blokuje CI).
   - 5b (oczekiwane = 133, nie 139): ODDAL. Pomiar FC: `node tools/dom-harness/run-newgame-current.mjs` (domyślny pin 86d510c66, NEWGAME_PIN nieustawiony) na b4d5d2fae: „oczekiwane=139 known_bug=6 nieoczekiwane=0 nieaktualne=0”, exit 0. Plik expected-newgame-diffs.json ma 145 wpisów (139 + 6 known_bug) i jest identyczny z bazą. Korekta „133” jest fałszywa. Raport ma podawać 139.
   - 5c (pin 07d2fbd72: oczekiwane=100 jak w bazie 0907b0eff): ODDAL w liczbie, wniosek przyjęty. Pomiar FC: NEWGAME_PIN=07d2fbd72 na b4d5d2fae: „oczekiwane=106 known_bug=6 nieoczekiwane=52 nieaktualne=33”, exit 1. Ta sama komenda na bazie 037c0e9ee (worktree bazy): identycznie 106/6/52/33, exit 1. Brak nowych różnic od tematu: potwierdzone. Czerwień przy pinie 07d2 jest zastana w bazie; konflikt pinu (domyślny 86d510c66 w harnessie, 07d2 w dispatchu) zgłaszam do FC/właściciela, bez wpływu na wynik tematu.
   - 5d (kryterium 6: rozdzielenie rust-path i jsdom): PRZYJMUJĘ ROZDZIELENIE, ale NAPRAW zakres. Patrz ustalenie 3 w sekcji 3: harness rust-path nie pokrywa wysp.

## 2. Tabela kryteriów końca (K1), pomiar na b4d5d2fae

Kryteria z dispatchu (KRYTERIA KOŃCA 1–8), z rundy 2 (zakres pkt 1–5) i z dopisku kierownika 2026-12-25 (kryteria 6 i 7).

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1-1. Tabela limitów powstaje skryptem z agregat-pomiar.csv; test porównuje z CSV i czerwieni się przy rozjeździe | `python3 tests/p6_d4_new_game_limits_data/generate.py --check` (w rust-port/engine): „up to date”, exit 0. `cargo test --locked --test suite_g04 p6_d4_new_game_limits::`: 8 passed, w tym d4_limits_json_measurement_matches_csv i d4_limits_table_matches_generator. Mutacja M1 czerwieni d4_limits_table_matches_generator. Mutacji samego JSON nie wykonano; czerwień przy rozjeździe wynika z assert_eq w kodzie testu. | spełnione |
| K1-2. Regułę liczy silnik; frontend tylko pyta; zmiana mostu addytywna (stare żądania działają tak samo) | `cargo test --locked --test bridge_contract`: 67 passed, w tym new_game_limits_request_is_additive_and_lowers_measured_menus. Frontend bierze limity z odpowiedzi silnika (newGameQueries().newGameLimits, buildParams); reguła nie jest liczona w src/ui (tylko w fixture testowym). | spełnione |
| K1-3. Test silnika przechodzi wszystkie oferowane pary (2 rozmiary × 2 typy × wszystkie udziały lądu), share_fits ≥ 0,90 w CSV | d4_limits_every_offered_pair_has_margin: passed. Mutacja M1 (próg 0,50): FAILED. Mutacja M2 (miasta-państwa bez zależności od liczby cywilizacji): FAILED. | spełnione |
| K1-4. Standardowy, Duży, Ogromny, Super Huge oraz Pangea i Ziemia na każdym rozmiarze: menu jak dziś | d4_limits_outside_measurement_menu_unchanged: passed (literały czterech rozmiarów; Pangea i Ziemia na sześciu rozmiarach: limit None). Równoważność kodu z pre-tematową bazą b2ef3f45 przy cap=None (sekcja 1, zarzut 2). Dane poza new-game-limits.json identyczne z b2ef3f45. Uwaga: dla Pangea i Ziemi test sprawdza brak limitu, nie literalne menu. | spełnione (uwaga) |
| K1-5. Test frontendu na prawdziwym newGameFlow.ts: zmiana rozmiaru, typu, suwaka lądu i liczby cywilizacji obniża wybór; prefs ponad limit; buildParams wysyła wartość obniżoną | `node src/main.newgame-limits.test.mjs`: 6/6 ok. Mutacje: M3b (bez clampa UI w syncCivTypesOptions) 5 failed; M4 (klucz bez pól limitów) 4 failed; M5 (bez czyszczenia DOM) 1 failed. Zwiększenie liczby cywilizacji obniżające miasta-państwa (Malenki kontynenty 20%: civ 2 z cs 4 → civ 3 daje cs 3): sonda FC (plik tymczasowy src/main.zz-probe-civ-cs.test.mjs, nie wchodzi do wytworu, pozostaje nieśledzony w worktree FC do sprzątania) potwierdza zachowanie, ale żaden commitowany test tej ścieżki nie istnieje. Warstwa Math.min w buildParams: mutacja M3a nie czerwieni żadnego testu. | spełnione z lukami (ustalenia 4 i 5) |
| K1-6. Harness kreatora (Chromium lub rust-path) pokazuje na mapie Malenki, wyspy, 20% lądu skrócone menu; zrzut lub odczyt DOM w raporcie | `node tools/dom-harness/run-newgame-rust-path.mjs --pin-dir <git archive 07d2fbd72 gra/src gra/data>`: exit 0, przypadków 29, niespełnionych 0. Asercje limitów (5 ok) dotyczą tylko Malenki kontynenty 30% i 20%. Wyspy 20%: w harnessie brak scenariusza; jsdom test 3 sprawdza tylko wartość (civ 5 → 3), bez asercji długości menu. | NIESPEŁNIONE dla wysp w harnessie (ustalenie 3) |
| K1-7. Harness newgame: nowe różnice tylko skutkiem limitów, wpisane do expected-newgame-diffs.json; zero innych nowych różnic | Domyślny pin: `node tools/dom-harness/run-newgame-current.mjs`: exit 0, oczekiwane=139 known_bug=6 nieoczekiwane=0 nieaktualne=0. Pin 07d2fbd72 (dispatch): HEAD exit 1, oczekiwane=106 known_bug=6 nieoczekiwane=52 nieaktualne=33; baza 037c0e9ee przy tym samym pinie: identycznie. expected-newgame-diffs.json identyczny z bazą (brak nowych wpisów, co jest poprawne, bo harness bez limitów po stronie portu nie pokazuje różnic, dopisek). | spełnione (0 nowych różnic); czerwień przy pinie 07d2 zastana w bazie, do decyzji FC/właściciela |
| K1-8. Co najmniej 3 mutacje czerwienią testy (próg 0,90→0,50; zależność miast-państw od liczby cywilizacji; brak obniżenia wartości z preferencji), cofnięte kopią | M1 (2 FAILED), M2 (3 FAILED), M3b (5 FAILED, brak obniżenia z preferencji w UI), M4 (4 FAILED), M5 (1 FAILED). Każda przywrócona; `git diff` względem HEAD pusty dla przywróconego pliku. | spełnione |
| R2-1. Frontend wg listy pracy; baseKey zawiera nowe pola; test na prawdziwym main.ts | main.ts: baseKey zawiera landFractionPercent i civTypesCount; mutacja M4 czerwieni main.newgame-limits (4 failed). | spełnione |
| R2-2. Żadna droga (szybkie Dalej, wczytane preferencje, powrót z ekranu błędu) nie przepuszcza pary ponad limit do buildParams; przetestowane | Testy 1 (prefs), 2 (land), 3 (świat), 4 (błąd startu i powrót), 6 (szybkie Dalej): wszystkie ok. Start używa p z renderGenStep po synchronizacji (analiza wywołań, zarzut 3). Luka: ścieżka civ↑→cs (ustalenie 4). | spełnione (z luką) |
| R2-3. Mutacje frontendowe (brak obniżenia z preferencji; klucz pamięci) czerwienią testy; cofnięte kopią | M3b i M4 czerwone, przywrócone identycznie. M3a (Math.min w buildParams) nie czerwieni niczego. | spełnione (ustalenie 5) |
| R2-4. KOD-EN blokujący: 0 trafień | Komenda z dispatchu (z korzenia worktree): exit 0, „new-code-en: 0 hit(s)”, 27 ostrzeżeń nieblokujących. | spełnione |
| R2-5. Bramki na RUSTUP_TOOLCHAIN=1.100.1: testy silnika, bridge_contract, fmt, clippy; frontend: npm ci, npm run check, typecheck, wszystkie *.test.mjs, harness kreatora | Sekcja 5: wszystkie wymienione wyniki exit 0. Dodatkowo `node tools/bramki-przed-push.mjs --pelne` nie uruchomiono, bo dopisek kierownika wyłącza go z oceny tej rundy. | spełnione |
| Dopisek: kryterium 6 wolno spełnić harnessem rust-path | Patrz K1-6. Harness nie obejmuje wysp. | niespełnione dla wysp |
| Dopisek: kryterium 7 (raport mówi wprost, że brak nowych wpisów jest poprawny) | Patrz K1-7. Pomiary podane w raporcie obrony są błędne (5b, 5c). | spełnione co do treści; liczby do poprawy |
| Kryterium 8 pkt. 5 (nie wolno osłabiać asercji bez udowodnionego powodu) | Zmiany asercji w diffie względem 037c0e9ee: tylko w verify-repin-ui3-copies.test.mjs (trzy liczby w komunikatach M4/M8: 567→589, 566→588, 565→587; dopisek kierownika dopuszcza). Brak #[ignore] w kodzie (jedyny ciąg w dispatchu). Usunięte linie asercji: tylko te dwie zmienione liczby. | spełnione |

Nie dało się zmierzyć: zgodności z minimalną wersją Rust 1.88 (bramki w dispatchu idą na 1.100.1; nie uruchamiano na 1.88); bramka `bramki-przed-push --pelne` (poza zakresem tej rundy wg dopisku).

## 3. Ustalenia do naprawy (obrona, runda 3)

1. [obowiązkowe, zarzut 5b, fałszywa teza w raporcie] Raport obrony 16-obrona-r2.md podaje „oczekiwane=133”. Zmierzone: 139 (domyślny pin, b4d5d2fae, exit 0). Poprawić na 139; korekta 5b oddalona.
2. [obowiązkowe, zarzut 5c, fałszywa teza w raporcie] Raport podaje dla pinu 07d2fbd72 „oczekiwane=100”. Zmierzone: 106 (HEAD) i 106 (baza 037c0e9ee), known_bug=6, nieoczekiwane=52, nieaktualne=33, exit 1 w obu. Poprawić liczbę; wniosek „zero nowych różnic” zostaje. Konflikt pinów (86d510c66 w harnessie, 07d2fbd72 w dispatchu) opisać jako pre-existing, do decyzji właściciela.
3. [obowiązkowe, kryterium 6] Dodać do tools/dom-harness/run-newgame-rust-path.mjs (plik na allowliście) scenariusz Malenki, wyspy, 20% lądu: asercje wartości i długości menu z new-game-limits.json (table: civ_max 4, czyli civ 5 usunięte z menu; miasta-państwa z city_states_max). Po zmianie: harness exit 0. Alternatywa, tylko jeśli właściciel ją przyjmie: DO DECYZJI CZŁOWIEKA, z jawnym zapisem w raporcie, że wyspy 20% pokrywa jedynie jsdom test 3 (wartość, bez długości menu).
4. [obowiązkowe, kryterium 5 i 2 rundy, luka testowa] Dodać commitowany test w src-tauri/frontend-v2/src/main.newgame-limits.test.mjs: Malenki, kontynenty, 20%; civ 2 z miastami-państwami 4 (brak limitu dla civ 2); zwiększenie civ do 3 musi obniżyć miasta-państwa do 3 (sonda FC: civ=3, cs=3, ok). Test ma być zielony w HEAD i czerwony przy usunięciu obniżenia po zmianie civ.
5. [zalecane, mutacja M3a] Usunięcie wizardLimits?.civTypesEffective i wizardLimits?.cityStatesEffective w buildParams (newGameFlow.ts:2354, 2358) nie czerwieni żadnego testu (main.newgame-limits 0 failed, newGameQueries 0 failed). Albo dodać test wymuszający tę warstwę (scenariusz, w którym UI nie zdąży zclampować wartości), albo w raporcie opisać ją jako redundantną obronę w głąb z uzasadnieniem.
6. [nieblokujące, raport] Zdanie „funkcje menu bez limitu zmieniły tylko komentarze” odnieść do właściwej bazy: względem b2ef3f45 jest refaktor menu_bundle_from_triple → menu_bundle_from_triple_capped, równoważny dla cap=None. Poprawić uzasadnienie zarzutu 2.
7. [nieblokujące] Kryterium 4 dla Pangea i Ziemi: test sprawdza brak limitu; literalne menu można dopisać do d4_limits_outside_measurement_menu_unchanged.
8. [nieblokujące] KOD-EN: 27 ostrzeżeń (słowo „miast” w identyfikatorach zgodnych z webem). Nie blokuje; do przeglądu przy okazji.

Uwaga do ustaleń 3 do 5: nie jest to zarzut o działanie kreatora. Zachowanie w każdym z tych przypadków zweryfikowano pomiarem; brakuje dowodu w repo.

## 4. Zakres i granice

- Względem 037c0e9ee (wip rundy 2): 33 pliki, wszystkie na allowliście: rust-port/engine/data/new-game-limits.json; src/bridge.rs; src/domain/mapgen/{mod.rs, new_game_limits.rs, params.rs}; tests/bridge_contract.rs; tests/p6_d4_new_game_limits.rs; tests/p6_d4_new_game_limits_data/generate.py; tests/suites/{README.md, g04..g12.rs} (wynik generatora, `--check` OK); src-tauri/frontend-v2/src/controller/{newGameCatalog.ts, newGameCatalog.test.mjs, newGameQueries.ts, newGameQueries.test.mjs}; src/main.ts; src/main.newgame-limits.test.mjs; src/newGameWizard.fixture.mjs; src/ui/newGameFlow.ts; tools/dom-harness/run-newgame-rust-path.mjs; tools/repin-ui3-manifest.json; tools/verify-repin-ui3-copies.test.mjs; dyspozycje/autobot/runs/R-CLAUDE-D4-LIMITY-KREATORA-20261224/ (00, 10, 14, 16).
- Nie zmieniono: gra/, ui-params.json, locales, playable*.rs, playable/**, WERSJE.md, expected-newgame-diffs.json, Cargo.toml.
- Granice: brak push, merge, PR i deployu (FC tego nie robi).

## 5. Bramki i mutacje (FC, b4d5d2fae)

Środowisko: RUSTUP_TOOLCHAIN=1.100.1, CARGO_BUILD_JOBS=2, CARGO_INCREMENTAL=0, CARGO_PROFILE_*_DEBUG=0, prywatny CARGO_TARGET_DIR. Pierwsza próba `--test p6_d4_new_game_limits` i `--test p6_m02_new_game` zakończyła się błędem nazwy celu (moduły są w suite_g04 i suite_g06); powtórzono poprawnie.

- cargo test --locked --test suite_g04 d4_limits: 8 passed
- cargo test --locked --test suite_g04 p6_d4_new_game_limits:: : 8 passed
- cargo test --locked --test suite_g04 p6_d4_genopts_session:: : 11 passed
- cargo test --locked --test suite_g06 p6_m02_new_game:: : 11 passed
- cargo test --locked --test bridge_contract: 67 passed
- cargo test --locked --test suite_guard: 7 passed
- cargo test --locked --lib: exit 0
- cargo fmt --check: exit 0
- cargo clippy --locked --all-targets -- -D warnings: exit 0
- python3 tests/suites/generate.py --check: exit 0 („grupy i Cargo.toml zgodne z generatorem”)
- npm ci: exit 0. npm run check: exit 0. npm run typecheck: exit 0.
- Wszystkie 81 plików *.test.mjs: exit 0 (w tym main.newgame-limits 6/6, newGameCatalog, newGameQueries, verify-repin-ui3-copies).
- run-newgame-rust-path (pin 07d2, jsdom): exit 0, 29 przypadków, 0 niespełnionych.
- run-newgame-current (domyślny pin): exit 0, oczekiwane=139 known_bug=6 nieoczekiwane=0 nieaktualne=0.
- run-newgame-current (NEWGAME_PIN=07d2): HEAD i 037c0e9ee identycznie: exit 1, oczekiwane=106, nieoczekiwane=52, nieaktualne=33.
- KOD-EN (komenda z dispatchu): exit 0, 0 trafień blokujących, 27 ostrzeżeń.
- Mutacje (każda przywrócona i sprawdzona `git diff` względem HEAD):
  - M1 próg 0,90→0,50: cargo exit 101, FAILED: every_offered_pair_has_margin, table_matches_generator.
  - M2 miasta-państwa z civ_types_count → najmniejsza liczba cywilizacji: cargo exit 101, FAILED: every_offered_pair_has_margin, value_over_cap_lowers_to_highest_allowed, table_matches_generator.
  - M3a usunięcie Math.min z wizardLimits w buildParams: main.newgame-limits 0 failed, newGameQueries 0 failed (ustalenie 5).
  - M3b bez clampa UI w syncCivTypesOptions: main.newgame-limits 5 failed.
  - M4 baseKey bez landFractionPercent i civTypesCount: main.newgame-limits 4 failed.
  - M5 render() bez czyszczenia DOM: main.newgame-limits 1 failed (test 6).
- Sonda tymczasowa (nie wchodzi do wytworu): zwiększenie civ 2 → 3 przy cs 4 daje cs 3 (ustalenie 4).

## 6. Sprzątanie (nie wykonano)

Usunięcie zostało zablokowane przez kontrolę bezpieczeństwa (polecenie rm). Nie ponawiano. Do ręcznego usunięcia przez właściciela lub orkiestratora:
- worktree FC: /tmp/claude-0/s/130721666475/scratchpad/wf-limity/fc-LIMITY-KREATORA-20261224-r2 (zawiera nieśledzoną sondę src-tauri/frontend-v2/src/main.zz-probe-civ-cs.test.mjs, do usunięcia). Wpis w `git worktree list` do `git worktree remove`.
- worktree bazy: /tmp/claude-0/s/130721666475/scratchpad/wf-limity/fc-base-b2ef (detached 037c0e9ee, symlink node_modules). Wpis do `git worktree remove`.
- target cargo: /tmp/claude-0/s/130721666475/scratchpad/wf-limity/fc-r2-target (wymagane usunięcie po bramkach).
- katalogi pomocnicze: /tmp/claude-0/s/130721666475/scratchpad/wf-limity/fc-r2-mutbk, /tmp/claude-0/s/130721666475/scratchpad/wf-limity/fc-r2-pin-07d2.
- logi: /tmp/claude-0/s/130721666475/scratchpad/wf-limity/fc-r2-logs (zostawione jako dowód).
