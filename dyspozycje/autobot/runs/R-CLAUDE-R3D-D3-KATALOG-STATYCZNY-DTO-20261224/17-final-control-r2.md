# Final Control R2: R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224 (D3-38, runda 2/5)
GOAL: Front dostaje z silnika pełny katalog statyczny o wartościach równych danym i regułom weba na pinie 07d2fbd72. Żadne pole czytane przez panele nie jest undefined ani zaślepką. Czego silnik nie zna, jest nazwane (gaps).

ZAKRES BADANIA: stan ea6194eb7 (gałąź claude-wip/d3-katalog, czubek gałęzi = ea6194eb7). Baza tematu 138211cab, diff 35 plików (+6350/-10). Świeży worktree z ea6194eb7 został usunięty po badaniu. Katalogu raportów nie czytano (poza zakresem). Git: `git diff --check 138211cab..HEAD` czysto. `rust-port/engine/data/counters.json` nie zmieniony w branchu (diff pusty). Wykonano tylko `git fetch` (odczyt).

## 1. Zarzuty

Zarzut 1 (komentarze terrainImprovementWorkCost w types.ts:230 i :249-256): NAPRAW.
Zarzut był prawdziwy w 5e6557b43, poprawiony w ea6194eb7. Poprawka zgodna z kodem:
- Producent istnieje: rust-port/engine/src/domain/static_catalog_view.rs:725 (`terrain_improvement_work_costs`), wywołany w :148, wpięty przez bridge.rs:2373 (`static_catalog_from_embedded`). Zwraca wpisy tylko dla wierszy z liczbowym `koszt_praca` (`row.koszt_praca?` w filter_map).
- Pin 07d2fbd72: gra/src/units/setup.ts:246 `export function categoryOf(` (zgodne z :230).
- Fallback: src-tauri/frontend-v2/src/ui/entityCards/improvementAdapter.ts:97-101 (`improvementWorkCostValue`), :100 `return scaled ?? raw;`. Klucz z improvementKeyOf (:90-95), nierozpoznany klucz = undefined = raw.
- Epoka: pin gra/src/ui/entityCards/improvementAdapter.ts:175 wywołuje scaleTerrainImprovementWorkCost(koszt_praca, improvement.epoka). Rust używa row.epoka (ten sam wiersz danych). Brak epoki = 1 po obu stronach (mnożnik 0,5).

Zarzut 2 (opis counters, 14-operator-r2.md:95): NAPRAW.
Dane sprawdzone skryptem python3 -I (pin `git show 07d2fbd72:gra/data/counters.json` vs rust-port/engine/data/counters.json):
- pin 18 rekordów, silnik 17 (potwierdzone).
- Multizbiór: silnik = pin minus jeden rekord {Bonus +30%, Cel Spearman, Atak, Typ atakujący Falangite} (silnik jest podzbiorem pinu).
- Porównanie pozycyjne 13-16 daje 6 różnych pól (poz. 13: Bonus i Typ atakujący; 14: Typ atakujący; 15: Cel (typ) i Typ atakujący; 16: Cel (typ)).
- Plik danych nietknięty w branchu. Różnica przypisana do D6 w 20-dispatch-r2 §1.
- Commit ea6194eb7 zmienia 14-operator-r2.md (2 linie), potwierdzone listą plików. Treść nowego opisu nie była czytana (poza zakresem).

