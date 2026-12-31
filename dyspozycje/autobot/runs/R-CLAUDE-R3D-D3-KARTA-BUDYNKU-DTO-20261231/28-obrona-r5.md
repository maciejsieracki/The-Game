# R-CLAUDE-R3D-D3-KARTA-BUDYNKU-DTO-20261231 — raport Obrony, runda 5

STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-KARTA-BUDYNKU-DTO-20261231 (D3-39)
GOAL: Karta budynku we froncie pokazuje wartości z reguł silnika, zgodne z webem na pinie 07d2fbd72, zamiast MOCK_BUILDING_CARD_RULES.
BAZA RUNDY: 71ea20b1aa097c2bc64c232884acece0767a9d63 (claude-wip/d3-karta-budynku). Zarzuty Evaluatora r5: 27-evaluator-r5.md.

## Odpowiedzi na zarzuty Evaluatora

1. PRZYJĘTE — owner 0 (podgląd bez miasta) nie dawał civ człowieka.
   Przyczyna (potwierdzona): front wysyłał dla podglądu ownerId 0 (web HUMAN_OWNER_PRIMARY), a w silniku człowiek ma PlayerId 1 (rust-port/engine/src/domain/playable.rs:88 `HUMAN_PLAYER_ID`; src-tauri/frontend-v2/src/controller/foundFirstCity.ts:20 `HUMAN_OWNER_ID = 1`). `civ_key_of` dla 0 nie znajduje gracza, więc koszty liczono neutralnie (50 zamiast 40 dla koszar L1 Rzymian).
   Poprawka:
   - src-tauri/frontend-v2/src/controller/entityCardRules.ts:25-29 — `engineOwnerId()` przelicza web-owner 0 na `HUMAN_OWNER_ID`; używane w klucz-lookupie cache (entityCardRules.ts:60, `fromCache`). Jedno miejsce translacji, kopie pinowane (buildingAdapter.ts, k05b-karty.ts) bez zmian.
   - src-tauri/frontend-v2/src/controller/cityPanelMount.ts:246 — prefetch podglądu (`hasCity: false`) wysyła `ownerId: HUMAN_OWNER_ID` zamiast `0`.
   Dowód testowy: nowy plik rust-port/engine/tests/building_card_owner_civ.rs.
   - `human_owner_1_gets_the_human_civ_premium_without_a_city`: owner 1, hasCity false i true, koszary L1 (niski, normal, Rzymianie) = 40 = wektor weba (building_card_web_vectors.json, `rzymianie`, hasCity false/true, workCost 40) oraz równe wywołaniu wprost `building_card_rules(..., Some("rzymianie"), ...)`.
   - `owner_0_is_not_a_player_in_the_engine_and_stays_neutral`: owner 0 = 50, bo w silniku nie ma gracza 0. Ta sama wartość jest w bridge_contract.rs:2280-2332 (zapytanie z owner_id 0 → workCost 50). Front już nie wysyła 0.
   Wynik: `cargo test --test suite_g01 building_card` — 2 passed, EXIT 0 (log karta-t2.log).
   Mutacja: w `building_card_rules_for_state` owner → civ wyłączone (`civ_key = None`) → `human_owner_1_gets_the_human_civ_premium_without_a_city` FAILED (karta-mut.log), `owner_0...` ok; plik building_card_view.rs przywrócony (git diff pusty).
   Ograniczenie: zmiana samych kopii pinowanych (buildingAdapter.ts:204 `ownerId: 0`, k05b-karty.ts:364 `city?.ownerId ?? 0`) jest czerwona: verify-k05b-copies `FAIL TEXT partia 2 buildBuildingDetailCardViaEntityCard 7639-7667`, a verify-repin-ui2-copies `KBLOK CONTENT k05b EXIT 1`. Dlatego zmieniono translację, a nie kopię.

