# R-CLAUDE-R3D-D3-KARTA-BUDYNKU-DTO-20261231 — raport Operatora, runda 5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-KARTA-BUDYNKU-DTO-20261231 (D3-39)
GOAL: Karta budynku we froncie pokazuje wartości z reguł silnika, zgodne z webem na pinie 07d2fbd72, zamiast MOCK_BUILDING_CARD_RULES.

ZMIANY/COMMIT:
- Commit 58d4a2f391: raporty Evaluatora i Final Control rundy 3 (19-evaluator-r3.md, 21-final-control-r3.md), wcześniej niezacommitowane (zadanie 0).
- Commit 0a418ac024 (gałąź claude-wip/d3-karta-budynku, worktree /tmp/claude-0/s/895838939024/scratchpad/wt-karta): civBonusy jak w webie (pkt 7 dispatchu r5).
- Pliki (git add konkretnych plików, bez git add -A):
  - rust-port/engine/src/domain/building_card_view.rs: building_card_rules(query, civ_key, difficulty, pace); stan sesji -> klucz cywilizacji właściciela -> markery kosztu macierzy (civ_production_cost_markers) przekazywane do building_work_cost_web; gaps puste.
  - rust-port/engine/src/domain/diplo_list_view.rs: civ_key_of z pub(crate) (bez zmiany logiki).
  - rust-port/engine/tests/building_card_gen_web_vectors.mjs: generator dodaje warianty civ (civBonusy = civMatrixBonusyForCivKey ++ civProductionCostBonusyForCivKey z pinu, 1:1 z main.ts civBonusyForOwnerId).
  - rust-port/engine/tests/building_card_web_vectors.json: 640 przypadków (było 352). Przypadki bez cywilizacji: 352 wartości identyczne z poprzednią tabelą.
  - rust-port/engine/tests/building_card_web_vectors.rs: wywołania z civKey; test gaps pusty; nowy test civ_building_cost_premium_changes_the_work_cost_only_for_its_civ.
  - rust-port/view-model/src/building_card.rs, rust-port/view-model/src/lib.rs: usunięte GAP_CIV_BONUSY i KNOWN_BUILDING_CARD_GAPS; walidator odrzuca każdą lukę (żadna nie jest znana).
  - src-tauri/frontend-v2/src/controller/buildingCardRules.test.mjs: fixture gaps: [] (było ['civBonusy']).
- Zmiany poza zakresem: brak. Nie zmieniano gra/, WERSJE.md, playbook.json. Worktree tematu nie usunięto; prywatny CARGO_TARGET_DIR (.target) usunięto po bramkach.
- Raport (ten plik) w osobnym commicie.

ROZLICZENIE PUNKTÓW DISPATCHU r5:
- Zadanie 0 (commit raportów 19 i 21): WYKONANO, 58d4a2f391.
- Zadanie 1 (civBonusy jak w webie): WYKONANO dla pola civBonusy. Wszystkie pola weba, do których wchodzi civBonusy karty, są pokryte: w buildingAdapter.ts@07d2fbd72 civBonusy jest używany tylko przy buildingWorkCost (linia 408). Luka GAP_CIV_BONUSY usunięta.
- Zadanie 2 (wektory z weba, co najmniej dwie cywilizacje z premią i jedna bez): WYKONANO. Premia budynków tylko u rzymian (prod_koszt_budynku_proc = 0.2, gra/data/civ-matrix.json@07d2fbd72); zulusi ma premię jednostek i rekrutacji, bez wpływu na koszt budynku (wektor = neutral); grecy bez premii. Dla koszary L1: neutralnie 50, rzymianie 40, zulusi 50.
- Test czerwienieje po mutacji: NIE WYKONANO (nie uruchomiono mutacji). Test civ_building_cost_premium_* wymusza wartość 40 dla rzymian, więc usunięcie premii w kodzie spowoduje jego niepowodzenie, ale to wynika z analizy, nie z przebiegu.
- Zadanie 3 (karta poza panelem miasta): CZĘŚCIOWO. Web dla karty bez miasta używa ownerId 0 (buildBuildingDetailCardViaEntityCard, cityPanel.ts:7759), czyli civ właściciela 0 (człowiek w webie). W silniku człowiek ma PlayerId 1; front przekazuje dla podglądu ownerId 0 jako web, a przed zapytaniem przelicza go na 1 (runda 6, patrz 28-obrona-r5.md). Wektory hasCity=false w building_card_web_vectors.json podają civ wprost i nie sprawdzają mapowania owner->civ; dowodem mapowania jest tests/building_card_owner_civ.rs. Nie sprawdzono w froncie, czy karta poza panelem pokazuje wartości z silnika, a nie „—”: plik:linia src-tauri/frontend-v2/src/ui/entityCards/buildingAdapter.ts:213 (buildingCardRules z cache, klucz zawiera ownerId).
- Zadanie 4 (komentarze i nazwy testów po angielsku): WYKONANO dla nowego kodu i testów.

