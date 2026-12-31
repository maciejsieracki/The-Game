# 19 — Evaluator, runda 3/5 · R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224 (pozycja 38, dział D3 SILNIK-DTO)
GOAL: ocena commita 5cf32b529 (gałąź claude-wip/d3-katalog) względem dispatchu 00 i 20 (kryteria 1–8, allowlista, bramki). Ocena w świeżym worktree `/tmp/claude-0/s/895838939024/scratchpad/kontrola/eval-G-STATYCZNY-DTO-20261224-r3` (detached 5cf32b529), usunięty po ocenie.
ZMIANY/COMMIT: Ewaluator nic nie zmienia i nie commituje. Oceniany commit 5cf32b529 jest scaleniem: parent 1 = ea6194eb7 (runda 2 i obrona), parent 2 = d86cc2de0 (origin/rust-port-wip/civ3-claude-20261220). Zakres tematu to łańcuch 138211cab..ea6194eb7 (5e6557b43, ea6194eb7) plus wkład scalenia (rozstrzygnięcie 3 konfliktów, harnessy, atrapa, wynik generatora). Diff całego 5cf32b529 względem bazy 138211cab (898 plików) zawiera pracę innych tematów z origin i nie jest miarą zakresu; zakres mierzony łańcuchem tematu i wkładem scalenia względem d86cc2de0.
TESTY: patrz sekcja 4 (wynik każdej bramki z kodem wyjścia).
BLOKADY: (1) ustalenie 1 poniżej: test przypina liczność danych, sprzecznie z kryterium 5 r2; (2) ustalenie 2: 13 plików poza allowlistą wymaga decyzji orkiestratora, Ewaluator nie poszerza zakresu.
RUNDY: 3/5. Po FAIL następna runda Operatora: 4/5.
NASTĘPNY KROK: Operator (ten sam ID, ta sama gałąź, runda 4/5): usunąć literały liczności w teście (ustalenie 1) i przekazać orkiestratorowi decyzję o allowliście (ustalenie 2). Potem Evaluator (runda 4) i Final Control.
DEPLOY/PUSH: NIE WYKONANO

## 1. Wynik

FAIL, bo dwa ustalenia są w zakresie tematu i nie zostały zamknięte:
- Test `different_data_files_are_carried_without_loss` przypina dzisiejszą liczność rekordów danych silnika, w tym `counters` = 17, czyli dokładnie dzisiejszą różnicę względem pinu (pin: 18). Dispatch 20 (kryterium 5) zabrania tego wprost. Po aktualizacji danych w D6 test będzie czerwony bez zmiany kodu.
- 13 plików poza allowlistą dispatchu (12 harnessów i 1 nowa atrapa). Zmiany są addytywne, bez zmiany asercji, i potrzebne przez zachowanie rozruchu `main.ts`. Dispatch nie przewiduje takiego wyjątku. Decyzja należy do orkiestratora.

Reszta jest zielona i zmierzona samodzielnie: wektory odtwarzają się bajt w bajt z pinu, mutacja M3 czerwieni test, wszystkie bramki szybkie i testy grup przechodzą.

## 2. Ustalenia (plik:linia, oczekiwana poprawka)

1. [ważne, kryterium 5 r2] `rust-port/engine/tests/static_catalog_contract.rs:461`: `assert_eq!(catalog.counters.as_array().expect("counters").len(), 17);` przypina dzisiejszą liczbę rekordów `counters.json` silnika (17). Pin web `gra/data/counters.json` @07d2fbd72 ma 18 rekordów (brakuje rekordu indeks 13 `Falangite → Spearman +30% Atak`). Ta sama klasa: `static_catalog_contract.rs:460` (`units` 75) i `:463` (`tech.technologie` 32). Dla units i tech liczność dziś zgadza się z webem, ale test i tak blokuje przyszłe dane D6.
   Scenariusz awarii: D6 dodaje brakujący rekord do `rust-port/engine/data/counters.json` (zgodnie z pinem). Katalog poprawnie podaje 18 rekordów, a test `different_data_files_are_carried_without_loss` pada na linii 461 mimo że nic w kodzie się nie zepsuło.
   Poprawka: usunąć trzy literały liczności (`:460`, `:461`, `:463`). Zostają asercje równości z plikiem (`assert_eq!(catalog.counters, parse(COUNTERS_JSON))` i analogiczne w `:440-459`), które już pokrywają „wszystkie rekordy bez strat”. Po zmianie uruchomić `cargo test --locked --test suite_g12 static_catalog`.

