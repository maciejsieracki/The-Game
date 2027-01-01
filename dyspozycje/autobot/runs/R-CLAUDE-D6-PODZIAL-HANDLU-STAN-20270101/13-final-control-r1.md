STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-PODZIAL-HANDLU-STAN-20270101 (D6-105)
GOAL: Podział Handlu i Pracy w stanie sesji jak web (pin 07d2fbd72), wpięty w wejścia i turę ekonomii 1:1; ocena final control rundy 1 na stanie 69149c3c1a0ea9b25b33fd50a773c3c1aa3deea2.
ZMIANY/COMMIT: Brak zmian w repo (ocena bez poprawek i bez commitów). Przegląd w świeżym worktree --detach 69149c3c1a (usunięty). Zakres względem bazy 1e1dcfc23f (merge-base z origin/rust-port-wip/civ3-claude-20261220 = df1759a6d2 dla bramek): 18 plików; kod w rust-port/engine/src/domain/{playable,turn_economy_loop,turn_economy_session}.rs, testy w rust-port/engine/tests/{p6_ekonomia_session,p6_ekonomia_tury}.rs i p6_ekonomia_vectors/, wszystko w allowliście. gra/ nietknięte, Cargo.toml nietknięty, brak plików poza allowlistą.
TESTY: (patrz tabela kryteriów niżej; wyniki pomiarów przez cargo w worktree z CARGO_TARGET_DIR poza repo, usunięty po bramkach)
BLOKADY: (1) git diff --check względem bazy bramki (origin/rust-port-wip/civ3-claude-20261220) kończy się kodem 2: 12 linii białych znaków na końcu w logach run/logi-r2/red-lib.txt (4), red-g08.txt (6), red-3a-g08.txt (2), plus linie "+  left"/"+ right" w tych logach. Bramka git-diff-check jest CZERWONA. Teza odpowiedzi 6 "git-diff-check zielone" jest fałszywa. (2) Pełny cargo test (wszystkie cele) i tools/bramki-przed-push.mjs nie zostały uruchomione w tej ocenie (czas); zmierzono cele wymienione w K4 i clippy. (3) Tabela K1 w raporcie operatora nie była czytana (katalog raportów poza zakresem przeglądu); kompletność K1 oceniono przez własne wyliczenie czytelników i piszących w gra/ na pinie (git grep), nie przez tabelę.
RUNDY: 1/10
NASTĘPNY KROK: Runda 2: Operator poprawia pkt 1 i 2 z ustaleń poniżej (tylko allowlista: logi w runie i tabela K1 / luki w runie); Evaluator i Final Control ponownie na nowym SHA. Bez integracji, bez push, bez PR.
DEPLOY/PUSH: NIE WYKONANO

## Werdykt

FAIL (defenseNeeded=true). Dowody K2 i K3 są realne i zgodne z odpowiedziami. Dwie wady wymagają kolejnej rundy: czerwona bramka git-diff-check (fałszywa teza w odpowiedzi 6) oraz niepotwierdzona kompletność K1 wobec zapisów i odczytów AI w gra/ (zob. pkt 2 i 3 poniżej).

## Ustalenia do naprawy (numerowane)

1. Bramka git-diff-check czerwona (zarzut 6, NAPRAW). Komenda: `git diff --check origin/rust-port-wip/civ3-claude-20261220 69149c3c1a` -> exit 2. Białe znaki na końcu linii w: dyspozycje/autobot/runs/R-CLAUDE-D6-PODZIAL-HANDLU-STAN-20270101/logi-r2/red-lib.txt, red-g08.txt, red-3a-g08.txt. Poprawka: usunąć końcowe spacje/tabulatory w tych trzech plikach (tylko białe znaki, treść logów bez zmian), ponownie `git diff --check` z tą samą bazą = exit 0. Poprawić odpowiedź 6 (git-diff-check nie był zielony).

