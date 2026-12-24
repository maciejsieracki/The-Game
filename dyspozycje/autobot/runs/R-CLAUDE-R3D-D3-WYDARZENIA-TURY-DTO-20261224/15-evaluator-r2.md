STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-WYDARZENIA-TURY-DTO-20261224
GOAL: Front dostaje z silnika listę wydarzeń tury aktywnego gracza w kolejności i z treścią jak w webie, z heksem i akcją kamery wtedy, gdy web je ustawia; każde źródło, którego silnik nie zapisuje, jest jawnie wymienione w `gaps`.

ZMIANY/COMMIT:
- Oceniany commit: 386c09af723743a063a05cdc2d982f160f100e04 (gałąź claude-wip/d3-wydarzenia, rodzic 7ef8d88ed, baza 915d29ee5). Pin web 07d2fbd72, czytany tylko przez git show.
- Diff względem bazy 915d29ee5: 19 plików, +1717/-4. Wszystkie pliki w allowliście dispatchu. Pliki runda: 00-dispatch, 10, 11, 12, 12a. Usunięte linie kodu: przeformatowany import w bridge.rs (te same elementy plus TurnEventsDto), COMMAND_KINDS 26→27 w bridge_contract.rs, licznik 24→25 w bridgeTypes.typetest.ts. Wszystkie wynikają z dopisania komendy.
- Brak zmian w gra/, WERSJE.md, playbook.json, playable.rs, save_load.rs, city_capture_apply.rs, siege_capture_events.rs, main.ts.
- Ocena nie commitowała i nie pushowała. Worktree oceny (detach 386c09af7): usunięty po zapisie raportu.

TESTY (świeży worktree, prywatny CARGO_TARGET_DIR, npm ci we własnym worktree frontu):
- view-model `cargo test`: 147 pass, 0 fail.
- engine `cargo test --test turn_events_web_vectors`: 8 pass, 0 fail.
- engine `cargo test --test bridge_contract`: 60 pass, 0 fail (w tym 3 testy TE w bridge.rs: handle_answers_the_turn_events_read_only, turn_events_are_the_same_list_for_every_active_seat, get_turn_events_wire_shape).
- clippy `--all-targets -- -D warnings`: view-model exit 0; engine exit 0.
- `cargo fmt --check`: view-model exit 0; engine exit 0.
- Generator `rust-port/engine/tests/turn_events_gen_web_vectors.mjs` (pin 07d2fbd72, typescript z istniejącego node_modules w cudzym worktree, tylko do odczytu): 6 przypadków; wyjście identyczne z tabelą WEB_CASES w turn_events_web_vectors.rs (porównanie każdego przypadku).
- Front: `tsc --noEmit` exit 0; `npm run check` exit 0; turnEvents.test.mjs 15 pass, 0 fail; wszystkie *.test.mjs z src i tools (52 pliki): 447 pass, 0 fail.
- `git diff --check 915d29ee5 386c09af7`: exit 0.
- Mutacje (plik przywrócony z kopii, cmp zgodny, git status czysty):
  - M1 odwrócona kolejność (`.iter().rev()` w turn_events_view.rs): 3 czerwone (turn_events_match_the_web_on_every_vector, the_limit_is_eight_even_when_the_log_holds_more, empty_subtitle_and_false_negative_are_omitted_not_written_as_zero).
  - M2 brak wygasania (`.filter(|_event| true)`): 2 czerwone (turn_events_match_the_web_on_every_vector, expired_entries_are_left_out_and_do_not_use_up_the_limit).
  - M3 usunięta luka (w KNOWN_TURN_EVENTS_GAPS GAP_EPOKA_LUDOW_MORZA zastąpiona duplikatem GAP_ZMIANA_EPOKI): 2 czerwone (every_web_vector_answer_passes_the_view_model_validation, validation_rejects_an_unknown_gap_and_a_false_negative).
- Nie powtórzono: `cargo check` client i src-tauri (koszt kompilacji). Sprawdzono statycznie: poza engine nie ma wyczerpujących match na EngineCommand ani literałów BridgeResponse (wystąpienia w src-tauri/src/gpu3d to typy w sygnaturach). Wynik operatora (client, src-tauri exit 0) nie został niezależnie potwierdzony.
- Nie wykonano: merge-tree ze świeżym wip (należy do Final Control).

