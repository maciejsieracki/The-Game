# 20 — Obrona, runda 3/5 · R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224 (pozycja 38, dział D3 SILNIK-DTO)
GOAL: odpowiedzieć na zarzuty 1–6 Ewaluatora rundy 3 (`19-evaluator-r3.md`), naprawić trafne w granicach dispatchu, a zarzuty wymagające decyzji zostawić orkiestratorowi z dowodem. Bez pushu, merge, PR i deployu.
ZMIANY/COMMIT: commit `aa0ac80f654e93a296c5386b9155a7abc7e45dd0` na `claude-wip/d3-katalog` (baza `5cf32b529`), 5 plików:
- `rust-port/engine/src/domain/static_catalog_view.rs` — `ulepszenia-budowa.json` jako wejście `StaticCatalogSources::ulepszenia_budowa_json`; `normalize_tech` i wielotechnologiczne wymagania czytają dane z argumentu (zarzut 4).
- `rust-port/engine/tests/static_catalog_contract.rs` — usunięte trzy literały liczności (zarzut 1); nowy przypadek nazwanego błędu dla uszkodzonego `ulepszenia-budowa.json` (zarzut 4).
- `src-tauri/frontend-v2/src/main.ts` — instalacja katalogu jako typowany obiekt `StaticCatalogDto`, bez `as unknown as`; `labels` bez kopiowania (zarzut 5).
- `src-tauri/frontend-v2/src/viewmodel/types.ts` — zawężenie typów do tego, co dostarcza silnik (zarzut 5).
- `src-tauri/frontend-v2/src/controller/mockCatalog.ts` — usunięte siedem linii pól MOCK, których typ już nie istnieje (zarzut 5). POZA ALLOWLISTĄ — patrz zarzut 2 i BLOKADY.
Raport tej rundy zapisany narzędziem Write; nie jest częścią commita (tak jak `16-obrona-r2.md`).
TESTY (kody wyjścia i liczby, po ostatniej zmianie kodu; zmiany po bramkach dotyczyły wyłącznie komentarzy):
- `cargo test --locked --test suite_g12 static_catalog`: 57 passed, 0 failed, rc 0.
- `cargo test --locked --test suite_g12` (cała grupa): 557 passed, 0 failed, 1 ignored, rc 0 (jak w r3).
- `cargo test --locked --test bridge_contract`: 67 passed, rc 0.
- `cargo test --locked --test suite_g11`: 499 passed, 0 failed, rc 0.
- `cargo test --locked --test suite_guard`: 7 passed, rc 0.
- `cargo test --locked --lib` (engine): 271 passed, 0 failed, rc 0.
- `cargo clippy --locked --all-targets -- -D warnings` (engine): rc 0.
- `cargo +1.88.0 check --locked` (engine): rc 0.
- `cargo fmt --all -- --check` (engine): rc 0 (po `cargo fmt --all` poprawiono łamanie jednego importu).
- `git diff --cached --check`: rc 0.
- `npx tsc --noEmit` (src-tauri/frontend-v2): rc 0.
- `npm run check` (src-tauri/frontend-v2): rc 0.
- `node --test` wszystkich 80 plików `*.test.mjs` z `src` i `tools`: 734 testy, 733 passed, 0 failed, 1 skipped (`measurement`, SKIP na żądanie), rc 0 — jak w r3.
- `node tools/i18n/check-new-code-en.mjs --mode warn --base d86cc2de0`: rc 0, 464 trafień (bez zmiany względem r3).
- Nie uruchamiano ponownie: view-model (nie zmieniany), renderer, client clippy, `tools/bramki-przed-push.mjs`, testy CI. Nie uruchamiano natywnej aplikacji Tauri; nie uruchomiono `npm run build`/`dev` w `gra/`.
BLOKADY: brak blokad technicznych. Decyzje dla orkiestratora (zarzuty 2, 3, 6) są w odpowiedziach niżej.
RUNDY: 3/5
NASTĘPNY KROK: Ewaluator (ponowna ocena commita `aa0ac80f6`: zarzuty 1, 4, 5 oraz odpowiedzi 2, 3, 6); decyzja orkiestratora w sprawach 2, 3, 6 (w tym akceptacja `controller/mockCatalog.ts` w allowliście); dopiero potem Final Control.
DEPLOY/PUSH: NIE WYKONANO