## 2. Kryteria końca (K1): dispatch 00 i dopiski 20-dispatch-r2, zmierzone na ea6194eb7

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| Dopisek r2: wszystkie bramki z 00 uruchomione | patrz sekcja 3 (wszystkie pozycje z listy 00 zmierzone, rc=0 lub wynik tests) | spełnione |
| K1 (Tabela i porównanie danych z NAJPIERW w raporcie) | Wymaga odczytu raportu w katalogu raportów (poza zakresem). Porównanie danych zmierzone w K5 i w zarzucie 2 | NIE ZMIERZONO (patrz sekcja 4) |
| K2 (12 kluczy dostarczone w kształcie frontu; luka z dowodem) | `cargo test --locked --test suite_g12 static_catalog_contract::` 57 linii ok, 0 failed (m.in. wire_shape_is_flat_camel_case_with_the_declared_keys, gaps_are_named_and_absent_from_the_json, constants_and_labels_match_web_pin, computed_values_are_exactly_the_engine_records). Front: dekoder staticCatalogRead.test.mjs 9/9 ok. Luka `wiki`: `grep -rli wiki rust-port/engine/src rust-port/engine/data` = brak trafień. Pin ma gra/src/data/wikiBundle.json | spełnione |
| K3 (osobna komenda odczytu, bez sesji, bez zmiany stanu; pomiar rozmiaru i czasu; front pobiera raz) | bridge.rs:1772-1790 (gałąź read-only przed sesją, bez StateChanged). Test bridge_answers_get_static_catalog_as_a_read_only_query ok. Pomiar: `cargo test --locked --test suite_g12 measure_static_catalog -- --nocapture` → static_catalog bytes=488875, build_us=4433, encode_us=986 (build debug, pojedynczy pomiar). Front: createStaticCatalogReader z cache, jedno wywołanie na rozruch (main.ts) | spełnione dla komendy, rozmiaru, czasu i liczby wywołań |
| K3 (część: moduły czytające katalog w chwili ewaluacji mają go wcześniej; dowód testem) | Brak testu kolejności w repo (przeszukanie nazw testów: zero trafień). Lista modułów z r1 nieczytana | NIE ZMIERZONO (patrz sekcja 4 i ustalenie 2) |
| K4 (wartości wyliczane z funkcji silnika; brakującą regułę weba przenieść 1:1; epoka z linii weba) | Funkcje w static_catalog_view.rs (unit_category, tech_terrain_unlock_labels, terrain_improvement_work_costs, scale_terrain_improvement_work_cost). Epoka: pin improvementAdapter.ts:175 = row.epoka. Test terrain_improvement_work_cost_matches_web_pin_for_every_key ok. Mutacja era=None czerwona (sekcja 5) | spełnione |
| K5 (wektory z kodu weba na pinie: wszystkie rekordy 12 kluczy; dane różne bez strat) | `node rust-port/engine/tests/static_catalog_gen_web_vectors.mjs > regen.json`, cmp z static_catalog_web_vectors.json: IDENTICAL (38691 B). Testy equal_data_files_hash_to_the_pin i different_data_files_are_carried_without_loss ok | spełnione |
| K6 (main.ts instaluje katalog z silnika; dekoder sprawdza kształt; błąd widoczny; brak zaślepki; mockCatalog tylko testy/MOCK) | main.ts: `await createStaticCatalogReader(tauriTransport).load()` przed installStaticCatalog; catch → app.replaceChildren(boot-rust-connect-failed, errorText). Dekoder: 9/9. Mutacja zaślepki w dekoderze czerwona (sekcja 5). mockCatalog importowany tylko przez controller/index.ts i controller/mock.ts (tryb MOCK), nie przez main.ts | spełnione |
| K7 (nietknięte wartości sekcji; testy kontraktu zielone bez zmiany asercji) | Diff testów: tylko dopisania i stałe liczności (COMMAND_KINDS 29 na 30; typetest 27 na 28). Zero zmienionych asercji. Zielone: lib 268, bridge_contract 67, suite_g12 592 (1 ignored), suite_guard 7, vm test rc=0, node 677 pass / 0 fail | spełnione (z notą o stałych liczności) |
| K8 (mutacje: usunięty klucz, pominięty rekord, zła epoka, zaślepka zamiast błędu; każda czerwieni test) | Wykonano 4 z 5: zła epoka, pominięte rekordy, zaślepka, cicha akceptacja zakresu. Wszystkie czerwone (sekcja 5). Usunięcie klucza nie wykonano osobno | NIE ZMIERZONO w części „usunięty klucz” (patrz sekcja 4); pozostałe spełnione |