2. Kompletność K1 wobec AI (zarzut 3, NAPRAW). Wyliczenie czytelników i piszących pole podziału Handlu w gra/ na pinie 07d2fbd72 pokazuje miejsca, których nie ma w nazwanej liście odpowiedzi 3 i które trzeba mieć w tabeli K1 albo jawnie w BLOKADY z właścicielem tematu:
   - gra/src/main.ts:9484-9498: piszący (AI allocation profile) ustawia ownerDefaultPodzialHandlu i kasuje city.podzialHandlu miast bez override.
   - gra/src/main.ts:40884-40908: piszący w turze AI (suwak Handlu AI) ustawia ownerDefaultPodzialHandlu co turę; w porcie brak odpowiednika zapisu (grep owner_default_podzial_handlu: zapis tylko przy wczytaniu, playable.rs). To dotyka "1:1" dla właścicieli AI; przypisać do tematu TURA-AI (D6-2/D6-3) albo wpisać jako lukę.
   - Odczyty nienazwane: gra/src/main.ts:39428 i 39467 (effectivePodzialHandlu w snapshotcie miasta tury), main.ts:29771 (snapshotOwnerSettingsForTest), main.ts:40817 i 40884 (odczyt w suwaku AI), gra/src/ui/cityPanel.ts:1141-1149 i gra/src/game/turn-economy.ts:1039, 2037, 2673 (ostatnie trzy są po stronie tury i powinny być w tabeli jako odpowiednik portu: turn_economy_loop.rs:772, 1322-1325, 1399).
   Poprawka: uzupełnić tabelę K1 lub luki o powyższe pozycje (plik:linia na pinie), każdą z właścicielem tematu albo uzasadnieniem, dlaczego poza zakresem D6-105 (zgodnie z dispatchem: komendy D3, panel D2).

3. Brak pełnej bramki K4 (informacja, nie blokuje samodzielnie). Pełny `cargo test` (wszystkie cele) i `tools/bramki-przed-push.mjs --base origin/rust-port-wip/civ3-claude-20261220` nie były uruchomione w tej ocenie. Odpowiedź 6 podaje wynik bramek, ale pełny zestaw trzeba powtórzyć na nowym SHA w rundzie 2 albo wpisać jako nie uruchomione z powodem.

## Zarzuty (numer = numer zarzutu z dispatchu)

1. ODDAL. Web oracle odtworzony z pinu 07d2fbd72: `node gen-ekonomia.mjs` (esbuild z lokalnego node_modules, bez build w gra/) daje ekonomia-expected.json bajt w bajt identyczny z commitowanym plikiem. Stare scenariusze bez zmian (diff expected: +618, -0). Trzy nowe scenariusze podzial-imperium-zmieniony, podzial-miasto-on, podzial-miasto-off: skarb tura 12 = -68 (web), domyślny -8 wg odpowiedzi; test advance_turn_gives_the_web_population_treasury_and_build_queue_every_turn zielony (suite_g01: 338 passed, 1 ignored) i czerwony przy cofniętym turn_economy_loop.rs (suite_g01 z cofniętą zmianą: 1 FAILED, 337 passed).

2. ODDAL (dowód czerwony). Cofnięcie turn_economy_loop.rs do 1e1dcfc23f (bez zmiany innych plików) w tym worktree: `cargo test --lib` -> 3 FAILED (city_science_reader_uses_the_same_podzial_as_the_tick, local_override_beats_owner_default_and_flag_off_ignores_it, owner_default_in_state_changes_the_economy_tick), 285 passed; suite_g01 -> 1 FAILED. Guard assert_ne (turn_economy_session.rs ok. 725-733) potwierdzony w kodzie. Czerwony test suite_g08 nie był powtórzony w tej ocenie. Zastrzeżenie: same logi w runie mają białe znaki (pkt 1).

3. NAPRAW (częściowo). Zweryfikowane poprawnie: cities.ts:706-710 (ensureCityPodzialDefaults, gałąź override bez podzialHandlu -> DEFAULT), cities.ts:722-723 i main.ts:46292 (ensureCitySaveDefaults), main.ts:46905-46907 i empire-handel-split.ts:39 (migrateHandelSplitOnLoad), main.ts:6487, 27101, 30883, 44614, 11020; poprawka port turn_economy_session.rs:122-127 (apply_to, gałąź (true, None) -> default_podzial_handlu) z testem city_override_without_split_uses_the_default_not_the_empire_split. Brakujące: pkt 2 powyżej.

4. ODDAL. Zweryfikowane: w turn_economy_session.rs brak testu serializującego bieżący stan jako "stary zapis". Testy p6_ekonomia_session.rs: old_save_without_podzial_fields_loads_with_defaults_and_saves_byte_for_byte (load_json na save-sprzed-d6-105.json, bez klucza economy i bez pól podziału; save_json == plik bajt w bajt) i podzial_in_the_save_reaches_the_tick_through_load_json. suite_g08: 502 passed. Fixture save-sprzed-d6-105.json nie zawiera kluczy economy, podzial ani ownerDefaultPodzialHandlu (zweryfikowane).