## 0. Odpowiedzi na zarzuty (zestawienie)

1. PRZYJMUJĘ — trzy literały liczności usunięte; zostają asercje równości z plikami danych.
2. DO DECYZJI CZŁOWIEKA — fakt potwierdzony (13 plików poza allowlistą); wymaga rozszerzenia allowlisty albo zmiany projektu rozruchu. Dodatkowo: `mockCatalog.ts` w tej rundzie, poza allowlistą.
3. DO DECYZJI CZŁOWIEKA — odchylenie od addytywności potwierdzone w kodzie, wymuszone przez `f64`; bez poprawki; do zapisu w decyzji orkiestratora.
4. PRZYJMUJĘ — poprawiono w kodzie (wejście `ulepszenia_budowa_json`), nie w komentarzu.
5. PRZYJMUJĘ — typowane mapowanie zamiast `as unknown as`, zawężone typy; trzy jawne asercje pól pozostają (opisane niżej).
6. DO DECYZJI CZŁOWIEKA — fakt potwierdzony (212 trafień w plikach tematu); wybór „w temacie albo osobny temat w rejestrze” należy do orkiestratora. Ta runda nie dodała polskich komentarzy.

## 1. Zarzut 1 — PRZYJMUJĘ

Zarzut trafny: literały `units` 75, `counters` 17 i `tech.technologie` 32 przypinały dzisiejsze dane, wbrew kryterium 5 dispatchu 20.

Poprawka: `rust-port/engine/tests/static_catalog_contract.rs`, test `different_data_files_are_carried_without_loss` — usunięte trzy asercje liczności (dawniej linie 460–464). Test zostaje z asercjami równości z plikami danych dla `units`, `counters`, `tech`, `terrain_improvements`, `buildings`, `wonders`, `power_params` (linie 440–459 bez zmian). Test nie przypina już liczby rekordów, więc aktualizacja `counters.json` w D6 go nie czerwieni.

Dowód: `cargo test --locked --test suite_g12 static_catalog` — 57 passed, rc 0; grupa `suite_g12` — 557 passed, rc 0.

## 2. Zarzut 2 — DO DECYZJI CZŁOWIEKA

Fakt potwierdzony: pliki poza allowlistą dispatchu to 12 harnessów (`controller/cityAttack.test.mjs`, `controller/cityPick.test.mjs`, `controller/mapWindowKeys.test.mjs`, `controller/siegeEnd.test.mjs`, `main.cameraFocus.test.mjs`, `main.cameraKeys.test.mjs`, `main.language.test.mjs`, `main.mapState.test.mjs`, `main.mapView.test.mjs`, `viewRefresh.fixture.mjs`, `main.cityPanel.test.mjs`, `main.diploList.test.mjs`) i atrapa `controller/staticCatalogFixture.mjs`. Zmiany to dodane linie (import atrapy i gałąź `get_static_catalog`), bez usuniętych asercji. Przyczyna: `main.ts` w rozruchu wywołuje odczyt katalogu, a fałszywy silnik bez tej gałęzi kończy start ekranem błędu. To wymuszenie zachowaniem rozruchu, nie kompilatorem; dispatch 00 tego nie przewidywał. Ewaluator słusznie nie zawęża zakresu, a ja nie zmieniam allowlisty samodzielnie.

Nowe w tej rundzie: `controller/mockCatalog.ts` jest poza allowlistą. Usunięto z niego siedem linii pól (`handelZlozeCenaBaza`, `epochNumberToName`, `improvementKeys`, `cityBuildingPrereq`, `waterAccessBuildingIds`, `cityPanelRangeDepositLabels`, `porBandLabels`); `contentHash` zostaje w MOCK, bo pole jest opcjonalne. Zmiana jest konieczna, bo `MOCK_STATIC_CATALOG: StaticCatalogDto` nie kompiluje się z nadmiarowymi polami po zawężeniu typu (zarzut 5). Decyzja: dopisać `controller/mockCatalog.ts` do allowlisty razem z 13 plikami, albo nie zawężać typów i zostawić te pola jako opcjonalne.