2. PRZYJĘTE — bramki uruchomione, kody wyjścia w tabeli poniżej. Część nie jest zielona i nie zależy od tej rundy (c4, repin-ui2d: ten sam wynik na bazie 71ea20b1aa).
   Tabela (katalog wyników: scratchpad/karta-gates/):
   - `npm run typecheck` (tsc --noEmit): EXIT 0 (tsc.log)
   - `npm run check`: EXIT 0 (k-check2.log; po zmianie translacji)
   - `node --test` (frontend-v2): EXIT 0 (node_test.log); bramka bramki-przed-push frontend-v2-testy-node: ZIELONA
   - `npm run harness:i18n`: EXIT 0 (harness_i18n.log)
   - `node tests/bridge_contract.cjs` (pełny, z probe Tauri): EXIT 1 w pierwszym przebiegu (bridge_contract.rs:2332 — test oczekiwał `gaps == ["civBonusy"]`, a 0a418ac024 usunęło tę lukę; test był czerwony już na 71ea20b1aa); po poprawce bridge_contract.rs:2332 `gaps == []`: bramka bridge-contract-cjs ZIELONA (885 s) i bridge-contract-engine ZIELONA (cargo test --test bridge_contract, 606 s).
   - `node tools/bramki-przed-push.mjs --base 71ea20b1aa --pelne`: EXIT 2 (NIEPELNY). Zielone: git-diff-check, i18n-kod-en, bridge-contract-engine, bridge-contract-listy-komend, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, engine-inputs-clippy (fmt + clippy engine), gpu3d-lokalnie, frontend-v2-testy-node, bridge-contract-cjs, engine-clippy, engine-testy (cargo test --locked --all-targets --no-fail-fast, 2601 s), client-testy, client-clippy. Nie sprawdzono: src-tauri-clippy (brak frontend-v2/dist). Poza bramkami lokalnymi (tylko CI): frontend-v2.yml, rust-engine.yml (Windows), pełny gpu3d na lavapipe.
   - src-tauri (uzupełnienie po NIE SPRAWDZONO; po `npx vite build` we frontend-v2; toolchain domyślny): `cargo fmt --all -- --check` EXIT 0; `cargo clippy --locked --all-targets -- -D warnings` EXIT 0; `cargo test --locked --lib`: 85 passed, EXIT 0 (tauri.log).
   - `cargo fmt --all -- --check` w rust-port/engine: EXIT 0 (po formatowaniu building_card_owner_civ.rs).
   - `cargo +1.88.0 check --locked --all-targets` w rust-port/engine: EXIT 0 (msrv188.log).
   - `cargo +1.100.1 clippy --locked --all-targets -- -D warnings` w rust-port/engine: EXIT 0 (clippy1101.log); bramki engine-clippy i client-clippy: zielone.
   - renderer `cargo test --locked` w rust-port/renderer: EXIT 0 (renderer.log; wyniki 1, 6 i 4 passed, 1 ignored, bez błędów).
   - harness:c4 (`--pin-dir <edb8fb56>`): EXIT 1 — TAKI SAM wynik na bazie 71ea20b1aa: `dom-harness-c4: pin=edb8fb56 ... różnic=213 jsdomErrors=75` w obu przebiegach, lista RÓŻNICA identyczna (c4.log, c4-base.log). Nowe różnice = 0. Czerwień nie pochodzi z tej rundy i nie jest zamknięta.
   - harness:repin-ui2d (`--web-dir <07d2fbd72>`): EXIT 1 — TAKI SAM wynik na bazie: `różnic=357` w obu przebiegach (repin.log, repin-base.log). Uwaga środowiskowa: archiwum git 07d2fbd72 nie zawiera pustych katalogów `gra/src/audio/utwory/*`, więc w kopii do harnessu utworzono je ręcznie (tylko w scratchpad, nie w repo). Czerwień nie pochodzi z tej rundy i nie jest zamknięta.