2. [ważne, zakres/allowlista] Pliki poza allowlistą dispatchu (allowlista: `controller/` tylko bridgeTypes*, commands.ts, staticCatalog.ts, nowy dekoder i jego test; `main.ts` tylko instalacja katalogu; brak pozycji na harnessy). Łącznie 13 plików:
   - łańcuch tematu (138211cab..ea6194eb7), każdy +2 linie (import `staticCatalogFixture` i gałąź `get_static_catalog` w fałszywym silniku): `src-tauri/frontend-v2/src/controller/cityAttack.test.mjs`, `controller/cityPick.test.mjs`, `controller/mapWindowKeys.test.mjs`, `controller/siegeEnd.test.mjs`, `src/main.cameraFocus.test.mjs`, `src/main.cameraKeys.test.mjs`, `src/main.language.test.mjs`, `src/main.mapState.test.mjs`, `src/main.mapView.test.mjs`, `src/viewRefresh.fixture.mjs`;
   - nowy plik `src-tauri/frontend-v2/src/controller/staticCatalogFixture.mjs` (+55, atrapa używana tylko przez harnessy);
   - wkład scalenia (d86cc2de0..5cf32b529), każdy +2: `src/main.cityPanel.test.mjs`, `src/main.diploList.test.mjs` (pliki z origin).
   Zweryfikowane: w tych plikach nie ma ani jednej usuniętej linii asercji (diff łańcucha: tylko linie `+`). Przyczyna jest prawdziwa: `main.ts` od tego tematu woła `get_static_catalog` przy starcie (`main.ts:161-176`), a bez gałęzi w atrapie dekoder rzuca błąd i start kończy się ekranem błędu. Zawężenie allowlisty nie jest możliwe bez zmiany projektu rozruchu. Ewaluator tego nie zatwierdza. Potrzebna jest jawna decyzja orkiestratora (rozszerzenie allowlisty o te 13 plików, zapisane w dispatchu lub w runie), a dopiero potem integracja. Do decyzji zakres uznaję za niezatwierdzony.
   Uwaga procesowa: dispatch mówi „wymuszone przez kompilator”, a to jest wymuszone zachowaniem uruchomienia, nie kompilatorem. Raport Operatora trzeba opisać tak samo.

3. [nit, odchylenie od „addytywnie”] `rust-port/engine/src/bridge.rs` (`BridgeResponse` ok. :824, `BridgeDispatch` ok. :1564): usunięty `Eq` z derive. Przyczyna: `f64` w `StaticCatalogDto` (wymuszone kompilatorem, zgodne z raportem Operatora, sekcja 4). `rust-port/engine/tests/bridge_contract.rs` ok. :34: `COMMAND_KINDS: [&str; 29]` → `[&str; 30]` (zmiana deklaracji, nie asercji). Poprawka: brak, wpisać w decyzję orkiestratora jako odchylenie.

4. [nit, dowód testowy] `rust-port/engine/src/domain/static_catalog_view.rs:14` obiecuje, że każda funkcja czytająca JSON przyjmuje go jako argument (testy podają zmutowane wejścia). Ale `multi_tech_requirements()` (:657-660) i `normalize_tech()` (:664-666) czytają wbudowane `crate::data::derived::ulepszenia_budowa()` i pomijają `StaticCatalogSources`. Mutacja wejścia dla tych danych nie dotrze do funkcji. Poprawka: dodać `ulepszenia_budowa_json` do `StaticCatalogSources` i przekazywać je, albo poprawić komentarz na :14.

5. [nit, typy po stronie frontu] `src-tauri/frontend-v2/src/main.ts:189` (`labels: { ...staticPart.labels }`) i `:195` (`} as unknown as StaticCatalogDto);`) wyłączają kontrolę typów przy instalacji katalogu. `src-tauri/frontend-v2/src/viewmodel/types.ts:150` deklaruje `porBandLabels: string[]`, którego silnik nie dostarcza (silnik ma 9 pól `labels`; żaden `staticCatalog().labels.porBandLabels` nie jest czytany, więc nie ma skutku w runtime). Poprawka: zawęzić `StaticCatalogLabelsDto` do pól z silnika albo dopisać pole do DTO silnika, i zastąpić `as unknown as` typowanym mapowaniem. Dispatch dla `types.ts` mówi „tylko zawężenie typów”, a zmiana w tym pliku to tylko komentarze (`:230`, `:249-256`); to samo Operator odnotował w obronie r2.

6. [nit, polityka języka] Bramka `tools/i18n/check-new-code-en.mjs --mode warn --base d86cc2de0` zgłasza 464 trafienia w repo, z tego ok. 200 w plikach tego tematu (`static_catalog_view.rs` 69, `view-model/src/static_catalog.rs` 32, `static_catalog_contract.rs` 20, `staticCatalogRead.test.mjs` 20, `bridgeTypes.ts` 21, `staticCatalogRead.ts` 11, `bridge.rs` 9, generator `.mjs` 14, pozostałe). Tryb warn, więc bramka `i18n-kod-en` jest zielona. Nowe komentarze po polsku są jednak niezgodne z regułą „Write new code and comments in English”. Decyzja orkiestratora: poprawić w tym temacie (zgodnie z dispatchem, krok `i18n-kod-en`) albo zapisać jako osobny temat w rejestrze.