## 3. Bramki (ea6194eb7, prywatny CARGO_TARGET_DIR, CARGO_INCREMENTAL=0, CARGO_PROFILE_*_DEBUG=0)

Engine (rust-port/engine):
- `cargo test --locked --lib`: 268 passed, 0 failed (rc 0).
- `cargo test --locked --test bridge_contract`: 67 passed, 0 failed.
- `cargo test --locked --test suite_guard`: 7 passed.
- `cargo test --locked --test suite_g12`: 592 passed, 0 failed, 1 ignored (pomiar, nie asercja).
- `cargo fmt --check`: rc 0. `cargo clippy --locked --all-targets -- -D warnings`: rc 0.
- `cargo +1.88.0 check --locked`: rc 0.

View-model (rust-port/view-model):
- `cargo test --locked`: rc 0 (m.in. tests/static_catalog_dto.rs 3 ok; lib static_catalog 3 ok).
- `cargo fmt --check`: rc 0. `cargo clippy --locked --all-targets -- -D warnings`: rc 0.
- `cargo +1.88.0 check --locked`: rc 0.

Klient i Tauri:
- rust-port/client `cargo check --locked --all-targets`: rc 0.
- src-tauri `cargo check --locked --lib`: rc 0.

Front (src-tauri/frontend-v2, npm ci rc 0):
- `npx tsc --noEmit`: rc 0.
- `npm run check`: rc 0 (wszystkie weryfikatory w łańcuchu).
- `node --test` na 77 plikach *.test.mjs z src i tools: 678 testów, 677 pass, 0 fail, 1 skipped (pre-existing: „measurement: one refresh on the largest map”, SKIP on demand).

Pre-push (`node tools/bramki-przed-push.mjs`, bez --pelne): szybkie bramki zielone (git-diff-check, i18n-kod-en w trybie warn, bridge-contract-engine, frontend-v2-typecheck, engine-inputs-clippy), RC=0. Długie i tylko-CI NIE URUCHOMIONO (client-clippy, src-tauri-clippy, renderer-*, bridge-contract-cjs, msrv.yml, rust-*.yml, tauri-*.yml). Nie są w liście bramek 00 poza wymienionymi wyżej.

Merge-tree z origin (dispatch: „przed końcem”): 3 konflikty (ustalenie 1).

## 4. Niezmierzone (osobno, z powodem)

- K1 tabela i porównanie w raporcie: wymaga odczytu raportu (katalog raportów poza zakresem tej kontroli). Porównanie danych zmierzone w K5 i zarzucie 2.
- K3 dowód kolejności ładowania: brak testu w repo, a lista modułów z r1 jest w raporcie (nieczytana).
- K8 „usunięty klucz”: mutacja nie wykonana osobno.
- Zarzut 2, treść 14-operator-r2.md:95: nieczytana, potwierdzona tylko zmiana pliku w commicie ea6194eb7.

## 5. Mutacje (na kopii worktree, przywracane z kopii i potwierdzane cmp; worktree usunięty)

- M-R1 zła epoka (`scale_terrain_improvement_work_cost(base, None)` zamiast row.epoka): `suite_g12 terrain_improvement_work_cost_matches_web_pin_for_every_key` rc=101, FAILED. Czerwone.
- M-R2 pominięte rekordy (`koszt_praca.filter(|_| key.len() % 2 == 0)`): ta sama asercja rc=101, panic static_catalog_contract.rs:261 dla droga_brukowana. Czerwone.
- M-F1 cicha akceptacja wartości spoza zakresu (decoder: `invalid(field)` zastąpione no-opem): `node --test staticCatalogRead.test.mjs` not ok 4 „odrzuca wartości wyliczane spoza zakresu”. Czerwone (baseline 9/9).
- M-F2 zaślepka zamiast błędu (brak staticCatalog zwraca obiekt zastępczy): not ok 2 „odrzuca zły kontrakt, zły identyfikator żądania i brak stanu”. Czerwone.