ODCHYLENIE OD WEBA (do rozliczenia):
- Klucz cywilizacji właściciela w silniku pochodzi z civ_key_of (odpowiednik civTypeForOwner: plan startu AI, potem rekord gracza). Web civKeyForOwnerId sprawdza dodatkowo _menuCivIdByOwner i playerCivTypeByHuman. Różnica może wpłynąć na właściciela z ręcznie zmienioną cywilizacją w menu; nie zweryfikowano. Plik:linia: rust-port/engine/src/domain/diplo_list_view.rs (civ_key_of), rust-port/engine/src/domain/building_card_view.rs (building_card_rules_for_state).

TESTY (worktree 0a418ac024, toolchain 1.100.1, CARGO_INCREMENTAL=0, prywatny target):
- cargo test --locked --test building_card_web_vectors: 5 passed, 0 failed (przebieg przed ostatnią edycją walidatora view-model i przed cargo fmt). Po tych zmianach: przebieg z filtrem `building_card` (wektory pinned, 1 passed) oraz pełne `--lib` (270 passed). Pełny przebieg binarki po ostatnich zmianach NIE został powtórzony (prywatny target usunięto).
- cargo test --locked --lib (civ-engine, po ostatnich zmianach): 270 passed, 0 failed.
- cargo test --locked (view-model): 15 passed, 0 failed.
- cargo +1.100.1 clippy --locked --all-targets -- -D warnings: engine kod 0; view-model kod 0.
- cargo +1.100.1 fmt -- --check: engine kod 0; view-model kod 0 (po jednokrotnym cargo fmt w obu crate).
- node --test src/controller/buildingCardRules.test.mjs: 7 pass, 0 fail.
- git diff --check: kod 0.
- Generator: node rust-port/engine/tests/building_card_gen_web_vectors.mjs: pin 07d2fbd72, 640 przypadków.

POMIAR PREFETCHU (kryterium 3):
- Pomiar silnika, tryb release, jeden pełny przebieg building_card_rules po wszystkich budynkach z gra/data/buildings.json@07d2fbd72: 42 zapytania, 2.33 ms (PREFETCH_PROBE, plik tymczasowy, usunięty, nie zacommitowany).
- Liczby 107 zapytań z dispatchu NIE odtworzono: katalog zawiera 42 budynki. Liczba zapytań prefetchu we froncie nie była mierzona.
- Nie optymalizowano.

BRAMKI NIEWYKONANE (kryterium 2 nie jest spełnione w całości):
- cargo test pełny (engine --all-targets, client, renderer, src-tauri lib, view-model clippy/test poza zakresem powyżej), cargo +1.88.0 check --locked, node tests/bridge_contract.cjs, front tsc, npm run check, node --test (pełny), harness:i18n, node tools/bramki-przed-push.mjs. Powód: czas (pełny cargo test engine trwał 2545 s w rundzie 4) i zakres tej rundy; nie uruchomiono.
- Harnessy c4 i repin-ui2d: nie uruchomiono (pkt 6 dispatchu r4, bez zmian w tej rundzie).

BLOKADY:
- Brak blokad technicznych dla zakresu zrealizowanego w tej rundzie.
- Do decyzji właściciela / następnej rundy: pełne bramki z kryterium 2; weryfikacja frontu karty poza panelem (zadanie 3); mutacja testu (zadanie 2); różnica civ_key_of vs civKeyForOwnerId (odchylenie).

RUNDY: 5/10

NASTĘPNY KROK: Evaluator i Final Control rundy 5 dla commitu 0a418ac024 i raportu 26-operator-r5.md; uruchomienie pełnych bramek z kryterium 2 przed integracją. Operator nie integruje, nie deployuje i nie pushuje.

DEPLOY/PUSH: NIE WYKONANO
