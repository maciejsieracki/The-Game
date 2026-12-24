# 17 — Final Control, runda 2/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-WYDARZENIA-TURY-DTO-20261224
GOAL: front dostaje z silnika listę wydarzeń tury aktywnego fotela w kolejności i z treścią jak w webie (`collectTurnEventsUncached`, pin 07d2fbd72); heks i akcja kamery tylko tam, gdzie web je ustawia; każde źródło bez danych w stanie jest nazwane w `gaps`.

ZMIANY/COMMIT: Final Control nic nie zmienia i nic nie commituje. Ocena stanu 84819442c1a72de652635bda7716bbfee3c63370 (gałąź claude-wip/d3-wydarzenia), worktree świeży, detached, usunięty po pracy. Zakres względem merge-base 915d29ee5 = 20 plików, wszystkie w allowliście z dispatchu (rust-port/view-model/src i tests, rust-port/engine/src/domain + bridge.rs, rust-port/engine/tests, src-tauri/frontend-v2/src/controller, katalog runs tematu). Poza zakresem: brak zmian w gra/, WERSJE.md, playbook.json, playable.rs, save_load.rs, city_capture_apply.rs, siege_capture_events.rs, render_frame.rs, improvement_build.rs, map_view.rs, render_payload.rs, city_panel.rs, ui/**, main.ts, renderer. Katalog runs czytany tylko przez `git show` dla 00-dispatch.md i 12a-rozstrzygniecie-r2.md (wskazane w zleceniu); reszty raportów FC nie czytał.

TESTY (wyniki na 84819442c):
- view-model: `cargo test` wszystkie binarki 0 failed (w tym turn_events_dto 11 passed); `cargo fmt --check` OK; `cargo clippy --all-targets -- -D warnings` OK.
- engine: `cargo test --lib` 243 passed; `--test bridge_contract` 60 passed (w tym 3 testy mostu turn events); `--test turn_events_web_vectors` 8 passed; `--test city_panel_web_vectors` 2 passed; `--test unit_card_web_vectors` 3 passed; `--test r3d_sejw_stan_3d` 36 passed; `cargo fmt --check` OK; `cargo clippy --all-targets -- -D warnings` OK.
- client: `cargo check --all-targets` OK.
- src-tauri: `cargo check --lib` OK.
- frontend-v2: `npm ci` OK (53 pakietów); `tsc --noEmit` OK; `npm run check` OK; `node --test` wszystkich 52 plików `*.test.mjs` z src i tools: 447 pass, 0 fail; w tym turnEvents.test.mjs 15 pass.
- Wektory: `node rust-port/engine/tests/turn_events_gen_web_vectors.mjs` (pin 07d2fbd72) daje 6 przypadków; tabela WEB_CASES w turn_events_web_vectors.rs jest identyczna z wyjściem generatora (porównanie skryptem: writes, currentTurn i webLiveIds).
- `git diff --check 915d29ee5 HEAD`: czysto.
- merge-tree: `git merge-tree --write-tree 84819442c… rust-port-wip/civ3-claude-20261220` (017eafde0): bez konfliktów. Uwaga: 915d29ee5 nie jest przodkiem 017eafde0 (wip przesunął się od bazy tematu).
- Mutacje (kryterium 8), każda w turn_events_view.rs, plik przywrócony z kopii (cmp identyczne, git status czysty):
  - M1 odwrócona kolejność (`.rev()` po iter): czerwone turn_events_match_the_web_on_every_vector, empty_subtitle_and_false_negative_are_omitted_not_written_as_zero, the_limit_is_eight_even_when_the_log_holds_more, handle_answers_the_turn_events_read_only.
  - M2 brak wygasania (usunięty filtr turn_created >= tura): czerwone turn_events_match_the_web_on_every_vector, expired_entries_are_left_out_and_do_not_use_up_the_limit, handle_answers_the_turn_events_read_only.
  - M3 usunięta luka (gaps = KNOWN_TURN_EVENTS_GAPS[..20], bez limitWspolnyDziennika): czerwone every_answer_names_every_gap_in_table_order_even_the_empty_one, the_shared_limit_is_always_named_as_a_gap, validation_rejects_an_unknown_gap_and_a_false_negative, handle_answers_the_turn_events_read_only, get_turn_events_wire_shape.

KRYTERIA KOŃCA (K1): źródła: dispatch (kryteria 1-9) i rozstrzygnięcie 12a (kryterium 7 w brzmieniu r2).

| # | kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|---|
| 1 | Tabela z „NAJPIERW” w raporcie, wszystkie źródła weba | Tabela leży w katalogu raportów, którego FC nie czyta (zlecenie). Sprawdzone tylko tezy o liniach źródłowych z zarzutu 1: `git show 07d2fbd72:gra/src/main.ts` + grep wszystkich zapisów `unshift`/`length`/`=` dla pięciu dzienników i `applyFarmAssignHints` — zgodne z odpowiedzią (patrz niżej). | NIEMIERZALNE W ZLECENIU (osobno, patrz BLOKADY); częściowo potwierdzone |
| 2 | Jedna komenda odczytu w moście i DTO w view-model; stan bez zmian; kontrakt addytywny | `grep GetTurnEvents` — 1 wariant `EngineCommand`; `TurnEventsDto`/`TurnEventDto` w rust-port/view-model/src/turn_events.rs; test handle_answers_the_turn_events_read_only asserts stanu przed = po i brak StateChanged; `CONTRACT_VERSION = 1` (bridge.rs:23, jak w 915d29ee5); usunięte linie w diffie: reformat importu, licznik COMMAND_KINDS 26→27 (bridge_contract.rs:34), licznik typetest 24→25; bridge_contract 60 passed | SPEŁNIONE |
| 3 | DTO niesie pola z pokryciem; brak danych = pominięte, nigdy zero; heks/akcja nie dokładane bez webu | TurnEventDto: id, icon, title, kind, turnCreated (wymagane), subtitle (Option, skip), negative (Option<bool>, tylko Some(true)); testy empty_subtitle_and_false_negative... i wire_shape (brak hex, cityId). Web zapisy kart zdobycia/eliminacji (main.ts:10591, 10707) ustawiają tylko id, icon, title, subtitle, kind, negative, turnCreated — więc blocking, hex, cityId, ownerId, action, important nie mają pokrycia i są w luce `polaWpisu`. Brak propozycji heksu w kodzie (patrz NOTA 2). | SPEŁNIONE (z uwagą 2) |
| 4 | Źródła bez stanu w `gaps`; bez nowych zapisów silnika; zdarzenia liczone z stanu tylko przy tej samej regule i danych | 21 luk, identyczne co do nazw i kolejności w Rust, TS i teście (skrypt). diff nie dotyka playable.rs ani zapisów capture. Przeszukanie silnika: `march_stop_notified`/`march_stop_detail` w PlayableState (playable.rs) — luka zatrzymaniaMarszu z powodem; `city_prod_by_city` w PlayableState, reguła `cityHasActionableProduction` nieobecna — luka pustaProdukcja; `pendingDiplomacyInbox` tylko jako KEY_INBOX/opaque (turn_war_dipl_steps.rs, war_turn_state.rs) — luka skrzynkaDyplomacji; `negotiationTable` 1 plik — luka stolNegocjacyjny; `dismissed` 0 trafień — ukryteWpisy; farm-assign 0 trafień — podpowiedziFarmy; wzorce „Ludów Morza”/sea_people/seaPeoples 0 trafień poza komentarzem — epokaLudowMorza. Bunt: web main.ts:18859-18866 (isMe, revoltWarning, revoltGraceRemaining, !bunt, !rebelState); silnik liczy `revolt_warning` w turze (order.rs:300-342, update_revolt_grace), a PlayableCity trwale niesie tylko `revolt_grace_remaining` i `rebel_state` (order_effects_lane.rs:310-311) — luka ostrezenieBuntu/buntMiasta uzasadniona (patrz NOTA 3). | SPEŁNIONE (z uwagą 3) |
| 5 | Bez drugiej kopii reguł; teksty z tego samego źródła co w porcie | turn_events_view.rs bez literałów napisowych poza komentarzami; event_dto kopiuje pola z PlayableSidePanelEvent; jedyne powtórzenia to lista nazw luk (kopia TS i test, zgodna — patrz odpowiedź 3) | SPEŁNIONE |
| 6 | Kolejność, wygasanie, limit jak w webie; test z wektorami z kodu weba na pinie (pusta, dwie tury, limit) | generator z `git show 07d2fbd72` (transpilacja TS: expireEventsBeforeTurn, trimSidePanelEventLog), 6 przypadków, tabela identyczna (skrypt); `turn_events_web_vectors` 8 passed | SPEŁNIONE |
| 7 | (12a) każdy aktywny fotel dostaje tę samą listę; test przez most; brak właściciela w `gaps`; źródła filtrowane przez `isMe` pozostają lukami | test `turn_events_are_the_same_list_for_every_active_seat` (fog_session_parts().1.active_seat = 2, porównanie odpowiedzi) passed; `isMe` w collectTurnEventsUncached: main.ts:18861 (city.ownerId, bunt), 18901 (allianceWar), 18915 (awaitingOwnerId, stół) — odpowiadające luki: ostrezenieBuntu, buntMiasta, skrzynkaDyplomacji, stolNegocjacyjny — wszystkie w `gaps`; ownerId w `polaWpisu` | SPEŁNIONE |
| 8 | Mutacje: odwrócona kolejność, brak wygasania, usunięta luka — każda czerwieni test | M1, M2, M3 — patrz sekcja TESTY | SPEŁNIONE |
| 9 | Dekoder i typ z testem; HUD i kamera nie podłączone | turnEvents.test.mjs 15 pass; typetest (_TurnEventNegative, _TurnEventSubtitle, _TurnEventsGaps, _CmdTurnEvents, _TwentyFiveKinds) w `tsc --noEmit` OK; grep importu turnEvents.ts: tylko własny test, brak użycia w UI | SPEŁNIONE |

Kryterium niemierzalne w tym zleceniu (osobno): kryterium 1 (tabela NAJPIERW w raporcie). Powód: tabela znajduje się w katalogu raportów, którego FC nie czyta zgodnie ze zleceniem. Tezy o liniach źródłowych z zarzutu 1 zweryfikowane; zawartości tabeli nie.

ODPOWIEDZI NA ZARZUTY:
1. NAPRAW. Odpowiedź przyjęta. Zweryfikowane na pinie 07d2fbd72: rationAutoEventLog.unshift main.ts:43552 (przycięcie :43555, length 4); villageEventLog.unshift main.ts:31955 (przycięcie :31963, length 6); tradeRouteEventLog.unshift main.ts:18729 (jedyny zapis; 18787 to przycięcie, length 6); borderMarchEventLog.unshift main.ts:6074, 6092, 24032 (przycięcia 6101, 24041, length 8); applyFarmAssignHints createNew:true main.ts:43560-43563; warEventLog.unshift eot-hint main.ts:43567 w bloku 43564-43570; id eot-hint gra/src/game/eot-event-defer.ts:252; deferredHintsToSidePanelEvents od :153; mergeDeferredEotSideEvents :48. Korekta w odpowiedzi (18787, 6101, 24041 to przycięcia) jest trafna. Brak zmian w kodzie. Treść tabeli w runs/ niesprawdzona przez FC.
2. NAPRAW. Komentarz bridgeTypes.typetest.ts:155 wskazuje handle_answers_the_turn_events_read_only (bridge.rs:3230); moduł city_panel_bridge_tests zaczyna się w bridge.rs:2851 i nie ma zamykającego nawiasu na poziomie modułu między tymi liniami; test uruchomiony i zielony (kompilowany przez `#[path]` w bridge_contract). Stara nazwa get_turn_events_dispatch_is_read_only_and_answers_the_list: 0 trafień w repo.
3. NAPRAW (wariant komentarza, wybór Obrony zgodny z zarzutem). Komentarze w turnEvents.ts (przy KNOWN_TURN_EVENTS_GAPS) i turnEvents.test.mjs (przy RUST_ALL_GAPS) opisują wymóg zgodności z rust-port/view-model/src/turn_events.rs i brak testu porównującego z wyjściem Rust. Zweryfikowane: trzy listy mają te same 21 nazw w tej samej kolejności; test w turnEvents.test.mjs:78 porównuje tylko kopię TS z kopią w teście, co zgadza się z opisem. Nie blokuje.

NOTY (nie wymagają poprawki przed integracją):
1. Kryterium 1 nie zmierzone przez FC (zakaz czytania katalogu raportów). Orkiestrator powinien sprawdzić, że tabela w 10-operator-r1.md ma wiersze 1, 3, 12, 13, 14, 15 zgodnie z korektą z odpowiedzi 1.
2. Kryterium 3 wymaga, by heks, który da się ustalić z miasta, a którego web nie podaje, był opisany jako propozycja. Kod (komentarz GAP_POLA_WPISU) tego nie robi: pisze tylko, że „nie ma czego przenosić”. Propozycję trzeba potwierdzić w raporcie operatora (nieczytany przez FC) albo dopisać do kandydatów D6.
3. Powód luki ostrezenieBuntu (`GAP_OSTRZEZENIE_BUNTU`: „stan silnika nie niesie ostrzeżenia buntu w PlayableState”) jest dosłownie prawdziwy, ale precyzyjniejszy: flaga `revolt_warning` jest wynikiem obliczenia tury (order.rs update_revolt_grace), a stan trwale niesie tylko `revolt_grace_remaining` i `rebel_state`. Redakcja, nie błąd.
4. Merge-base: wip rust-port-wip/civ3-claude-20261220 (017eafde0) nie zawiera 915d29ee5. merge-tree dziś czysto; integrator powtarza merge-tree przed integracją.

OBSERWACJE BEZ WPŁYWU NA WERDYKT: test `turn_events_are_the_same_list_for_every_active_seat` potwierdza niezależność od fotela, ale adapter nie czyta fotela, więc test ma wartość dowodu tylko dla dzisiejszego kodu. Zgodne z rozstrzygnięciem 12a.

BLOKADY: brak blokad technicznych. Jedyne niezmierzone kryterium to 1 (patrz wyżej), z powodu zakazu czytania katalogu raportów.

RUNDY: 2/5. Werdykt: PASS-WITH-NOTES, defenseNeeded=false. Zarzuty 1, 2, 3: NAPRAW. Żadnego zarzutu nie oddalono, żaden nie wymaga decyzji człowieka.

NASTĘPNY KROK: integracja przez orkiestratora po FC (nie przez FC). Przed integracją: powtórzyć merge-tree z aktualnym wip; sprawdzić tabelę z kryterium 1 w 10-operator-r1.md; READY_FOR_DEPLOY dopiero po integracji i osobnej autoryzacji deployu.

DEPLOY/PUSH: NIE WYKONANO
