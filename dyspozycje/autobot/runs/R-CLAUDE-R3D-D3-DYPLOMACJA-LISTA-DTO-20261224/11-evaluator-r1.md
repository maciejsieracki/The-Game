STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-DYPLOMACJA-LISTA-DTO-20261224 (D3 poz. 28, DYPLOMACJA-LISTA-DTO), runda 1/5
GOAL: Front dostaje z silnika, dla aktywnego fotela, listę poznanych państw z progiem relacji, zaufaniem i respektem w obie strony oraz danymi linii listy, z wartościami jak w webie; czego silnik nie zna, jest nazwane w `gaps`.
ZMIANY/COMMIT: ocena commita 2327ededd74307acdf97eec1989acb9c9d39e959 (gałąź claude-wip/d3-dyplo, baza 2242ee736). Nic nie poprawiałem i nie commitowałem. Allowlista: diff obejmuje 17 plików, wszystkie w allowliście dispatchu (view-model/src/diplo_list.rs, lib.rs; view-model/tests/diplo_list_dto.rs; engine/src/domain/diplo_list_view.rs, mod.rs; engine/src/bridge.rs; engine/tests/bridge_contract.rs, diplo_list_view.rs, diplo_list_web_vectors.rs, diplo_list_gen_web_vectors.mjs; frontend-v2 controller bridgeTypes.ts, bridgeTypes.typetest.ts, commands.ts, diploList.ts, diploList.test.mjs, turnEvents.test.mjs) plus 10-operator-r1.md w runDir. Poza allowlistą: brak. Zmiany w istniejących liniach ograniczone do wymuszonych kompilacją (`diplo_list: None` w literałach BridgeResponse, rozmiar COMMAND_KINDS 27→28, import) i do testu zgodności luk w turnEvents.test.mjs. `git diff --check` czysty.
TESTY (świeży worktree @ 2327ededd, usunięty po ocenie; CARGO_TARGET_DIR poza repo, usunięty):
- view-model: cargo test wszystkie zielone (diplo_list_dto 13/13); cargo clippy --all-targets -D warnings rc=0; cargo fmt --check rc=0.
- engine: cargo test --lib 243 passed; --test bridge_contract 63 passed (w tym unit testy bridge.rs przez path-include); diplo_list_view 11 passed; diplo_list_web_vectors 4 passed; turn_events_web_vectors 8 passed; city_panel_web_vectors 2 passed. cargo clippy --all-targets -D warnings rc=0; cargo fmt --check rc=0.
- front (npm ci --ignore-scripts w worktree): tsc --noEmit rc=0; npm run check rc=0; node --test wszystkich 60 plików *.test.mjs z src i tools: 539 testów, 538 pass, 0 fail, 1 skipped (istniejący, on-demand).
- Wektory z webu: uruchomiłem diplo_list_gen_web_vectors.mjs na pinie 07d2fbd72. Tabele w diplo_list_web_vectors.rs zgadzają się z wyjściem generatora co do wartości: WEB_TIERS 792/792, WEB_ZAUFANIE 10/10, WEB_PARTNERS 3 przypadki, WEB_KOLOR 10/10. Generator czyta gra/ wyłącznie przez git show.
- Mutacja kontrolna (M1: tier 4 bez sojuszu zostaje 4): test high_score_without_alliance_deal_shows_tier_three czerwony. Plik przywrócony, cmp identyczny.
- Testy przez most: diplo_list_follows_the_active_seat (bridge.rs:3388) sprawdza tylko viewer_owner_id (1 vs 2). Perspektywa per fotel jest sprawdzona na poziomie domeny (diplo_list_view.rs:165), nie przez most.
BLOKADY: brak blokad technicznych. Powody FAIL są w ustaleniach 1-2 (kryterium 6 i nazwanie luki dla isCityState).
RUNDY: 1/5. Ostatni werdykt: FAIL. Decyzja właściciela nie jest wymagana.