5. ODDAL. turn_economy_loop.rs city_science_by_city (ok. 1252-1266: override miasta ze stanu; ok. 1321-1326: podział imperium ze stanu owner_default_podzial_handlu, fallback fresh/ai_seed). Test city_science_reader_uses_the_same_podzial_as_the_tick zielony przy HEAD i czerwony przy cofniętej pętli (pkt 2). Ścieżka ok. 1399 używa owner_split ze stanu, więc odpowiedź o "nieczytaniu def_handlu" dotyczy już odczytu ze stanu.

6. NAPRAW. Zmierzone przy HEAD 69149c3c1a:
   - git diff --check wobec bazy bramki: exit 2 (czerwona). Teza "zielone" FAŁSZYWA.
   - cargo test --lib: 288 passed, 0 failed (zgodne).
   - bridge_contract: 71 passed (zgodne).
   - suite_g01: 338 passed, 1 ignored (zgodne).
   - suite_g08: 502 passed (zgodne).
   - suite_g09: 350 passed, 1 ignored (zgodne).
   - cargo fmt --check: exit 0 (zgodne).
   - cargo clippy --all-targets -- -D warnings: exit 0, 0 ostrzeżeń (zgodne).
   - tools/bramki-przed-push.mjs: NIE uruchomiono w tej ocenie (pkt 3); pozostałe bramki niezweryfikowane.

## Tabela kryteriów końca (K1-K4 z dispatchu; pomiar ponowny na 69149c3c1a)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: tabela web -> port dla każdego pola i miejsca czytającego; luki jawne | Wyliczenie w gra/ na pinie: `git grep -n -E 'ownerDefaultPodzialHandlu|podzialHandlu|resolveCityPodzialHandlu|...' 07d2fbd72 -- gra/src`. Wszystkie nazwane w odpowiedzi 3 miejsca zweryfikowane pod względem linii. Nie zweryfikowano zapisów/odczytów main.ts:9484-9498, 40884-40908, 39428/39467, 29771, 40817, cityPanel.ts:1141-1149, turn-economy.ts:1039/2037/2673 w tabeli (tabela nie czytana). | niespełnione (do potwierdzenia, pkt 2) |
| K2: tura używa podziału ze stanu; porównanie z uruchomionym webem dla domyślnego podziału, podziału imperium zmienionego, wyjątku miasta (on i off); testy czerwienieją przed zmianą | Regeneracja wektora z pinu: `node gen-ekonomia.mjs /home/user/The-Game <work> <esbuild/lib/main.js> <node_modules>` -> ekonomia-expected.json IDENTYCZNY bajt w bajt. Zielone: suite_g01 338 passed. Czerwone przy cofniętym turn_economy_loop.rs: lib 3 FAILED, suite_g01 1 FAILED. | spełnione |
| K3: zapis i wczytanie zachowują pola; stary zapis bez pól wczytuje się z domyślnymi | suite_g08: 502 passed. Test old_save_without_podzial_fields_loads_with_defaults_and_saves_byte_for_byte (fixture bez pól podziału). Nie powtórzono czerwonego testu K3 dla g08 (log w runie, zob. pkt 1). | spełnione |
| K4: pełne testy silnika, clippy, bridge_contract, szybkie bramki (tools/bramki-przed-push.mjs --base origin/rust-port-wip/civ3-claude-20261220) | lib 288 passed; bridge_contract 71 passed; suite_g01 338 passed (1 ign.); suite_g08 502 passed; suite_g09 350 passed (1 ign.); fmt exit 0; clippy -D warnings exit 0; git diff --check wobec bazy bramki exit 2 (CZERWONA). Pełny cargo test (wszystkie cele) i bramki-przed-push.mjs NIE uruchomione. | niespełnione (pkt 1 i 3) |

Kryteria niemierzalne w tej ocenie: brak. Nieuruchomione z powodu czasu: pełny cargo test wszystkich celów, tools/bramki-przed-push.mjs (kryterium K4 tylko częściowo zmierzone).

## Uwagi dodatkowe

- Zakres plików zgodny z allowlistą dispatchu. gra/ i Cargo.toml nietknięte.
- Wpis w odpowiedzi 2 o logu t-red poza runem został poprawiony nowymi logami; logi czerwone w runie mają białe znaki (pkt 1).
- Worktree przeglądu usunięty; katalog CARGO_TARGET_DIR usunięty po bramkach.