## 6. Ustalenia (do naprawy przed integracją)

1. Konflikty merge z origin rust-port-wip/civ3-claude-20261220 (d86cc2de0, merge-base 8f71daa90): `git merge-tree --write-tree HEAD FETCH_HEAD` daje konflikty w rust-port/engine/tests/bridge_contract.rs, rust-port/engine/tests/suites/README.md, src-tauri/frontend-v2/src/viewRefresh.fixture.mjs. Poprawka: scalić origin, rozstrzygnąć bez utraty cudzych wariantów, ponownie uruchomić bridge_contract, suite_g12 i node na viewRefresh i main.*.test.mjs.
2. Dowód kolejności (K3): dodać test, że moduły czytające katalog w chwili ewaluacji nie są ewaluowane przed load() w main.ts, albo wpisać do raportu przeszukanie z plik:linia i wynikiem oraz listę modułów z r1.
3. Allowlista: 10 plików testowych poza listą: src-tauri/frontend-v2/src/controller/{cityAttack,cityPick,mapWindowKeys,siegeEnd}.test.mjs; src-tauri/frontend-v2/src/main.{cameraFocus,cameraKeys,language,mapState,mapView}.test.mjs; src-tauri/frontend-v2/src/viewRefresh.fixture.mjs. Każdy +2 linie (import staticCatalogFixture i gałąź get_static_catalog w atrapie). Nie są wymuszone kompilatorem. Poprawka: wpisać do ZMIANY z uzasadnieniem i uzupełnić allowlistę.
4. Do odnotowania w ZMIANY (bez poprawki kodu): BridgeResponse i BridgeDispatch straciły derive Eq (StaticCatalogDto zawiera f64), zmiana wymuszona, nie addytywna. Stałe liczności: COMMAND_KINDS 29 na 30, typetest 27 na 28.
5. Do odnotowania: diff względem origin 8f71daa90 obejmuje 54 pliki, w tym cudze tematy (PREBATTLE-DTO, D3-46/47). Wynika z bazy 138211cab. Porządkuje orkiestrator przed integracją.

## 7. Wykonanie i sprzątanie

- Cargo: jeden prywatny target dla całego biegu bramek (nie po każdej bramce, żeby nie robić ośmiu pełnych przebudów), szczyt ok. 1,6 GB, usunięty po biegu.
- Worktree /tmp/claude-0/s/895838939024/scratchpad/kontrola/fc-G-STATYCZNY-DTO-20261224-r2 usunięty (`git worktree remove --force` i prune). Gałąź claude-wip/d3-katalog nietknięta (wskazuje na ea6194eb7).
- Logi i skrypty pomocnicze zostały w /tmp/claude-0/s/895838939024/scratchpad/kontrola/ (logs/, mut/).
- Raport nie został zapisany do pliku w worktree: zasada subagenta zabrania zapisu plików raportu .md. Treść jest w tym polu i w StructuredOutput.

## 8. Werdykt

Zarzut 1: NAPRAW. Zarzut 2: NAPRAW (treść raportu do potwierdzenia przez orkiestratora). Werdykt PASS-WITH-NOTES, defenseNeeded=true. Wada wymagająca kolejnej rundy: ustalenia 1-3. Ustalenia 4-5 to noty do raportu. Bramki z listy 00 zielone; mutacje czerwone; wektory odtwarzalne z pinu bajt w bajt.

NASTĘPNY KROK: Operator (runda 3) scala origin i rozstrzyga 3 konflikty, dodaje test kolejności albo dowód, uzupełnia allowlistę i ZMIANY. Potem ponowne bramki dotknięte zmianą i FC runda 3.

DEPLOY/PUSH: NIE WYKONANO