## TABELA KRYTERIÓW (dispatch 1-10)
1. Tabela NAJPIERW w 10-operator-r1.md: jest. Wiersz 3 (isCityState) i wiersz 6 są opisane zbyt pewnie, zob. ustalenia 1-2.
2. Jedna komenda, DTO w view-model, stan bez zmian, CONTRACT_VERSION bez zmian: SPEŁNIONE (test building_the_list_does_not_change_the_state, handle_answers_the_diplo_list_read_only).
3. Liczby i identyfikatory w DTO, formatowanie we froncie, pole bez danych pominięte: SPEŁNIONE. Front formatDiploCivListLines, tierLabel, treatyDisplayLabel, formatRelationRow zgodne z liniami pinu (diplomacy-display.ts:701, diplomacyPanel.ts:137, diplomacy-display.ts:358, diploListHud.ts:376-380).
4. Tajność: SPEŁNIONE. Kontakty z klucza war.opaque diplomaticallyDiscoveredOwners, brak klucza = pusta lista, luka kontaktyDyplomatyczne nazwana. Klucz czyta też turn_war_pipeline.rs:231.
5. Próg, zaufanie, respekt: próg i zaufanie SPEŁNIONE (display_tier zgodne z relationTierDisplay, diplomacy.ts:1550). Respekt: luka respektKierunkowy nazwana, co dispatch dopuszcza, bo silnik trzyma jedną wartość Relation::respect. Uwaga: DTO nie niesie nawet tej jednej wartości. Web liczy ourRespekt i theirRespekt z potęgi efektywnej (main.ts:2895, computeRespekt diplomacy.ts:1681), więc jedna wartość nie byłaby równoważna. Akceptuję, bez ustalenia.
6. Wektory z kodu weba: CZĘŚCIOWO. Progi, wojna, sojusz, partnerzy, kolejność listy, linie karty są pokryte. Miasto-państwo nie jest: generator nie ładuje gra/src/game/display-names.ts (isOwnerClusterCityState, linia 50). Raport oznacza kryterium jako PRAWDA, co jest zawyżone. Zob. ustalenie 2.
7. Test przez most, dwa fotele: CZĘŚCIOWO, zob. ustalenie 3.
8. Mutacje: M1 potwierdzona w tej ocenie. Operator podał M1-M5; nie powtarzałem pozostałych.
9. Dekoder i typ we froncie z testem: SPEŁNIONE (36 testów w diploList.test.mjs i turnEvents.test.mjs zielone, typetest zielony).
10. Test zgodności listy luk z plikiem Rust: SPEŁNIONE dla D3-28 (diploList.test.mjs) i dla D3-27 (turnEvents.test.mjs). Parzystości listy typów traktatów nie ma, zob. ustalenie 6.