3. PRZYJĘTE (lista wejść i nierozwiązane miejsce) — z częścią DO DECYZJI CZŁOWIEKA dla civBonusy.
   Wejścia karty budynku POZA panelem miasta (ownerId = wartość w `ctx` brak miasta → DEFAULT_CITY_STATE):
   - karta technologii → link do budynku: technologyAdapter.ts:188 i :292 (`kind: 'building'`), techDiscoveryNotice.ts:559/713 (karta technologii otwierana poza panelem);
   - link „poprzedni poziom” w karcie budynku: buildingAdapter.ts:245;
   - renderer.ts:610 `openEntityCard(linkKind, linkId, {mode:'dialog'})`, renderer.ts:776/778 (hover i dialog z `ctx ?? {}`), renderer.ts:61-63 (`case 'building'` → buildingAdapter(row, ctx) z ctx bez miasta).
   Ownerid tych wejść: DEFAULT_CITY_STATE, buildingAdapter.ts:199-205 (`hasCity: false`, `displayLevel: 1`, `ownerId: 0`), po translacji entityCardRules.ts:60 = 1.
   Wartości: NIEROZWIĄZANE poza otwartym panelem miasta. Cache jest napełniany tylko przez `primeBuildingCards` przy otwarciu panelu (cityPanelMount.ts:322-329), czyszczony w `end()` (cityPanelMount.ts:265), a sam mount jest ładowany leniwie (cityPanelHost.ts:61). Poza panelem `buildingCardRules` zwraca `null` (entityCardRules.ts:58-61), więc karta pokazuje UNKNOWN_VALUE w miejscu, gdzie powinna być liczba: buildingAdapter.ts:213 (`buildingCardRules(building.id, cityState)`).
   Wejścia w panelu miasta: owner zawsze 1 (cityPanelMount.ts:320 rzuca błąd dla cudzego miasta), prefetch obejmuje `ownerId: HUMAN_OWNER_ID` (cityPanelMount.ts:244 i 246). Pokryte: k05b-karty.ts:361-390 (buildBuildingDetailCard, city.ownerId), k05b-karty.ts:533 (build tab), k06b-kolejki.ts:129/190/323/618/622, k07b-p1.ts:474.
   Nierozwiązane (do zrobienia w kolejnej rundzie, wymaga decyzji o miejscu primowania): primowanie podglądu (42 zapytania `hasCity: false, displayLevel 1, ownerId 1`) poza cyklem panelu (np. przy starcie sesji i odświeżeniu stanu), bez czyszczenia przy zamknięciu panelu.
   civBonusy: pole `cityState.civBonusy` (k05b-karty.ts:371 i :369 w kopii pinowanej, buildingAdapter.ts:85, viewmodel/types.ts:1556) NIE jest czytane przez adapter karty: wartość kosztu idzie z `rules.workCost` (buildingAdapter.ts:213-216 z silnika). Pole jest martwe: w `src/ui/entityCards/buildingAdapter.ts` jest tylko deklaracja (linia 85), a adapter nie odczytuje `cityState.civBonusy` (grep po `civBonusy` w tym pliku: jedno trafienie, deklaracja). Usunięcie zmienia kopię pinowaną K05B i manifesty (zob. zarzut 1, verify-k05b-copies FAIL). Usunięte NIE zostało, bo to wymaga ponownego przypięcia kopii — DO DECYZJI CZŁOWIEKA (zgoda na zmianę kopii pinowanej i ledgera wyłączeń `tools/repin-r4-exclusions.json`).
   Legacy fallback: k05b-karty.ts:472-474 (`_legacyBuildBuildingDetailCard`, wywoływany tylko po wyjątku w k05b-karty.ts:393) nadal używa `city?.ownerId ?? 0` i `cfg.getCivBonusy`. Nie jest ścieżką karty z adaptera; zostawiono bez zmian (kopia pinowana).

4. PRZYJĘTE — jawny zapis odchyleń `civ_key_of` od `civKeyForOwnerId` (web main.ts:9813-9820):
   - web: `_menuCivIdByOwner` (main.ts:9816; wpis dla HUMAN_OWNER_PRIMARY i drugiego fotela, main.ts:10892-10893), `playerCivTypeByHuman` (main.ts:9817; ustawiane main.ts:13773), dla HUMAN_OWNER_PRIMARY `player.civType` (main.ts:9818-9819), `aiOwnerCivMap` (main.ts:9820);
   - silnik: `start_plan.ai_owners` (rust-port/engine/src/domain/diplo_list_view.rs:228-238), potem `players[].civilization`.
   - Pominięte przypadki (świadomie): drugi fotel człowieka (hotseat) — ścieżka karty we froncie tego nie używa (cityPanelMount.ts:320 odrzuca miasta innych właścicieli niż HUMAN_OWNER_ID), więc nie ma wejścia karty z tym ownerId; mapowanie właścicieli AI — ścieżka karty nie wysyła ownerId AI (panel: tylko własne miasta, poza panelem: ctx bez miasta); pusty klucz web (`''`) i brak wpisu w silniku (`None`) dają to samo: koszt neutralny.
   - Dowód: `building_card_owner_civ.rs` (owner 1 i owner 0). Porównanie testowe z webem dla AI nie zostało wykonane.