WERDYKTY KRYTERIÓW (brzmienie kryterium 7 z 12a-rozstrzygniecie-r2.md):
1. Tabela wszystkich źródeł i miejsc zapisu: CZĘŚCIOWO. Brakuje linii zapisów dla czterech dzienników i farmy (ustalenie 1).
2. Jedna komenda w moście, DTO w view-model, stan bez zmian, zmiana addytywna: SPEŁNIONE (GetTurnEvents, result State, turn_events Option z skip_serializing_if, CONTRACT_VERSION bez zmian).
3. Pola DTO z pokryciem, pola bez danych pominięte: SPEŁNIONE. id, icon, title, kind, turnCreated zawsze; subtitle pomijany przy pustym; negative tylko true. blocking, origin, hex, cityId, ownerId, action, important nazwane w luce polaWpisu (turn_events.rs:76-79). Web dla zapisów capture i elim ustawia tylko id, icon, title, subtitle, kind, negative, turnCreated (main.ts:10591-10598, 10707-10716), więc to zgodne.
4. Źródła bez stanu nazwane w gaps; brak nowych zapisów do silnika: SPEŁNIONE (21 luk w KNOWN_TURN_EVENTS_GAPS; siege_capture_events.rs i playable.rs bez zmian).
5. Bez drugiej kopii reguł: CZĘŚCIOWO. Reguł nie ma w dwóch miejscach, ale lista nazw luk jest kopiowana (ustalenie 3, nit).
6. Kolejność, wygasanie, limit jak w webie, wektory z kodu weba: SPEŁNIONE dla pustej listy, dwóch tur i przekroczonego limitu (plus przypadki przeterminowane i z przyszłej tury). Limit przy mieszanym dzienniku (wpisy bez portu liczą się w webie) jest nazwany luką limitWspolnyDziennika, zgodnie z ustaleniem r1-2.
7. Parytet fotela, test przez most, brak właściciela nazwany w gaps: SPEŁNIONE. Test turn_events_are_the_same_list_for_every_active_seat (bridge.rs:3271) porównuje odpowiedź fotela 1 i 2. ownerId jest nazwany w polaWpisu. Uwaga: DTO nie czyta fotela, więc test przejdzie także bez filtra; jego rolą jest strażnik przed przyszłym filtrem po właścicielu, który czytałby fotel.
8. Mutacje: SPEŁNIONE (M1, M2, M3 czerwone; odwrócona kolejność, brak wygasania, usunięta luka).
9. Dekoder i typ we froncie z testem: SPEŁNIONE (turnEvents.ts, bridgeTypes.ts, typetest, 15 testów, tsc).

ZAKRES (allowlista): SPEŁNIONE. Wszystkie zmienione pliki w allowliście dispatchu. Zmiany wymuszone przez kompilator i liczbę komend opisano w ZMIANY/COMMIT. Brak zmian poza allowlistą i poza gra/.

USTALENIA DO NAPRAWY:

1. [kryterium 1, dokumentacja] dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-WYDARZENIA-TURY-DTO-20261224/10-operator-r1.md, tabela źródeł. Dispatch wymaga linii weba dla miejsc zapisu do dzienników. Tabela podaje dla wierszy 3, 13, 14 i 15 tylko linię odczytu w collectTurnEventsUncached. Brakujące linie w gra/src/main.ts @ 07d2fbd72: rationAutoEventLog.unshift 43552-43555 (wiersz 3); villageEventLog.unshift 31955-31963 (wiersz 13); tradeRouteEventLog.unshift 18729 i 18787 (wiersz 14); borderMarchEventLog.unshift 6074, 6092, 6101, 24032, 24041 (wiersz 15); applyFarmAssignHints z createNew:true 43559-43569 (wiersz 1 cytuje tylko prune, main.ts:18846); scalenie eot-hint 43566-43569 (wiersz 12 bez linii). Oczekiwana poprawka: uzupełnić linie w wierszach 1, 3, 12, 13, 14 i 15. Zachowanie kodu bez zmian, bo luki już nazywają te źródła.

2. [komentarz] src-tauri/frontend-v2/src/controller/bridgeTypes.typetest.ts:155 odwołuje się do testu `get_turn_events_dispatch_is_read_only_and_answers_the_list` w bridge_contract.rs. Taki test nie istnieje (jedyne trafienie w repo to ten komentarz). Test sprawdzający odczyt bez zmiany stanu to handle_answers_the_turn_events_read_only w rust-port/engine/src/bridge.rs:3230 (moduł city_panel_bridge_tests). Oczekiwana poprawka: poprawić nazwę testu i plik w komentarzu.