## 3. Zarzut 3 — DO DECYZJI CZŁOWIEKA

Fakt potwierdzony w kodzie:
- `rust-port/engine/src/bridge.rs:824-826` — `BridgeResponse`: `#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]`, bez `Eq`.
- `rust-port/engine/src/bridge.rs:1564-1565` — `BridgeDispatch`: `#[derive(Debug, Clone, PartialEq)]`, bez `Eq`.
- Przyczyna: `StaticCatalogDto` zawiera `f64` (np. `terrain_improvement_work_cost: BTreeMap<String, f64>` w `static_catalog_view.rs`), więc `Eq` nie da się wyprowadzić. Zmiana wymuszona, nie kosmetyczna.
- `rust-port/engine/tests/bridge_contract.rs:34`: `COMMAND_KINDS` = `[&str; 29]` w bazie `138211cab`, `[&str; 30]` w `ea6194eb7` (dopisany `GetStaticCatalog`, zmiana deklaracji, nie asercji). Po scaleniu z origin (r3) HEAD ma `[&str; 32]`; dodatkowe dwa warianty pochodzą z origin, nie z tego tematu.

Bez poprawki kodu. Orkiestrator zapisuje to jako odchylenie od addytywności.

## 4. Zarzut 4 — PRZYJMUJĘ

Zarzut trafny: `multi_tech_requirements()` i `normalize_tech()` czytały wbudowany singleton `crate::data::derived::ulepszenia_budowa()` i omijały `StaticCatalogSources`. Wybrana poprawka to dodanie danych do wejścia (nie zmiana komentarza), bo komentarz w `static_catalog_view.rs:14` obiecuje przyjmowanie danych jako argumentu:
- `static_catalog_view.rs:78` — pole `pub ulepszenia_budowa_json: &'a str` w `StaticCatalogSources`;
- `static_catalog_view.rs:96` — `embedded()` ustawia `ULEPSZENIA_BUDOWA_JSON`;
- `static_catalog_view.rs:151` — `static_catalog_from_sources` przekazuje `sources.ulepszenia_budowa_json` do `tech_terrain_unlock_labels`;
- `static_catalog_view.rs:690` — `tech_terrain_unlock_labels(…, ulepszenia_text)` parsuje `UlepszeniaBudowaFile` z nazwanym błędem `get_static_catalog: ulepszenia-budowa.json: …`;
- `static_catalog_view.rs:663` — `normalize_tech(raw, ulepszenia: &UlepszeniaBudowaFile)`; `multi` pochodzi z `ulepszenia.technologie.wiele_tech`.

Dowód: `grep -c 'ulepszenia_budowa()' rust-port/engine/src/domain/static_catalog_view.rs` → 0. Test `missing_or_invalid_input_is_a_named_error_not_a_silent_default` ma nowy przypadek `ulepszenia_budowa_json: "{"` z oczekiwanym komunikatem zawierającym `ulepszenia-budowa.json`; przechodzi (`suite_g12 static_catalog`: 57 passed). Test dowodzi, że wejście jest czytane; nie mutuje wartości `brak_wymagania` (mutacja danych nie była w zakresie zarzutu).

## 5. Zarzut 5 — PRZYJMUJĘ (z jawnymi resztkami)

Zarzut trafny: `as unknown as` wyłączał kontrolę typów, a typy deklarowały pola, których silnik nie dostarcza. Pierwsze podejście bez cast pokazało, że cast ukrywał więcej niż `porBandLabels`: 6 pól `StaticCatalogConstantsDto`, `units` (readonly), `newGameDefaultRenderQuality` (string zamiast unii), brak `contentHash`/`wiki`.