5. PRZYJĘTE — zdanie w 26-operator-r5.md (linia 27) było nieudowodnione i zostało poprawione: zamiast „Rust robi to samo (warianty hasCity=false w wektorach)” jest teraz: człowiek w silniku ma PlayerId 1, wektory hasCity=false podają civ wprost i nie sprawdzają mapowania owner->civ; dowodem mapowania jest tests/building_card_owner_civ.rs.

## Zmiany (allowlista rust-port/engine/**, src-tauri/frontend-v2/src/controller/**, runs/ tego ID)

- rust-port/engine/tests/building_card_owner_civ.rs (nowy): testy owner->civ (zarzut 1, 4).
- rust-port/engine/tests/bridge_contract.rs:2332: `gaps == []` zamiast `["civBonusy"]` (test był czerwony na 71ea20b1aa).
- rust-port/engine/tests/suites/{README.md,g01..g12.rs}: wynik `python3 tests/suites/generate.py` (rejestracja nowego pliku). Przy okazji generator dopisał do g11 `p6_stan_ulepszenia_territory.rs` (plik istniał w tests/, a nie był zarejestrowany na bazie 71ea20b1aa, `git show 71ea20b1aa:…/g11.rs` nie zawiera go) i przeniósł `p6_wire_war_stores.rs` z g11 do g12. `generate.py --check` EXIT 0.
- src-tauri/frontend-v2/src/controller/entityCardRules.ts: `engineOwnerId()`, użycie w `fromCache`.
- src-tauri/frontend-v2/src/controller/cityPanelMount.ts:246: prefetch podglądu z `HUMAN_OWNER_ID`.
- dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-KARTA-BUDYNKU-DTO-20261231/26-operator-r5.md (linia 27, zdanie poprawione), 27-evaluator-r5.md (dodany do commitu jako artefakt tej rundy), 28-obrona-r5.md (ten raport).
- Nie zmieniano: gra/, WERSJE.md, playbook.json, kopii pinowanych K05B/buildingAdapter, rust-port/engine/src/domain/building_card_view.rs.
- Brak `git add -A`; pliki dodawane po nazwie.

## Pomiary i testy (skrót)

- Test ownera: suite_g01 building_card — 2 passed (karta-t2.log). Mutacja — FAILED dla testu człowieka (karta-mut.log).
- Wektory weba: building_card_web_vectors — w bramce engine-testy (zielona).
- Prefetch (zarzut 2 kryterium 3 z dispatchu): nie mierzono ponownie w tej rundzie; pomiar Operatora (42 zapytania, 2,33 ms, release, silnik) pozostaje bez zmian.

## BLOKADY

1. Podgląd karty poza otwartym panelem miasta: wartości nierozwiązane (buildingAdapter.ts:213, entityCardRules.ts:58-61); potrzebna decyzja o miejscu primowania (zarzut 3).
2. Usunięcie civBonusy: wymaga ponownego przypięcia kopii K05B i ledgera (DO DECYZJI CZŁOWIEKA).
3. harness:c4 (EXIT 1) i harness:repin-ui2d (EXIT 1): czerwone również na bazie 71ea20b1aa, identyczne różnice; poza zakresem tej rundy, wymagają decyzji, czy akceptować je jako znane.
4. bramki-przed-push: EXIT 2 (NIEPELNY): src-tauri-clippy nie była sprawdzona przez bramkę (brak dist); sprawdzono ręcznie (zielona). Części tylko-CI nie uruchomiono.

## NASTĘPNY KROK

Decyzja właściciela (nie technika): (a) czy primować podgląd karty poza panelem w tej gałęzi (zarzut 3, wartości poza panelem); (b) czy zgodzić się na ponowne przypięcie kopii K05B, żeby usunąć martwe civBonusy; (c) czy harness c4 i repin-ui2d (czerwone na bazie) traktować jako znane. Po decyzji: Evaluator i Final Control rundy 6 z tym samym ID. Bez integracji i bez deployu.

RUNDY: 5/10
DEPLOY/PUSH: NIE WYKONANO