## 3. Zakres: liczby (łańcuch 138211cab..ea6194eb7 i wkład 5cf32b529 względem d86cc2de0)

- Pliki tematu na allowliście: `rust-port/engine/src/domain/static_catalog_view.rs` (nowy), `rust-port/engine/src/domain/mod.rs`, `rust-port/engine/src/bridge.rs` (addytywnie, z pkt 3), `rust-port/engine/tests/static_catalog_contract.rs`, `static_catalog_gen_web_vectors.mjs`, `static_catalog_web_vectors.json`, `bridge_contract.rs`, `rust-port/view-model/src/static_catalog.rs`, `view-model/src/lib.rs`, `view-model/tests/static_catalog_dto.rs`, `src-tauri/frontend-v2/src/controller/bridgeTypes.ts`, `bridgeTypes.typetest.ts`, `commands.ts`, `staticCatalogRead.ts` i test, `main.ts`, `viewmodel/types.ts`, katalog `dyspozycje/.../R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224/`.
- `rust-port/engine/tests/suites/g01–g12.rs` i `README.md`: wynik `generate.py`, dozwolone. `python3 -I rust-port/engine/tests/suites/generate.py --check` → OK.
- Poza allowlistą: pkt 2 (13 plików).
- Brak zmian w `gra/`, `WERSJE.md`, `playbook.json`, `tools/bramki-przed-push.map.json` (z tego tematu), plikach danych `*.json` gry, `playable.rs`, `state.rs`, `render_frame.rs`, `city_view.rs`, `ui/**`, `src-tauri/src/**`.
- `git diff --check` dla zakresu tematu: czysto.

## 4. Kryteria 1–8 (dispatch 00 i zmiany z 20) i bramki

Kryteria:
1. Tabela i porównanie: obecne w `14-operator-r2.md` (§1, §2, §1c). Sprawdziłem próbkowo: pola kategorii w `units` są identyczne z pinem dla 75/75 rekordów (`Jednostka`, `Rola (linia)`, `Super-jednostka`, `Typ`), więc `unitCategory` z danych silnika równa się webowemu `categoryOf` dla każdej jednostki. Zbiory pól rekordów są identyczne z pinem dla wszystkich 7 plików danych (`units`, `counters`, `tech`, `terrain-improvements`, `buildings`, `wonders`, `power-params`). Jedyna różnica liczności to `counters` 17 vs 18 (znana, D6). PASS.
2. Dwanaście kluczy dostarczonych w kształcie frontu: `main.ts:176-196` instaluje wszystkie; `wiki` jest jedyną luką, nazwaną w `gaps` i w `console.warn`. PASS.
3. Osobna komenda bez sesji i bez zmiany stanu: `EngineCommand::GetStaticCatalog`, `bridge.rs` ok. :1774 (bez `StateChanged`, `session_generation` tylko echo), pomiar w r2 (488 875 B, budowa 5,4 ms), front czyta raz i cache'uje (`staticCatalogRead.ts`). PASS.
4. Wartości wyliczane: `terrainImprovementWorkCost` z `scale_terrain_improvement_work_cost(koszt, row.epoka)`. Pin: `gra/src/ui/entityCards/improvementAdapter.ts:175` przekazuje `improvement.epoka` z wiersza, a brak `epoka` daje domyślne 1 w obu wersjach. Reszta: porty 1:1 z linią pinu w komentarzach. PASS.
5. Wektory z kodu weba: generator `static_catalog_gen_web_vectors.mjs` uruchomiony na pinie 07d2fbd72 daje wynik bajt w bajt identyczny z zapisanym `static_catalog_web_vectors.json` (38 691 B). Dane równe: skróty FNV w `equal_data_files_hash_to_the_pin`. Dane różne: patrz pkt 1 (test przypina liczność). FAIL przez pkt 2.1.
6. Rozruch: `main.ts:158-196` czyta przez `createStaticCatalogReader`, błąd idzie do ekranu błędu (`boot-rust-connect-failed` + `errorText`), luki w `console.warn`; dekoder sprawdza kształt i zakresy (`staticCatalogRead.ts`, test 9/9 zielony); `mockCatalog.ts` zostaje dla MOCK i testów (`controller/index.ts:23`, `mock.ts`). PASS (z uwagą pkt 5).
7. Istniejące testy zielone bez zmiany asercji: potwierdzone wynikami w sekcji 4, a diffem łańcucha: w testach nie ma usuniętych linii asercji. PASS z zastrzeżeniem pkt 2.
8. Mutacje: r2 raportuje M1–M8, każda RED (`14-operator-r2.md`, tabela mutacji). Ja powtórzyłem M3 (`static_catalog_view.rs`: `scale_terrain_improvement_work_cost(base, row.epoka)` → `(base, None)`): `terrain_improvement_work_cost_matches_web_pin_for_every_key` czerwony (`terrainImprovementWorkCost["droga_brukowana"]` left 25.0, right 100.0). Plik przywrócony, `cmp` identyczny z kopią, `git status` czysty. Kod katalogu między r2 (ea6194eb7) a r3 (5cf32b529) nie zmienił się (`git diff --stat` pustej listy dla plików katalogu). PASS-na-dowodzie. Brak mutacji na liczności (pkt 2.1), bo wada jest w teście, nie w kodzie.