3. [nit, kryterium 5] Nazwy luk są w trzech miejscach: rust-port/view-model/src/turn_events.rs:88 (KNOWN_TURN_EVENTS_GAPS), src-tauri/frontend-v2/src/controller/turnEvents.ts:68 (kopia KNOWN_TURN_EVENTS_GAPS) oraz ręczna kopia RUST_ALL_GAPS w turnEvents.test.mjs. Żaden test nie porównuje ich z wyjściem Rust ani między sobą, więc rozjazd nazwy przejdzie bez czerwieni. Oczekiwana poprawka (nit, decyzja Obrony): test kontraktu porównujący listę z Rust albo co najmniej komentarz w turnEvents.ts, że lista musi być zgodna z turn_events.rs. Nie blokuje.

WERYFIKACJA USTALEŃ ROZSTRZYGNIĘCIA R1 (11-evaluator-r1.md):
- ustalenie 1 (Epoka Ludów Morza): ZAMKNIĘTE. Pin main.ts:43122-43130 potwierdzony (kind enemy, negative true, warEventLog.unshift). Luka epokaLudowMorza w turn_events.rs:27 i na pozycji 6 w KNOWN. Silnik nie zapisuje wpisu.
- ustalenie 2 (limit): ZAMKNIĘTE wariantem (a). Luka limitWspolnyDziennika (turn_events.rs:85, pozycja 21) jest zawsze obecna; test the_shared_limit_is_always_named_as_a_gap przechodzi. Web: trimWarEventLog = trimSidePanelEventLog(warEventLog, 8) (main.ts:10630). Port: WAR_EVENT_LOG_MAX_ENTRIES = 8 przycina przy zapisie (siege_capture_events.rs:26, 268-271). Dla samych zdobyczy filtr i limit dają wynik zgodny z webem (potwierdzone na sekwencjach z generatora).
- ustalenie 3 (filtr właściciela): ZAMKNIĘTE przez rozstrzygnięcie 12a (parytet). Kod zgodny z webem: main.ts:18843-18935 nie filtruje warEventLog po właścicielu.
- ustalenie 4 (kopia tabeli luk): ZAMKNIĘTE. turn_events_view.rs importuje tylko KNOWN_TURN_EVENTS_GAPS (linie 22, 47). Brak stałej TURN_EVENTS_GAPS.
- ustalenie 5 (ukryteWpisy): ZAMKNIĘTE. Pin: gałęzie war-, elim-cs-, capture-, tech-done- z splice (main.ts:26374-26420) i dismissEotOrEraWarLogEntry dla eot-hint- i era- (gra/src/game/eot-event-defer.ts:36-40).
- ustalenie 6 (odlozoneEot): ZAMKNIĘTE. main.ts:18850-18856: deferLogs ? [] : [rationAutoEventLog, warEventLog, villageEventLog, tradeRouteEventLog, borderMarchEventLog].

ZGODNOŚĆ Z WEBEM SPRAWDZONA NA PINIE: SidePanelEventKind (sidePanelHud.ts:35) ma 7 rodzajów zgodnych z TURN_EVENT_KINDS; isEventLiveInTurn i expireEventsBeforeTurn (event-lifetime.ts) zgodne z filtrem turn_created >= tura; wpisy capture i elim w porcie (siege_capture_events.rs:157-171, 210-258) zgodne z webem (main.ts:10591-10598, 10707-10716) w kind, negative, turnCreated i tekstach.

BLOKADY:
- Brak blokad technicznych.
- Uwaga procesowa z rundy 1 (szerokie pkill -f cargo, korygowane w 12a): nie powtarzam.
- Stopka commita (Co-Authored-By): rozstrzygnięte w 12a, nie zgłaszam ponownie.
- Kryterium 7 jest rozstrzygnięte przez 12a, więc ta ocena nie czeka na decyzję właściciela.

RUNDY: 2/5. Wynik rundy 2: PASS-WITH-NOTES, defenseNeeded=true (ustalenia 1 i 2 do naprawy; 3 do decyzji Obrony).

NASTĘPNY KROK: Obrona r2 poprawia ustalenia 1 i 2 (zmiany tylko w dokumentacji i jednym komentarzu, bez zmian kodu) i rozstrzyga ustalenie 3. Potem Evaluator sprawdza wyłącznie diff poprawek (bez pełnej oceny), następnie Final Control. Przed FC: git merge-tree ze świeżym wip.

DEPLOY/PUSH: NIE WYKONANO.
