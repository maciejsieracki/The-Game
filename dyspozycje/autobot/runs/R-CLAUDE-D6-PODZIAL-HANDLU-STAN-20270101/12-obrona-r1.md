STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-PODZIAL-HANDLU-STAN-20270101 (D6-105)
GOAL: Podział Handlu w stanie sesji jak web (pin 07d2fbd72): pola w stanie tam, gdzie trzyma je web; wpięcie w wejścia i turę ekonomii 1:1 (K2 porównane z uruchomionym webem); zapis i wczytanie zachowują pola; stary zapis wczytuje się z domyślnymi (K3).
ZMIANY/COMMIT: Baza rundy fc96c71785. Commit obrony: 5d6eac0d49 (gałąź claude-wip/d6-handel, worktree /tmp/claude-0/s/681008379446/scratchpad/d6-handel). Commit z tym raportem i logami: ten commit, pełny SHA w polu commit wyniku (po nim w gałęzi już nic nie dopisano).
  Zmienione pliki (allowlista rust-port/engine/src/domain/{playable.rs, turn_economy_loop.rs, turn_economy_session.rs} oraz rust-port/engine/tests/** i katalog runu):
  - src/domain/turn_economy_loop.rs: city_science_by_city (l. 1252-1266, 1323) bierze podział imperium i lokalny override miasta ze stanu sesji, tak jak run_session_economy_tick (l. 1496, 1531).
  - src/domain/turn_economy_session.rs: PlayableCityPodzialHandlu::apply_to (l. 122-127): override włączony bez podziału dostaje DEFAULT_PODZIAL_HANDLU (web ensureCityPodzialDefaults, cities.ts:709-710), a nie podział imperium. Testy jednostkowe: straż niepustości w local_override (l. ~725), test nauki miasta (city_science_reader_uses_the_same_podzial_as_the_tick); stary test K3 usunięty (przeniesiony do testów integracyjnych).
  - src/domain/playable.rs: tylko komentarze (po angielsku, bramka i18n-kod-en).
  - tests/p6_ekonomia_session.rs: 4 nowe testy K3 na zapisie sprzed zmiany (fixture tests/p6_ekonomia_vectors/save-sprzed-d6-105.json, 7,5 KB, wygenerowany z commitu bazowego 1e1dcfc23f, bez kluczy podziału).
  - tests/p6_ekonomia_tury.rs + tests/p6_ekonomia_vectors/{ekonomia-inputs.json, ekonomia-expected.json, gen-ekonomia.mjs}: trzy scenariusze podzial-* (imperium zmienione, miasto override on, miasto override off) jako wektory webu; pola `podzial` w inputach; gen czyta je i ustawia handel / City.podzialHandluOverride / City.podzialHandlu.
  - logi: dyspozycje/autobot/runs/R-CLAUDE-D6-PODZIAL-HANDLU-STAN-20270101/logi-r2/ (czerwone i zielone przebiegi, odfiltrowane do linii FAILED/test result/panicked).
  Nieruszone: gra/, Cargo.toml, mapgen, render_frame, web (tylko git show / git archive pinu). Pliki 10-operator-r1.md i 11-evaluator-r1.md pozostają nieśledzone (nie są częścią commitu).
TESTY:
  Oracle (web pin 07d2fbd72, gen-ekonomia.mjs, esbuild z lokalnego node_modules, bez build/dev w gra/):
  - Przed zmianą: ponowne uruchomienie gen na zatwierdzonych inputach odtwarza zatwierdzony ekonomia-expected.json bajt w bajt (git diff pusty) => oracle jest wiarygodny.
  - Po zmianie: 5 starych scenariuszy bez zmian (porównanie obiektów: same); nowe wektory (tura 12, skarb): default-build -8; podzial-imperium-zmieniony -68; podzial-miasto-on -68; podzial-miasto-off -68 (override off ignoruje lokalny podział, bo owner=Y). Podział realnie zmienia wynik, więc porównanie nie jest puste.
  Czerwone przebiegi (dowód, że testy zależą od zmiany; logi w logi-r2/):
  - Cofnięta turn_economy_loop.rs do stanu 1e1dcfc23f, reszta nowa: lib podzial_handlu_stan: 3 FAILED (owner_default_in_state_changes_the_economy_tick, local_override_beats_owner_default_and_flag_off_ignores_it, city_science_reader_uses_the_same_podzial_as_the_tick) - red-lib.txt.
  - Ta sama cofka: suite_g08 p6_ekonomia_session: 3 FAILED (city_override_in_the_save_beats_the_empire_split_and_flag_off_ignores_it, city_override_without_split_uses_the_default_not_the_empire_split, podzial_in_the_save_reaches_the_tick_through_load_json); old_save_without_podzial_fields_* zielony - red-g08.txt.
  - Ta sama cofka: suite_g01 advance_turn_gives_the_web_population_treasury_and_build_queue_every_turn: FAILED (wektory webu) - red-g01.txt.
  - Cofnięta tylko gałąź (true, None) w apply_to: suite_g08 city_override_without_split_uses_the_default_not_the_empire_split: FAILED - red-3a-g08.txt.
  Zielone po zmianach:
  - cargo test --locked --lib podzial_handlu_stan: 3 passed (lib-green1.txt); cargo test --lib (cały): 288 passed, 0 failed.
  - cargo test --test bridge_contract: 71 passed, 0 failed.
  - cargo test --test suite_g01: 338 passed, 0 failed, 1 ignored (dump_ekonomia_inputs, celowo).
  - cargo test --test suite_g08: 502 passed, 0 failed (w tym 4 nowe K3).
  - cargo test --test suite_g09: 350 passed, 0 failed, 1 ignored.
  - cargo fmt --all -- --check: czysto. cargo clippy --locked --all-targets -- -D warnings: czysto.
  - git diff --check: czysto.
  - tools/bramki-przed-push.mjs --base origin/rust-port-wip/civ3-claude-20261220 (na 5d6eac0d49): ZIELONE git-diff-check, i18n-kod-en, ignorowane-testy, bridge-contract-engine (207,6 s), engine-grupy-testy, engine-inputs-clippy. Długie (gpu3d-lokalnie, bridge-contract-cjs, engine-clippy, engine-testy, client-*, src-tauri-clippy) i tylko CI NIE URUCHOMIONO. To nie jest zielony zestaw pełny.
  - Ostrzeżenia i18n (nie blokują): nazwy scenariuszy podzial-imperium-zmieniony / podzial-miasto-* zawierają polskie słowa w literałach testu (p6_ekonomia_tury.rs).
  Cargo: CARGO_TARGET_DIR=/tmp/claude-0/s/681008379446/scratchpad/d6-handel/.target, usunięty (rm -rf) po bramkach; bramka tools/bramki-przed-push.mjs używa własnego katalogu tymczasowego i go usuwa.

ODPOWIEDZI NA ZARZUTY EVALUATORA R1 (numer = numer zarzutu):
1. PRZYJMUJĘ — K2 porównane z webem. Dodano wektory dla domyślnego podziału (default-build, bez zmian wobec zatwierdzonych), podziału imperium zmienionego (podzial-imperium-zmieniony), wyjątku miasta z override on (podzial-miasto-on) i off (podzial-miasto-off). Dowód: ekonomia-expected.json (nowe klucze z pin 07d2fbd72, pole pin równe 07d2fbd72), tests/p6_ekonomia_tury.rs advance_turn_gives_the_web_population_treasury_and_build_queue_every_turn porównuje każdą turę silnika z wektorem (zielony, suite_g01 338 passed). Test porównuje wynik silnika z wektorem webu, a nie z innym wynikiem silnika.
2. PRZYJMUJĘ (w części: brak w runie) / ODRZUCAM (w części: nieobecność w d6-logs). Log istniał, ale tylko jako /tmp/claude-0/s/681008379446/scratchpad/d6-logs/logs/t-red.log, nie w runie. Ten przebieg pokazał FAILED dla owner_default i PASS dla local_override z cofniętą zmianą, czyli dwa testy równości były puste (obie strony czytały domyślny podział). To poprawiono (guard l. ~725 i assert_ne po local_on). Nowe dowody czerwone z cofniętym turn_economy_loop.rs są w runie: logi-r2/red-lib.txt, red-g08.txt, red-g01.txt (i red-3a-g08.txt dla poprawki apply_to).
3. PRZYJMUJĘ — K1 uzupełniono; 3a poprawiono w kodzie.
   a) ensureCityPodzialDefaults (cities.ts:706-710): override=true bez podzialHandlu -> DEFAULT_PODZIAL_HANDLU (nie podział imperium). Port: poprawka w PlayableCityPodzialHandlu::apply_to (turn_economy_session.rs:122-127, gałąź (true, None) => default_podzial_handlu()). Dowód: test city_override_without_split_uses_the_default_not_the_empire_split (zielony; czerwony przy cofniętej gałęzi, red-3a-g08.txt). Ścieżka ensureCitySaveDefaults (cities.ts:722-723) wołana przy wczytaniu (main.ts:46292, restoreGameFromSave z main.ts:46225) jest tym samym warunkiem.
   b) Czytelnicy ownerDefaultPodzialHandlu po stronie web, które nie były w tabeli (dopisane poniżej do tabeli K1).
   c) Linie odczytu pól podziału po stronie web przy wczytaniu (dopisane poniżej).

   TABELA K1 (web pin 07d2fbd72 -> port; luki jawne):
   Pola i miejsca:
   - CityPodzialHandlu (cities.ts:23) -> PlayablePodzialHandlu (turn_economy_session.rs, camelCase jak web); zapis web main.ts:37267 (Array.from(ownerDefaultPodzialHandlu.entries())) -> serde PlayableState (zapis = state.clone()).
   - DEFAULT_PODZIAL_HANDLU (cities.ts:412, 20/60/20) -> state.rs default_podzial_handlu (cities_params.domyslnie).
   - City.podzialHandluOverride / City.podzialHandlu (cities.ts:891-893) -> PlayableCityPodzialHandlu{override, podzial} w economy.city_podzial_handlu (klucz: id miasta); apply_to w obu czytnikach (run_session l. 1496, city_science l. 1266).
   - ownerDefaultPodzialHandlu (main.ts:5602) -> economy.owner_default_podzial_handlu (klucz: id właściciela u64; port HUMAN = 1, web ME()/0 — istniejące mapowanie).
   Czytelnicy w turze ekonomii (web -> port):
   - resolveCityPodzialHandlu (empire-handel-split.ts:21) -> turn_economy_loop.rs:330 resolve_city_podzial_handlu (te same gałęzie).
   - toEconomyCity (turn-economy.ts:1039, używane przez advanceCityEconomy :2673 i previewCityEconomy :2037) -> turn_economy_loop.rs advance_city_economy_loop (resolve przy toEconomyCity, ok. l. 774) i run_session_economy_tick.
   - Czytnik nauki dla badań (web sumEconomyForOwner z tego samego econ) -> city_science_by_city (l. 1252); zależny: ai_turn_research.rs:409 i testy p6_produkcja_nauka. Ta ścieżka (zarzut 5) wcześniej nie czytała stanu — poprawione.
   Czytelnicy UI po stronie web (nie są wejściem tury; luka jawna, D2/D3):
   - main.ts:6487 effectivePodzialHandlu -> cityPanel.ts:1144 (odczyt panelu miasta przez getter main.ts:44614).
   - main.ts:27101 getOwnerDefault -> empireDetailPanel.ts:67 (panel imperium).
   - main.ts:30883 getPodzialHandlu / getOwnerDefaultPodzialHandlu (main.ts:30883 i 44614) -> brak w porcie (komendy mostu, D3).
   Zapisujący (web -> port):
   - Seed nowego właściciela: main.ts:6215-6236 initOwnerDefaultPodzialHandlu -> turn_economy_inputs_podzial.rs init_owner_default_podzial_handlu (gracz fresh, AI ai_seed); main.ts:6361-6371, 11361-11366, 27776-27780 -> seed_city_owner_defaults_podzial / ai_seed_podzial_handlu (zgodne).
   - Ustawienia gracza: main.ts:27104 onOwnerDefaultChange; main.ts:29754-29755 (zmiana wartości); main.ts:30903-30906 onPodzialHandluChange (owner 0); main.ts:44630 (setter miasta) -> LUKA: komendy mostu (D3), nieportowane.
   - AI: main.ts:9490 applyAiAllocationProfile (tradeSplit); main.ts:40889 (suwaki AI) -> LUKA: AI allocation profiles nieportowane.
   Wczytywanie (web -> port):
   - Odczyt pola z zapisu web: main.ts:46905-46907 restoreGameFromSave (saved.meta?.ownerDefaultPodzialHandlu) -> migrateHandelSplitOnLoad (empire-handel-split.ts:39) i main.ts:11020 applyClusterStartPlan (migrate bez zapisu) -> LUKA: migracja zapisów web nieportowana; zapisy Rust czytane przez serde (pola pomijane, gdy puste: zapis sprzed zmiany wczytuje się z domyślnymi).
   - Odczyt per miasto: ensureCitySaveDefaults (cities.ts:722-723) przez main.ts:46292 -> port: ensure_city_podzial_defaults (state.rs) w ścieżce wczytania oraz apply_to w turze (poprawione dla override bez podziału).

4. PRZYJMUJĘ — K3 przebudowany. Usunięto test serializujący bieżący stan. Nowe testy w tests/p6_ekonomia_session.rs, na zapisie sprzed zmiany (tests/p6_ekonomia_vectors/save-sprzed-d6-105.json, wygenerowany z commitu 1e1dcfc23f; plik zapisu nie ma klucza economy):
   - old_save_without_podzial_fields_loads_with_defaults_and_saves_byte_for_byte: load_json, pola podziału puste, save_json równe pliku bajt w bajt.
   - podzial_in_the_save_reaches_the_tick_through_load_json: do zapisu sprzed zmiany dopisane economy.ownerDefaultPodzialHandlu, load_json, tura różna od bazowej, round trip save/load daje ten sam stan.
   - city_override_in_the_save_beats_the_empire_split_and_flag_off_ignores_it: override on = tura właściciela Y; override off = bazowa.
   - city_override_without_split_uses_the_default_not_the_empire_split: override bez podziału = bazowa (domyślny), nie Y.
   Uwaga: save_json/load_json są `cfg(not(test))` w bibliotece, więc testy K3 są integracyjne (suite_g08), nie jednostkowe. Dowód: green g08 502 passed, red-g08.txt (3 FAILED przy cofniętej zmianie).
5. PRZYJMUJĘ — poprawiono. Ścieżka turn_economy_loop.rs:1252 city_science_by_city nie czytała stanu: owner_split był zawsze fresh/ai_seed, a miasta bez override. Czytnik nauki jest używany przez ai_turn_research.rs:409 (badania AI) i przez p6_produkcja_nauka (badania gracza), więc zmiana podziału w stanie nie docierała do nauki. Poprawka: l. 1257-1268 (override miasta ze stanu) i l. 1321-1326 (podział imperium ze stanu, fallback fresh/ai_seed). Test city_science_reader_uses_the_same_podzial_as_the_tick; czerwony przy cofniętym turn_economy_loop.rs (red-lib.txt). Web: nauka z sumEconomyForOwner pochodzi z tego samego advanceCityEconomy, więc jest zgodna z tą poprawką.
6. PRZYJMUJĘ — K4 powtórzone, wyniki w sekcji TESTY: cargo test --lib 288 passed; bridge_contract 71 passed; suite_g01 338 passed (1 ignored); suite_g08 502 passed; suite_g09 350 passed (1 ignored); clippy -D warnings czysto; fmt czysto; tools/bramki-przed-push.mjs: szybkie bramki zielone, długie NIE URUCHOMIONO (CI).

BLOKADY:
  1. Luki jawne K1 (nieportowane, poza zakresem D6-105): migrateHandelSplitOnLoad i migracja zapisów web (main.ts:46905-46907, 11020); setter/komendy mostu podziału (main.ts:27104, 29754, 30903, 44630; D3); panel i odczyty UI (main.ts:6487, 27101, 30883; D2/D3); AI allocation profiles (main.ts:9490, 40889).
  2. Zgodność identyfikatorów właściciela: web 0 vs port 1 (istniejące mapowanie, nie zmieniane).
  3. Długie bramki (gpu3d-lokalnie, bridge-contract-cjs, engine-clippy, engine-testy, client-testy, client-clippy, src-tauri-clippy, workflow CI) nie uruchomione lokalnie; pełny zestaw silnika (suite_g02-g07, g10-g12, slow) nie uruchomiony.
  4. Ostrzeżenia i18n (literały z polskimi słowami w nazwach scenariuszy testów) — nieblokujące.

RUNDY: 2/10 (runda 1: operator 10-operator-r1.md, ewaluator 11-evaluator-r1.md FAIL; runda 2: obrona tego raportu)
NASTĘPNY KROK: Evaluator r2 weryfikuje commit 5d6eac0d49 (i commit z raportem) względem zarzutów 1-6; Final Control decyduje o lukach K1 (blokady 1-2) przed integracją. Bez decyzji właściciela nie wchodzi do integracji (luki UI i migracji zapisów web).
DEPLOY/PUSH: NIE WYKONANO

---

## Aneks rundy 2 (poprawki po ustaleniach Final Control, runda 1)

### Odpowiedź 6 (poprawiona)

Poprzednia teza „git-diff-check zielone” była FAŁSZYWA: przy 69149c3c1a `git diff --check origin/rust-port-wip/civ3-claude-20261220 69149c3c1a` zwracało exit 2 (białe znaki na końcu linii w logach `logi-r2/red-lib.txt` (4), `red-g08.txt` (6), `red-3a-g08.txt` (2)). Poprawka: usunięto końcowe białe znaki w tych trzech plikach (tylko whitespace, treść logów bez zmian). Kontrola po poprawce: `git diff --check` na zmienionym pliku roboczym = exit 0; `git diff --check origin/rust-port-wip/civ3-claude-20261220 <SHA-rundy-2>` = patrz raport operatora rundy 2 (wynik na nowym SHA). Pozostałe wyniki z odpowiedzi 6 (cargo test --lib 288, bridge_contract 71, suite_g01 338, suite_g08 502, suite_g09 350, fmt, clippy) dotyczą kodu, który w rundzie 2 się nie zmienił.

### Uzupełnienie tabeli K1 (web pin 07d2fbd72 -> port; pozycje z ustaleń Final Control pkt 2)

Wszystkie numery linii zweryfikowane na pinie (`git show 07d2fbd72:gra/src/...`).

| Miejsce web (pin 07d2fbd72) | Rola | Port (stan na 69149c3c1a) | Status |
|---|---|---|---|
| gra/src/main.ts:9484-9498 (applyAiAllocationProfile; zapis 9490, kasowanie `city.podzialHandlu` bez override 9497) | ZAPIS: profil alokacji AI ustawia ownerDefaultPodzialHandlu i czyści cache miast bez override | brak zapisu w turze; port zapisuje owner_default_podzial_handlu tylko przy seedzie i wczytaniu (turn_economy_inputs_podzial.rs, playable.rs:1101) | LUKA jawna; właściciel TURA-AI (D6-2 / D6-3) |
| gra/src/main.ts:40884-40908 (suwak Handlu AI w turze: odczyt 40884, zapis 40889, kasowanie i override=false 40907-40908) | ZAPIS co turę: suwak AI zmienia ownerDefaultPodzialHandlu całego imperium i nadpisuje miasta | brak odpowiednika zapisu w turze (grep owner_default_podzial_handlu: tylko seed/wczytanie) | LUKA jawna; właściciel TURA-AI (D6-2 / D6-3) |
| gra/src/main.ts:40817 (odczyt nauki bazowej korekty suwaka AI) | ODCZYT w obrębie suwaka AI | brak (ścieżka suwaka AI nieportowana) | LUKA jawna; ten sam właściciel co 40884 |
| gra/src/main.ts:39428 (effectivePodzialHandlu(city) w snapshocie miasta tury) i 39467 (podział przekazany do kary za niestabilność zdobycia) | ODCZYT: zadowolenie miasta w turze | port: `conquest_unstable_happiness_penalty` (state.rs:785) nie ma żadnego wywołania w silniku, więc podział nie wchodzi do kary | LUKA jawna; kandydat: D6-30 BUNT-MIASTA (do potwierdzenia przez orkiestratora) |
| gra/src/main.ts:6486 (definicja `effectivePodzialHandlu(city)` = `resolveCityPodzialHandlu(city, ownerDefaultPodzialHandlu.get(city.ownerId))`; helper używany przez 30918, 39428, 44641 i odczyty UI) | ODCZYT: helper web łączący override miasta z domyślnym podziałem właściciela | logika: turn_economy_loop.rs:330 (`resolve_city_podzial_handlu`, te same gałęzie co web); brak wrappera UI po stronie portu | POKRYTE logicznie (turn_economy_loop.rs:330); wrapper UI: LUKA jawna (D2/D3) |
| gra/src/main.ts:30918-30920 (setter mostu `onPodzialHandluChange`, właściciel 0: l. 30918 zamraża `c.podzialHandlu = effectivePodzialHandlu(c)` przy włączeniu override; l. 30920 `delete c.podzialHandlu` przy wyłączeniu) | ZAPIS mostu: przełączenie override miasta zmienia cache `c.podzialHandlu` | port: brak komendy przełączającej; odpowiednikiem cache jest pole `podzial` w `PlayableCityPodzialHandlu` (turn_economy_session.rs, apply_to l. 122-127), ustawiane przy wczytaniu i w stanie sesji | LUKA jawna: D3 (komendy mostu), nieportowane |
| gra/src/main.ts:44641-44643 (setter miasta `c.podzialHandlu` dla właściciela 0, ta sama para: l. 44641 zamrożenie, l. 44643 kasowanie cache) | ZAPIS mostu: jak wyżej, drugie wejście setera | jak wyżej: brak komendy przełączającej w porcie | LUKA jawna: D3 (komendy mostu), nieportowane |
| gra/src/main.ts:29771 (snapshotOwnerSettingsForTest) | ODCZYT: hook testowy web | odpowiednik: asercje na stanie w p6_ekonomia_session.rs | poza zakresem (hook testowy, nie logika gry) |
| gra/src/ui/cityPanel.ts:1141-1149 (readPodzialHandlu / readOwnerDefaultPodzialHandlu przez hook getPodzialHandlu) | ODCZYT: panel miasta | brak w porcie (panel D2, komendy mostu D3) | LUKA poza zakresem D6-105 (D2/D3) |
| gra/src/game/turn-economy.ts:1039 (toEconomyCity) | ODCZYT wejścia ekonomii miasta | port: turn_economy_loop.rs:772 (advance_city_economy_loop) i 1399 (run_session_economy_tick) | POKRYTE (K2) |
| gra/src/game/turn-economy.ts:2673 (advanceCityEconomy) | ODCZYT w turze | port: turn_economy_loop.rs:772 i 1399 | POKRYTE (K2) |
| gra/src/game/turn-economy.ts:2037 (previewCityEconomy) | ODCZYT w podglądzie ekonomii miasta (nie tura) | port: brak osobnej ścieżki podglądu podziału (preview_* w turn_economy.rs dotyczy utrzymania zasobów, nie ekonomii miasta) | LUKA jawna; podgląd UI: D2 (panel) / D3 (komendy) |
| L-1: gra/src/game/society-breakdown.ts:762 (`podzialLuksus(input.podzialHandlu)`, linia „Niskie/Wysokie podatki (Zamożność N%)”) oraz order lane: efektywny podział per miasto (`effectivePodzialHandlu(city).procentLuksus`) | ODCZYT: procent luksusu podziału Handlu w rozpisce szczęścia (wejście do podatków/luksusu) | port: order_effects_lane.rs:372-374 (`podzial_procent_luksus`, closure po `city.id`) i :672 -> :733 -> society_breakdown/breakdown.rs:25, 119. Closure nie jest zasilany ze stanu D6-105. Konstruktor `OrderLaneCtx` poza testami nie istnieje w repo: turn_economy_inputs_native.rs:347 przyjmuje `ctx` od wołającego, a konstrukcje są tylko w p6_order_lane.rs:1105 i client/tests/bunt_oblezenie_silnik.rs:496. Bez ctx rozpiska używa domyślnych 20% (`None`), więc przy zmienionym podziale imperium lub miasta wynik różni się od web. Plan P6-ECON-TICK-ORDER-LANE.md:68 wskazuje użycie `resolve_city_podzial_handlu`. | LUKA jawna (runda 4, FC r3 pkt 1; NIE była w dopisku r2 ani w dispatchu). Stan bazy bez zmian, nie jest regresją D6-105. Kod bez zmian. Właściciel: DO DECYZJI CZŁOWIEKA; kandydat: P6-ECON-TICK-ORDER-LANE (do potwierdzenia przez orkiestratora). |

Dla porządku: w tabeli z odpowiedzi 3 miejsca `resolveCityPodzialHandlu`, `toEconomyCity` (turn-economy.ts:1039), `advanceCityEconomy` (2673) i `city_science_by_city` pozostają pokryte jak wcześniej; powyższe wiersze dopisują brakujące zapisy AI i odczyty.

### Zakres rundy 2

Zmieniono tylko: pliki logów w `logi-r2/` (usunięto końcowe białe znaki) oraz ten aneks. Kod silnika (`rust-port/engine/**`), testy i `gra/` nie zmieniono. Pełna bramka K4 na SHA rundy 2 (po poprawkach obrony r2): patrz `16-obrona-r2.md`, sekcja „TESTY”, oraz `logi-r2/full-engine-r2.txt` (wynik pełnego `cargo test --locked --no-fail-fast` w `rust-port/engine`).
