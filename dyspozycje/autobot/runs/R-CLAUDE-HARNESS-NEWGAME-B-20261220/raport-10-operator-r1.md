STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-HARNESS-NEWGAME-B-20261220
GOAL: `npm run harness:newgame` rc=0 gdy jedyne różnice to oczekiwane (udokumentowane), rc≠0 przy każdej nowej.
ZMIANY/COMMIT: 66570c4fc17a0bb3eac6a30b0479794533927aba (claude-wip/harness-newgame-b). Nowe: tools/dom-harness/newgame-diff.mjs (strukturalne różnice: LOG spłaszczony do ścieżek kluczy, DOM/styles/layout jako hunki tokenów z hashem SHA-256 pełnej treści + ścieżka przodków, PIX; klasyfikacja ścisła), tools/dom-harness/expected-newgame-diffs.json (6 kategorii z opisem i odwołaniem, 130 wpisów). Zmienione: run-repin-ui2f.mjs (--expected, --dump-diffs, --fail-on-known-bug; port: po `nav` klika „Utwórz sesję w Rust”, żeby onStart był porównywany), run-newgame-current.mjs (domyślnie z bazą, --raw = bez bazy), mutate-repin-ui2f.mjs (--expected: mutacja wykryta tylko przy nieoczekiwanej różnicy), README.md (sekcja harnessów). Poza allowlistą: nic.
TESTY:
 PRZED: `npm run harness:newgame` rc=1, 35 scen., 99 różnic (before.txt). Dotychczasowe „wykrycie” mutacji było puste (rc=1 zawsze).
 PO: rc=0; oczekiwane=124 known_bug=6 nieoczekiwane=0 nieaktualne=0 (NOT_IMPLEMENTED_DISABLED 46, RUST_START_STEP 60, PORT_ONLY_FIELD 12, ASYNC_QUERY_DEFAULT 2, PIX_DERIVED 4; KNOWN_BUG_Q27 6).
 Usunięcie wpisu z bazy (+ sztuczny wpis): rc=1, nieoczekiwane=1, nieaktualne=1.
 `npm run harness:newgame:mutate`: 34/34 wykrytych jako NIEOCZEKIWANE (M01 44, M02 47, ... M30 1, M33 1), błędów harnessu 0.
 `npm run check` rc=0; `node --test` 58/58; `git diff --check` czysto.
BLOKADY: brak.
UWAGI:
 1) Wybór KNOWN_BUG: city_states_count/civ_types_count 0 vs 1/2 (k3-inna-cyw, getCivs-k3, k3-pusty-profil) jako kategoria KNOWN_BUG_Q27 (bug:true) — osobna sekcja raportu, nie wliczana do oczekiwanych, rc=0 (nie są nowe), `--fail-on-known-bug` daje rc=3. Uzasadnienie: trwałe rc=1 do czasu Q27 zniweczyłoby cel (czerwony harness maskuje nowe różnice), a ukrycie wśród oczekiwanych byłoby nieuczciwe.
 2) Wykryta luka harnessu: port nie wywoływał onStart w scenariuszach startu (krok „Utwórz sesję w Rust”), więc mutacje parametrów startu (np. M14/M15) byłyby ślepe. Harness teraz klika ten krok; log onStart obu stron jest porównywany (zostaje tylko port-only `autoBuildEnabled`).
 3) ASYNC_QUERY_DEFAULT (landFractionPercent 60/50 zamiast 50/20 po zmianie typu świata): wpisane jako oczekiwane na podstawie komentarza w kodzie portu (domyślna stosowana po asynchronicznym snapshocie Rust), ale harness nie dostarcza snapshotu — do potwierdzenia w natywnym biegu; Evaluator może zdecydować o przeniesieniu do KNOWN_BUG.
 4) Nieaktualny wpis bazy (naprawa błędu) kończy rc=1 — świadomie (wymusza usunięcie wpisu).
 5) Mutate: PIX nie jest sprawdzany (--no-png), jak dotychczas.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