Poprawki:
- `src-tauri/frontend-v2/src/main.ts` (blok `installed: StaticCatalogDto`, ok. :176–204): `as unknown as StaticCatalogDto` usunięte; obiekt sprawdzany przez tsc; `labels: { ...staticPart.labels }` → `labels: staticPart.labels`.
- `src-tauri/frontend-v2/src/viewmodel/types.ts`: usunięte `porBandLabels` z `StaticCatalogLabelsDto` (nie dostarczane, nieczytane); usunięte z `StaticCatalogConstantsDto` sześć pól nieczytanych przez żaden panel i niedostarczanych przez silnik (`handelZlozeCenaBaza`, `epochNumberToName`, `improvementKeys`, `cityBuildingPrereq`, `waterAccessBuildingIds`, `cityPanelRangeDepositLabels`); `handelSurowceKeys`, `audienceMultiOwnActionIds`, `miastoAkcjeDozwolone` zmienione na `readonly` (dekoder i silnik dostarczają `readonly`); `contentHash` oznaczone jako opcjonalne (brak czytelników; produkcja nie ustawia).
- `wiki: undefined` w mapowaniu — nazwana luka z `gaps` (ostrzeżenie w konsoli), jak dotąd w produkcji.

Jawne asercje, które zostają (nie `as unknown as`, ale nadal asercje; dekoder ich nie waliduje):
- `units: staticPart.units as UnitDefDto[]` — surowy `units.json` z silnika;
- `civs: initialCatalog.civs as CivsCatalogDto` — kreator wysyła `civs` jako ogólny rekord;
- `newGameDefaultRenderQuality: … as QualityTierDto` — silnik wysyła dowolny string.
Każda ma komentarz w `main.ts`. Walidacja tych pól w dekoderze to osobna praca, nie w zakresie tej odpowiedzi.

Dowód: `npx tsc --noEmit` rc 0 (przed zmianą z cast rc 0; bez cast na tym etapie trzy błędy TS: `readonly unknown[]` vs `UnitDefDto[]`, brak sześciu pól constants, `porBandLabels`; po poprawkach rc 0); `npm run check` rc 0; `node --test` 734/733/0/1 skipped.

## 6. Zarzut 6 — DO DECYZJI CZŁOWIEKA

Fakt potwierdzony: `tools/i18n/check-new-code-en.mjs --mode warn --base d86cc2de0` — rc 0, 464 trafień w repo. W plikach tematu 212 trafień (wg bramki): `static_catalog_view.rs` 69, `view-model/src/static_catalog.rs` 32, `bridgeTypes.ts` 21, `staticCatalogRead.test.mjs` 20, `static_catalog_contract.rs` 20, `static_catalog_gen_web_vectors.mjs` 14, `staticCatalogRead.ts` 11, `bridge.rs` 9, `main.ts` 4, `staticCatalogFixture.mjs` 4, `viewmodel/types.ts` 2, `commands.ts` 2, `bridgeTypes.typetest.ts` 2, `view-model/tests/static_catalog_dto.rs` 2.

Ta runda nie dodała polskich komentarzy: moje nowe komentarze (main.ts, types.ts, static_catalog_view.rs, contract) są po angielsku. Pozostałe 212 to komentarze z rund 1–2 i scalenia.

Decyzja należy do orkiestratora: przetłumaczyć ~212 komentarzy w tym temacie (praca mechaniczna w 14 plikach, z ryzykiem dotknięcia niezwiązanych linii) albo zapisać jako osobny temat w rejestrze. Dispatch 00 wskazuje krok `i18n-kod-en`; dispatch 20 pkt 4 mówi o polskich zdaniach w Ruście warunkowo („jeśli front ma na nie miejsce”).

## 7. Uwagi procesowe

- Trailer commita: zadanie wskazywało `Co-Authored-By: Claude <noreply@anthropic.com>`, a atrybucja sesji (instrukcja systemowa) wskazuje `Co-Authored-By: Claude <model> <noreply@anthropic.com>`. Użyto wartości z atrybucji sesji, jak w rundach 1–2. Do decyzji orkiestratora. Linia `Claude-Session` bez zmian.
- Commit wykonano poleceniem `git -c user.name=Claude -c user.email=noreply@anthropic.com commit`; `git add` tylko pięć plików wymienionych wyżej (bez `git add -A`).
- Worktree tematu nie usunięty. Katalog `.target` usunięty po bramkach cargo.
- Nic nie wypchnięto, nie zmergowano, nie utworzono PR, nie uruchomiono natywnej aplikacji Tauri, nie uruchomiono `npm run build`/`dev` w `gra/`. `gra/` nietknięte.
- Pliki nieśledzone `16-obrona-r2.md` i `19-evaluator-r3.md` pozostają poza commitem.