## USTALENIA
1. [important] Nienazwana luka dla isCityState. Plik: rust-port/engine/src/domain/playable_owner_labels.rs:70 przekazuje `cities: None` do is_owner_cluster_city_state (state.rs:1563). Web ownerCityStateOpts() (gra/src/main.ts:10388-10393) przekazuje też `cities` i rozpoznaje miasto-państwo po per-city startCityState. Port tego pola nie ma w stanie sesji (rust-port/engine/src/domain/ai_turn_profile.rs:25 to dokumentuje). Skutek: właściciel rozpoznany tylko przez startCityState dostaje isCityState=false (diplo_list_view.rs:63), trafia przed miasta-państwa i nie ma luki w KNOWN_DIPLO_LIST_GAPS (rust-port/view-model/src/diplo_list.rs:52-64). Oczekiwana poprawka: dodać nazwaną lukę (np. `flagaMiastaPanstwaStartowa`) w view-model/src/diplo_list.rs (stała GAP_, tablica [&str; 11] do 12, DIPLO_LIST_GAPS w doc), w diplo_list_view.rs (doc), w diploList.ts:16-45 (KNOWN_DIPLO_LIST_GAPS), w teście parzystości i w typetest. Zmienić wiersz 3 raportu z PODAJE na LUKA. Alternatywnie wykazać na stanie portu, że taki właściciel nie może istnieć, i to zapisać.
2. [important] Kryterium 6 nie spełnione dla miasta-państwa. Plik: rust-port/engine/tests/diplo_list_gen_web_vectors.mjs:29-37 (REAL) i :89 (lista ładowanych modułów). Dodać gra/src/game/display-names.ts i wyeksportować wektory isOwnerClusterCityState (ownerId<=0; simplifiedOwners; typCopyOwners; cities z startCityState; brak wszystkich). Dodać test po stronie Rust obejmujący playable_owner_labels.rs:73. Ten wektor ujawni ustalenie 1. Jeśli operator nie chce tego dodawać w tej rundzie, zmienić status kryterium 6 w raporcie na CZĘŚCIOWO i ująć to w luce, zamiast PRAWDA.
3. [nit] Test mostu tylko na viewer_owner_id. Plik: rust-port/engine/src/bridge.rs:3388-3406 (diplo_list_follows_the_active_seat) porównuje wyłącznie viewer_owner_id. Raport twierdzi „różne perspektywy” na poziomie mostu; to nie jest tam sprawdzone. Oczekiwana poprawka: dodać asercję na polu wpisu, które różni się między fotelami dla fixture (np. war_partner_ids albo tier), albo zmienić zdanie w raporcie.
4. [nit] Martwy link w dokumentacji. Plik: rust-port/view-model/src/diplo_list.rs:153 odwołuje się do [`DIPLO_LIST_GAPS`]. Poprawka: [`KNOWN_DIPLO_LIST_GAPS`].
5. [nit] Nieistniejąca nazwa testu w komentarzu. Plik: src-tauri/frontend-v2/src/controller/bridgeTypes.typetest.ts:160 podaje `diplo_list_dispatch_is_read_only_and_answers_the_list`. Taki test nie istnieje. Właściwy: handle_answers_the_diplo_list_read_only (bridge.rs, moduł city_panel_bridge_tests). Poprawka: poprawić komentarz.
6. [nit] Brak testu parzystości typów traktatów. Plik: rust-port/view-model/src/diplo_list.rs:71 (DIPLO_LIST_TREATY_KINDS) i src-tauri/frontend-v2/src/controller/diploList.ts:59 (DIPLO_TREATY_KINDS), :77 (TREATY_LABEL). Kryterium 10 obejmuje tylko luki. Poprawka: test czytający listę z pliku Rust, na wzór testu luk.

## NOTATKI (poza zakresem tematu, bez wymogu poprawki w tej rundzie)
- Alias serde "umowa_handlowa" w rust-port/engine/src/domain/diplomacy.rs (poza allowlistą, D6) zawsze mapuje na TradeRoute. Web (diplomacy-treaties.ts:225-229, migrateLegacyHandelRodzaj) migruje według ładunku na wymianę albo szlaki. Dla starych zapisów z ładunkiem wymiany etykieta chipa może się różnić. Kandydat do osobnego tematu.
- Akceptuję brak respektu w DTO (luka respektKierunkowy) i puste listy przy braku kontaktów, zgodnie z dispatchem.
- Commit message używa stopki bez nazwy modelu, zgodnie z rozstrzygnięciem w dispatchu. Nie zgłaszam.

## NASTĘPNY KROK
Obrona/Operator, runda 2 tego samego ID i tej samej gałęzi: ustalenia 1-2 (merytoryczne), 3-6 (drobne). Potem Evaluator r2 i Final Control. Nie integrować przed PASS.

## DEPLOY/PUSH: NIE WYKONANO
Bez pushu, merge, PR, deployu i uruchamiania natywnej aplikacji. Worktree oceny usunięty, target poza repo usunięty.