Bramki (mój przebieg, świeży worktree, `CARGO_TARGET_DIR` prywatny, `CARGO_INCREMENTAL=0`):
- `cargo test --locked --test suite_g12`: 557 passed, 0 failed, 1 ignored, rc 0 (w tym `static_catalog_contract` 57 passed).
- `cargo test --locked --test suite_g11`: 499 passed, rc 0.
- `cargo test --locked --test bridge_contract`: 67 passed, rc 0.
- `cargo test --locked --test suite_guard`: 7 passed, rc 0.
- `cargo test --locked --lib` (engine): 271 passed, rc 0.
- `cargo test --locked` (view-model): 170 passed, rc 0.
- `cargo fmt --all -- --check` (engine, view-model): rc 0.
- `cargo clippy --locked --all-targets -- -D warnings` (engine, view-model): rc 0.
- `cargo check --locked --all-targets` (rust-port/client): rc 0.
- `cargo check --locked --lib` (src-tauri): rc 0.
- `cargo +1.88.0 check --locked` (engine, view-model): rc 0.
- `npm ci` (frontend-v2, worktree), `npx tsc --noEmit`: rc 0; `npm run check`: rc 0.
- `node --test` wszystkich `*.test.mjs` z `src` i `tools`: 734 testów, 733 passed, 0 failed, 1 skipped (`measurement: one refresh on the largest map`, SKIP on demand), rc 0. Decoder `staticCatalogRead.test.mjs`: 9/9.
- `node tools/bramki-przed-push.mjs --base d86cc2de0`: szybkie bramki zielone (`git-diff-check`, `i18n-kod-en` w trybie warn, `bridge-contract-engine`, `frontend-v2-typecheck`, `engine-inputs-clippy`), rc 0. NIE URUCHOMIONO (długie lub tylko CI): `bridge-contract-cjs`, `engine-clippy`, `engine-testy`, `view-model-clippy`, `client-clippy`, `renderer-clippy`, `renderer-testy`, `src-tauri-clippy`, `frontend-v2.yml`, `rust-engine.yml`, `rust-renderer.yml`, `tauri-gpu3d.yml`, `tauri-windows.yml`, `msrv.yml`, `tauri-windows-check.yml`. Część z tych (engine/view-model/client/src-tauri clippy) sprawdziłem osobno wyżej; renderer, pełne `engine-testy` i CI nie.
- Operator w r3 nie uruchomił clippy, MSRV ani `bramki-przed-push`; te wyniki dostarczam teraz (sekcja powyżej).

Nie uruchamiano natywnej aplikacji Tauri. Nie uruchamiano `npm run build` ani `dev` w `gra/`.

## 5. Uwagi bez wymagania zmian

- `wiki` nadal `undefined` w produkcji (kryterium 2, rozstrzygnięcie r2 pkt 2). `wikiHubHud.ts:76-78` czyta `staticCatalog().wiki.poradnik` przy ewaluacji modułu, ale moduł nie ma importerów poza barrelem `portLevel2.ts`, który też nie ma importerów (`grep` w `src` i `tools`). Brak regresji w produkcji.
- Dwa piny w repo (metadane `data/derived/ulepszenia-reguly.json` i `player-state-params.json` przy `edb8fb56`, wektory przy `07d2fbd72`): odnotowane przez r2, do wyjaśnienia przez D6.
- Stopka commitów: `Co-Authored-By: Claude <model> <noreply@anthropic.com>` i `Claude-Session` zgodnie z instrukcją atrybucji sesji; dispatch podaje wersję bez modelu. Konflikt do rozstrzygnięcia przez orkiestratora, nie błąd tematu.
- Pozostałe odwołania `units/setup.ts:239` (poza tym tematem, w `staticCatalog.ts:35` i innych plikach) są komentarzami; r2 je wymienił.

## 6. Sprzątanie

Worktree `eval-G-STATYCZNY-DTO-20261224-r3` i katalog `.target-r3` usunięte po ocenie. Worktree operatora (`wt-katalog`) nie został zmieniony poza tym raportem (plik nieśledzony, jak `16-obrona-r2.md`).
