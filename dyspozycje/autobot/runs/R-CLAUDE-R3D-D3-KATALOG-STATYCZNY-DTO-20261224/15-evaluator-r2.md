# R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224 — raport Evaluatora, runda 2/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224 (poz. 38, dział D3 SILNIK-DTO)
GOAL: front dostaje z silnika katalog statyczny (komenda GetStaticCatalog): dane gry równe danym silnika, wartości wyliczane i stałe równe regułom weba na pinie 07d2fbd72, każde pole czytane przez panele dostarczone albo nazwane luką z dowodem.
ZMIANY/COMMIT: oceniany commit 5e6557b43043bc0fa36fed226e4db9ca68cf4cb9 (gałąź claude-wip/d3-katalog), diff względem bazy 138211cab: 34 pliki (5 w runDir, 29 w kodzie). Brak zmian w gra/, WERSJE.md, playbook.json, src-tauri/src, ui/**, state.rs, playable.rs, render_frame.rs, city_view.rs, pre_battle_* i w plikach danych gry (*.json). Poza allowlistą (wymuszone testami, nie kompilatorem): 10 plików testowych frontu (main.cameraFocus/cameraKeys/language/mapState/mapView.test.mjs, controller/cityAttack/cityPick/mapWindowKeys/siegeEnd.test.mjs, viewRefresh.fixture.mjs), każdy z dopisaną jedną gałęzią get_static_catalog w fałszywym silniku, bez zmian asercji. bridge.rs: usunięty Eq z BridgeResponse i BridgeDispatch (f64), zmiana addytywna poza tym. suites/g12.rs i suites/README.md to wynik generate.py (--check OK).

TESTY (świeży worktree na 5e6557b43, prywatny CARGO_TARGET_DIR, usunięty po bramkach; logi w /tmp/claude-0/s/895838939024/scratchpad/kontrola/):
- engine: cargo test --locked --test suite_g12: 592 passed, 0 failed, 1 ignored (w tym 57 testów static_catalog_contract). cargo test --locked --test bridge_contract --test suite_guard: 67 + 7 passed. cargo fmt --check: 0. cargo clippy --locked --all-targets -D warnings: 0. cargo +1.88.0 check --locked: 0. Nie uruchomiono cargo test --lib (raport Operatora: 268 passed).
- view-model: cargo test --locked: 0 (wszystkie targety; static_catalog_dto 5/5 sprawdzone osobno). cargo fmt --check: 0. cargo clippy --locked --all-targets -D warnings: 0. cargo +1.88.0 check --locked: 0.
- front (npm ci w worktree, 53 pakiety): npx tsc --noEmit: 0. npm run check: 0. node --test wszystkich 77 plików *.test.mjs z src i tools: 678 testów, 677 pass, 0 fail, 1 pominięty (pomiar na żądanie). staticCatalogRead.test.mjs: 9/9.
- git diff --check 138211cab..5e6557b43: OK. generate.py --check: OK.
- Mutacja własna (kryterium 8): w static_catalog_view.rs zamieniono row.epoka na None w terrain_improvement_work_costs. Test terrain_improvement_work_cost_matches_web_pin_for_every_key CZERWONY (left 25.0, right 100.0 dla droga_brukowana). Plik przywrócony i potwierdzony cmp. Pozostałe 7 mutacji Operatora (M1–M8 w sekcji 5 raportu r2) nie były powtórzone.
- Nie uruchomiono: tools/bramki-przed-push.mjs (wg raportu Operatora: sprawdzane w CI albo ręcznie), cargo check client i src-tauri (raport Operatora: zielone), natywna aplikacja Tauri (zakazana).

BLOKADY: brak blokad w zakresie tematu. Luka wiki (patrz niżej) jest nazwana i akceptowana kryterium 2.

WERYFIKACJA KRYTERIÓW (20-dispatch-r2.md):
1. Tabela i porównanie z pinem: SPEŁNIONE. Spot-check 7 odwołań plik:linia (buildings/registry, improvementAdapter.ts:99 i :175, sciencePicker.ts:127, techTreeView.ts:174, scienceHubHud.ts:98, perfReport.ts:109, power-labels.ts:21, wikiHubHud.ts:76) zgodny z kodem. Dane wejściowe wartości wyliczanych (koszt_praca, epoka, tech, nazwa w terrain-improvements; Jednostka, Rola (linia), Super-jednostka, Typ w units; Technologia i tempo_gry w tech) są równe między gra/data na pinie a rust-port/engine/data.
2. 12 kluczy dostarczonych: SPEŁNIONE (StaticCatalogDto i dekoder obejmują wszystkie). Luka wiki: dowód zweryfikowany (pin gra/src/data/wikiBundle.json, blob, 1 216 187 B; w rust-port, view-model i client brak wzmianki wikiBundle/poradnik).
3. Osobna komenda bez sesji, bez zmiany stanu: SPEŁNIONE (test bridge_answers_get_static_catalog_as_a_read_only_query używa CivEngineAdapter::default(), bez StateChanged). Rozmiar 488 875 B i czas budowy 5,4 ms z raportu nie zostały powtórzone; test wymusza min. 400 kB.
4. Wartości wyliczane z funkcji silnika albo 1:1 z pinu: SPEŁNIONE. terrainImprovementWorkCost liczony z epoki z wiersza (improvementAdapter.ts:175 @ pin) i jej braku jako 1 (domyślny parametr webowy).
5. Wektory z kodu weba na pinie, wszystkie rekordy: SPEŁNIONE. Generator static_catalog_gen_web_vectors.mjs czyta web wyłącznie przez git show 07d2fbd72; wektory (categoryOf 124, categoryOfNameOnly 75, diakrytyki 161, scale 96, techUnlockLabels 33, terrainWorkCost 22, stałe i etykiety) są przypięte testami, 57/57 zielonych.
6. main.ts instaluje katalog z silnika, dekoder sprawdza kształt, błąd widoczny, mockCatalog zostaje dla testów i MOCK: SPEŁNIONE. Dekoder (staticCatalogRead.ts) nie ma cichych zaślepek; błąd idzie na ekran błędu jak dla katalogu nowej gry. Kolejność: moduły paneli nie są importowane przed instalacją; nowe importy w main.ts nie dodają modułów paneli. staticCatalog() rzuca wyjątek przy braku instalacji, więc to jest zabezpieczenie.
7. Istniejące testy zielone bez zmiany asercji: SPEŁNIONE (bramki powyżej; w diffie testów tylko dopisane linie).
8. Mutacje czerwienią testy: SPEŁNIONE wg raportu Operatora (M1–M8) i potwierdzone jedną własną mutacją.

DECYZJA NA ZEWNĄTRZ (orkiestrator): GOAL zakłada „żadne pole czytane przez panele nie jest undefined”. Pole wiki pozostaje undefined w produkcji (jak przed zmianą, w bazie było tylko w mockCatalog). Dodanie danych wymaga pliku danych poza allowlistą. Konsument ui/wikiHubHud.ts:76 czyta staticCatalog().wiki na poziomie modułu i potem .poradnik, więc otwarcie wiki może rzucić TypeError. To stan sprzed zmiany, nie regresja. Do rozstrzygnięcia: zostawić jako nazwaną lukę albo osobny temat danych.

NOTATKI (bez wymaganej poprawki):
- Dane silnika różne od pinu (D6, akceptowane rozstrzygnięciem 1 dispatchu r2): units 52 wartości liści, tech 38 (w tym pole id tylko w silniku), terrainImprovements 17, counters 17 rekordów wobec 18 na pinie (patrz finding 2). Wartości wyliczane są równe, więc testy wektorów nie są czerwone.
- main.ts:192 `as unknown as StaticCatalogDto` (wzorzec z bazy): kompilator nie sprawdza zgodności kształtu spread z typem; chroni tylko dekoder.
- Merge: wg raportu Operatora merge-tree z aktualnym origin ma konflikt tylko w generowanym suites/README.md; regeneracja przy integracji (generate.py). Nie weryfikowano.

NASTĘPNY KROK: poprawka komentarzy w types.ts i treści raportu Operatora (findings 1–2, bez zmian kodu), potem Final Control. Decyzja orkiestratora w sprawie luki wiki przed integracją. Integracja: generate.py po scaleniu z bazą.
RUNDY: 2/5
DEPLOY/PUSH: NIE WYKONANO
