# R-CLAUDE-R3D-D3-KARTA-BUDYNKU-DTO-20261231 — raport Evaluatora, runda 5

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-KARTA-BUDYNKU-DTO-20261231 (D3-39)
GOAL: Karta budynku we froncie pokazuje wartości z reguł silnika, zgodne z webem na pinie 07d2fbd72, zamiast MOCK_BUILDING_CARD_RULES.

OCENIANY COMMIT: 71ea20b1aa097c2bc64c232884acece0767a9d63 (claude-wip/d3-karta-budynku). Baza rundy: 273ecc14d7 (dispatch r5). Zakres: 0a418ac024 (civBonusy), 58d4a2f391 (raporty 19 i 21), 71ea20b1aa (raport Operatora 26).

ZMIANY/COMMIT (allowlista):
- Diff względem 273ecc14d7 dotyka wyłącznie plików z allowlisty: rust-port/engine/src/domain/building_card_view.rs, rust-port/engine/src/domain/diplo_list_view.rs, rust-port/engine/tests/building_card_gen_web_vectors.mjs, rust-port/engine/tests/building_card_web_vectors.json, rust-port/engine/tests/building_card_web_vectors.rs, rust-port/view-model/src/building_card.rs, rust-port/view-model/src/lib.rs, src-tauri/frontend-v2/src/controller/buildingCardRules.test.mjs, runs/ tego ID.
- Brak zmian w gra/, WERSJE.md, playbook.json. `git diff --check` dla zakresu: kod 0.
- Trailer commitów: "Co-Authored-By: Claude <noreply@anthropic.com>" plus linia Claude-Session; zgodne z dispatchem.

TESTY (Evaluator, własny worktree na 71ea20b1aa, usunięty po ocenie):
- Generator web vectors: `node rust-port/engine/tests/building_card_gen_web_vectors.mjs` z pinem 07d2fbd72 daje plik BAJT-W-BAJT identyczny z committowanym building_card_web_vectors.json (640 przypadków: 352 bez civ, po 96 dla rzymianie, zulusi, grecy). Wektory pochodzą z weba przez git show, nie są wpisywane ręcznie.
- `cargo test --locked --test building_card_web_vectors` (CARGO_INCREMENTAL=0, prywatny target): 5 passed, 0 failed.
- Mutacja: w building_card_view.rs `civ_cost_markers_for` zwrócono Vec::new() (usunięcie premii). Wynik: FAILED dla building_card_rules_match_pinned_web_vectors i civ_building_cost_premium_changes_the_work_cost_only_for_its_civ. Mutacja cofnięta (git checkout), worktree usunięty.
- Potwierdzenie parytetu klucz->koszt z webem: web civMatrixCostDiscount bierze tylko markery matrixParamId 'prod_koszt_budynku_proc'/'prod_koszt_jednostki_proc'; w gra/src/game/civ-bonuses.ts@07d2fbd72 żaden wpis civMatrixBonusyForCivKey nie ma tych id (jest walka_koszt_rekrutacji_proc, które nie wpływa na buildingWorkCost). Zatem przekazanie samych markerów daje ten sam work cost. Web buildingAdapter.ts@07d2fbd72 używa civBonusy tylko na linii 408 (buildingWorkCost) — twierdzenie Operatora zgodne z kodem.
- NIE uruchomiono (kryterium 2): pełne cargo test (engine, client, renderer, src-tauri lib), cargo fmt i clippy -D warnings, cargo +1.88.0 check, node tests/bridge_contract.cjs, front tsc, npm run check, node --test, harness:i18n, node tools/bramki-przed-push.mjs, harnessy c4 i repin-ui2d. Operator również ich nie uruchomił (raport 26, sekcja BRAMKI NIEWYKONANE).

KRYTERIA KOŃCA (dispatch r5):
1. Wartości karty dla cywilizacji z premią równe webowi (wektory zielone, mutacja czerwona): SPEŁNIONE dla ścieżki klucz cywilizacji -> karta. NIESPEŁNIONE dla ścieżki właściciel -> cywilizacja -> karta (patrz ustalenie 1).
2. Bramki zielone: NIESPEŁNIONE. Sprawdzono tylko building_card_web_vectors. Reszta bramek nie była uruchomiona przez Operatora ani Evaluatora.
3. Pomiar prefetchu: wykonany przez Operatora (42 zapytania, 2,33 ms, release, pomiar silnika). Liczba 107 z dispatchu nie została odtworzona (katalog ma 42 budynki); Operator to opisał. Pomiar czasu prefetchu po stronie frontu nie został wykonany.

USTALENIA:

1. [ważne] Premia cywilizacji nie działa dla zapytania z owner_id 0 (karta bez miasta / podgląd).
   - Miejsce: rust-port/engine/src/domain/building_card_view.rs:265-267 (`building_card_rules_for_state`: `owner = u64::try_from(query.owner_id)` -> `civ_key_of(state, id)`), rust-port/engine/src/domain/diplo_list_view.rs:228-238 (`civ_key_of` szuka gracza po PlayerId, bez specjalnego traktowania właściciela 0).
   - Fakty: front dla karty bez miasta wysyła ownerId 0 (src-tauri/frontend-v2/src/controller/cityPanelMount.ts:236 prefetch `hasCity: false, ownerId: 0`; src-tauri/frontend-v2/src/ui/cityPanel/k05b-karty.ts:360-364 `ownerId = city?.ownerId ?? 0`). Web dla ownerId 0 (HUMAN_OWNER_PRIMARY === 0, gra/src/main.ts:13747 i 44466) zwraca civKeyForOwnerId(0) = cywilizacja człowieka, więc civBonusy są niepuste (main.ts:9813-9846). W silniku człowiek ma PlayerId 1 (rust-port/engine/src/domain/playable.rs:88 HUMAN_PLAYER_ID = 1; turn_war_inputs.rs:82 HUMAN_OWNER_ID = 1), a w player.rs:16 HUMAN_OWNER_PRIMARY = PlayerId 0 — dwie różne stałe. Przy owner 0 `civ_key_of` nie znajduje gracza (chyba że plan startu ma wpis ai_owners o id 0) i zwraca None.
   - Skutek: podgląd karty budynku bez miasta dla człowieka-Rzymianina pokazuje koszt 50 (neutralnie), a web 40. Wektory tego nie wykrywają, bo wywołują building_card_rules z civKey podanym wprost, a nie przez owner->civ.
   - Oczekiwana poprawka: ustalić jednoznacznie, jakiego id właściciela używa front i silnik dla człowieka (0 czy 1) i zmapować owner->civ tak jak web (civKeyForOwnerId, w tym dla owner 0). Dodać test na building_card_rules_for_state z PlayableState, w którym człowiek ma cywilizację z premią, dla owner_id 0 i owner_id 1 (oczekiwane 40 dla koszary L1, normal/niski). Test musi czerwienieć po usunięciu mapowania.
   - Status: PLAUSIBLE. Wynikało z czytania kodu; nie uruchomiono testu na PlayableState.

2. [ważne] Bramki kryterium 2 nie zostały uruchomione (ani przez Operatora, ani przez Evaluatora).
   - Oczekiwana poprawka: przed integracją wykonać pełny zestaw z dispatchu r5 (cargo test engine/client/renderer/src-tauri lib, fmt, clippy -D warnings na 1.100.1, cargo +1.88.0 check --locked, bridge_contract.cjs, front tsc, npm run check, node --test, harness:i18n, tools/bramki-przed-push.mjs z zapisanym kodem wyjścia). Harnessy c4 i repin-ui2d także, jeśli dotyczą zmienionych plików.

3. [ważne] Zadanie 3 dispatchu (karta poza panelem miasta) nie jest zrealizowane.
   - Operator oznaczył je jako CZĘŚCIOWO. Wynik: nie sprawdzono, czy karta poza panelem pokazuje wartości z silnika, czy UNKNOWN_VALUE. Kod: src-tauri/frontend-v2/src/ui/entityCards/buildingAdapter.ts:213 (`buildingCardRules(building.id, cityState)`), src-tauri/frontend-v2/src/controller/entityCardRules.ts:36-48 (klucz cache zawiera ownerId; brak wpisu -> null -> UNKNOWN_VALUE). Prefetch (cityPanelMount.ts:226-240) obejmuje tylko ownerId 1 (miasto) i 0 (podgląd). Karty dla miast innych właścicieli dostaną null.
   - Oczekiwana poprawka: wskazać w raporcie, które wejścia pokazują kartę poza panelem i z jakim ownerId; dla każdego wejścia albo podać wartości z silnika (z prefetchem dla tego ownerId), albo zapisać plik:linia jako nierozwiązane. Dodatkowo potwierdzić, czy cityState.civBonusy z k05b-karty.ts:369 (`cfg.getCivBonusy`) jest jeszcze potrzebne; adapter już go nie używa do kosztu, więc to martwe pole do usunięcia albo do opisania.

4. [nit] Odchylenie civ_key_of vs civKeyForOwnerId (opisane przez Operatora, nieweryfikowane) nie pokrywa `_menuCivIdByOwner`, `playerCivTypeByHuman` i pola `player.civType`. Oczekiwana poprawka: porównanie testowe z webem (zob. ustalenie 1) albo jawny zapis w raporcie, który przypadek jest pominięty.

5. [nit] Raport Operatora twierdzi, że "Rust robi to samo (warianty hasCity=false w wektorach)". Wektory nie sprawdzają mapowania owner->civ, więc to twierdzenie nie jest dowodem (zob. ustalenie 1). Oczekiwana poprawka: poprawić zdanie w raporcie 26-operator-r5.md albo dodać dowód.

6. [nit] Komentarz w building_card_view.rs:350-353 i wpis `civ_cost_markers_for` (linia ~424) wspominają, że pusty klucz daje brak markerów. Zgodne z web, bez zastrzeżeń.

WERDYKT: FAIL. Kryterium 1 jest spełnione dla ścieżki klucz->karta (wektory 640/640 odtwarzalne z pina, mutacja czerwona), ale ścieżka właściciela 0 (podgląd karty bez miasta) rozjeżdża się z webem (ustalenie 1, PLAUSIBLE). Kryterium 2 nie zostało spełnione (bramki niewykonane). Kryterium 3 jest spełnione częściowo. Wada w zakresie tematu, defenseNeeded=true.

RUNDY: 5/10

NASTĘPNY KROK: Operator rundy 6 (ten sam ID): (1) ustalić id właściciela człowieka i dodać test owner->civ dla owner 0 i 1; (2) rozstrzygnąć zadanie 3 z plikami:liniami; (3) uruchomić pełne bramki z kryterium 2 i zapisać kody wyjścia; (4) wyczyścić martwe civBonusy w cityState, jeśli nieużywane. Potem Evaluator i Final Control rundy 6. Bez integracji i bez deployu.

DEPLOY/PUSH: NIE WYKONANO
