STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-WYDARZENIA-TURY-DTO-20261224
GOAL: Front dostaje z silnika listę wydarzeń tury aktywnego gracza w kolejności i z treścią jak w webie, z heksem i akcją kamery wtedy, gdy web je ustawia; każde źródło, którego silnik nie zapisuje, jest jawnie wymienione w `gaps`.

ZMIANY/COMMIT: Ocenione: fb9f83337 (gałąź claude-wip/d3-wydarzenia), baza 915d29ee5. Diff 16 plików, +1546/-4. Wszystkie pliki mieszczą się w allowliście dispatchu (view-model/src i tests, engine/src/domain/turn_events_view.rs i mod.rs, engine/src/bridge.rs, engine/tests/bridge_contract.rs i turn_events_*, frontend controller bridgeTypes.ts, bridgeTypes.typetest.ts, commands.ts, turnEvents.ts, turnEvents.test.mjs, runDir). Nie dotknięto playable.rs, save_load.rs, city_capture_apply.rs, siege_capture_events.rs, render_frame.rs, main.ts, gra/, WERSJE.md. Uwaga: `turn_events: None` dopisano w ok. 20 istniejących konstruktorach BridgeResponse (wymuszone kompilatorem, ten sam wzorzec co cityPanel), bez zmiany zachowania. Eval worktree: /tmp/claude-0/s/895838939024/scratchpad/kontrola/eval-RZENIA-TURY-DTO-20261224-r1 (usunięty po ocenie). Brak commitów z mojej strony.

TESTY (wykonane przez ewaluatora na świeżym worktree w fb9f83337):
- view-model `cargo test --test turn_events_dto`: 11 passed, 0 failed.
- engine `cargo test --test turn_events_web_vectors`: 7 passed, 0 failed.
- engine `cargo test --test bridge_contract`: 60 passed, 0 failed; w tym 3 testy bridge.rs (`handle_answers_the_turn_events_read_only`, `turn_events_are_the_same_list_for_every_active_seat`, `get_turn_events_wire_shape`) przez `#[path]`. Uwaga: `cargo test --lib turn_events` daje 0 testów (bridge.rs nie jest w lib), to nie błąd.
- Mutacja M2 (usunięcie wygasania, filter zawsze prawda) w engine/src/domain/turn_events_view.rs: 2 testy czerwone (`expired_entries_are_left_out_and_do_not_use_up_the_limit`, `turn_events_match_the_web_on_every_vector`). Plik przywrócony, cmp zgodny, git status czysty.
- Generator `node rust-port/engine/tests/turn_events_gen_web_vectors.mjs` (pin 07d2fbd72, tylko git show): 6 przypadków; webLiveIds zgodne z tabelą WEB_CASES w turn_events_web_vectors.rs (porównanie ręczne).
- Front: `node --test src/controller/turnEvents.test.mjs`: 15 pass, 0 fail. `tsc --noEmit`: exit 0. `npm run check`: exit 0.
- `git diff --check` 915d29ee5..fb9f83337: exit 0.
- Symulacja limitu (node, scratchpad: /tmp/claude-0/s/895838939024/scratchpad/kontrola/eval-sim-r1/limit-sim.mjs): patrz ustalenie 2.
- Nie powtórzono przez ewaluatora: clippy, cargo fmt --check, client cargo check, src-tauri cargo check, pełny node --test, merge-tree. Operator podaje wynik PASS; do ponowienia po poprawkach (Final Control).

TABELA ŹRÓDEŁ WEBA (kontrola kompletności, kryterium 1): 21 wierszy operatora zweryfikowano względem zapisów `warEventLog.unshift|splice|length=0` w gra/src/main.ts @ 07d2fbd72. Wszystkie zapisy poza jednym są w tabeli (10160, 10591, 10707, 10786, 13562, 17343, 31442, 39054, 43567, 47174, czyszczenia). BRAKUJE: `sea-peoples-epoch-t${turn}` (main.ts:43122-43130). Patrz ustalenie 1.

WERDYKTY KRYTERIÓW Z DISPATCHU:
1. Tabela wszystkich źródeł: NIE SPEŁNIONE (brak sea-peoples).
2. Jedna komenda w moście, DTO w view-model, stan bez zmian, addytywnie: SPEŁNIONE (GetTurnEvents, result State, CONTRACT_VERSION bez zmian).
3. Pola DTO z pokryciem (id, icon, title, subtitle, kind, negative, turnCreated), pola bez danych pominięte: SPEŁNIONE. hex/cityId/action nie są ustawiane przez web w zapisach dziennika zdobycia i eliminacji (main.ts:10591, 10707), więc brak ich w DTO jest zgodny z zasadą.
4. Luki nazwane, bez nowych zapisów w silniku: NIE SPEŁNIONE w pełni (brak nazwy dla sea-peoples; opis luk odlozoneEot i ukryteWpisy niepełny, patrz 5 i 6).
5. Bez drugiej kopii reguł: CZĘŚCIOWO (zduplikowana lista nazw luk w engine, patrz 4).
6. Kolejność, wygasanie, limit jak w webie, wektory z kodu weba: CZĘŚCIOWO. Kolejność i wygasanie zgodne (wektory z generatora, mutacja M2 czerwieni). Limit NIE jest zgodny, gdy w tej samej turze żyją wpisy luk (patrz 2).
7. Gracz dostaje tylko swoje wydarzenia, test przez most: NIE SPEŁNIONE jako zapisane, ale odchylenie jest zgodne z webem; wymaga decyzji (patrz 3).
8. Mutacje: SPRAWDZONE (M2 czerwieni; M1, M3-M5 zgłoszone przez operatora, nie powtarzane).
9. Dekoder i typ we froncie z testem: SPEŁNIONE (15 testów, tsc, check).

ZNALEZIONE USTALENIA:

1. [ważne, kryteria 1 i 4] Pominięte źródło: wpis `sea-peoples-epoch-t<tura>` (Epoka Ludów Morza). Web zapisuje go bezpośrednio do warEventLog: gra/src/main.ts:43122-43130 @ 07d2fbd72 (`warEventLog.unshift(stampEventTurn({...kind:'enemy', negative:true}, turn))`). Operator nie ma go w tabeli (10-operator-r1.md; wzorzec `era-|war-` go nie obejmuje). Silnik go nie zapisuje, a w odpowiedzi nie ma luki dla niego: grep `sea-peoples|sea_peoples|Morza` w rust-port/engine/src, rust-port/view-model/src i src-tauri/frontend-v2/src daje 0 trafień. Scenariusz: w epoce Brąz (gracz) web pokazuje kartę „Epoka Ludów Morza”, a odpowiedź GetTurnEvents nie mówi, że jej brakuje.
   Poprawka: dodać lukę (np. `epokaLudowMorza`, z opisem i stałą GAP_*) w: rust-port/view-model/src/turn_events.rs (stała, KNOWN_TURN_EVENTS_GAPS 19→20, TURN_EVENT_KINDS bez zmian); rust-port/engine/src/domain/turn_events_view.rs:35-55 (TURN_EVENTS_GAPS, patrz też ustalenie 4); src-tauri/frontend-v2/src/controller/turnEvents.ts (stała i KNOWN_TURN_EVENTS_GAPS); asercje liczby 19 w rust-port/view-model/tests/turn_events_dto.rs (TABLE_GAPS), rust-port/engine/tests/turn_events_web_vectors.rs:150, rust-port/engine/src/bridge.rs (testy city_panel_bridge_tests: `gaps.len()` 19), src-tauri/frontend-v2/src/controller/turnEvents.test.mjs (RUST_ALL_GAPS); tabela w 10-operator-r1.md. Dodać wiersz do tabeli raportu z linią 43122.

2. [ważne, kryterium 6] Limit 8 nie jest zgodny z webem, gdy w tym samym dzienniku żyją wpisy luk. Web trimuje CAŁY warEventLog do 8 przy każdym zapisie (gra/src/main.ts:10630, retained-side-panel-events.ts), a wpisy war-*, era-*, city-admin-*, tech-done-*, sea-peoples-* liczą się do tego limitu. Port trimuje tylko dziennik zdobyczy (engine/src/domain/siege_capture_events.rs:267) i bierze take(8) po filtrze (turn_events_view.rs:69-73). Symulacja (ten sam algorytm co port i web, node): zapisy c0..c6, war-5-1-2, c7 w turze 5. Web pokazuje: c7, war-5-1-2, c6..c1 (7 zdobyć). Port pokazuje: c7..c0 (8 zdobyć), czyli kartę c0, której web już nie ma. Wektory w turn_events_web_vectors.rs nie obejmują tego przypadku: wpisy war-4-* w „dwie-tury-i-limit” są przeterminowane, więc nie zajmują miejsca. Wiersz K2 w raporcie operatora („PODAJE”) jest zawyżony.
   Poprawka (wybrać jedną): (a) nazwać lukę limitu wspólnego (np. `limitDziennikaWojny`) i zawsze ją podawać z opisem rozbieżności (wpisy luk żywe w turze mogą zmienić, które zdobycia są widoczne), albo (b) dodać test i wektor z żywym wpisem luki w tej samej turze oraz opisać rozbieżność w komentarzu turn_events_view.rs:14-15 (dziś: „filtr i limit dają ten sam wynik”, co jest prawdą tylko bez wpisów luk). Poprawić wiersz K2 w raporcie.

3. [decyzja orkiestratora/właściciela, kryterium 7] Nie zrealizowano „gracz dostaje tylko swoje wydarzenia”. Operator zachował parytet z webem (brak filtru po właścicielu): to zgodne z kodem webu. Komentarz gra/src/main.ts:13979-13980 mówi, że SidePanelEvent nie ma pola ownera. Zlecenie zakładało, że isMe/origin 'other-civs' filtrują warEventLog, a to jest błędne: origin dotyczy handlu AI↔AI (luka), a withOwnerScopeMemo (main.ts:3490) jest memo, nie filtrem. To nie jest wada kodu. Wymaga decyzji: zmienić kryterium 7 na test parytetu (jak turn_events_are_the_same_list_for_every_active_seat), czy zlecić tagowanie właściciela (D6). Bez decyzji nie poprawiać kodu.

4. [nit, kryterium 5] Zduplikowana lista nazw luk: rust-port/engine/src/domain/turn_events_view.rs:35-55 (TURN_EVENTS_GAPS) jest identyczna z civ_view_model::KNOWN_TURN_EVENTS_GAPS, a engine już importuje view-model. Poprawka: użyć KNOWN_TURN_EVENTS_GAPS i usunąć kopię (przy okazji ustalenia 1 dodać nową lukę tylko w jednym miejscu).

5. [nit, opis luki] GAP_UKRYTE_WPISY (rust-port/view-model/src/turn_events.rs:61-62; turnEvents.ts:45) opisuje tylko miękkie ukrycie dismissedSidePanelEventIds. Web przy ✕ na war-*, elim-cs-*, capture-*, tech-done-*, era-*/eot-hint-* usuwa wpis TRWALE z warEventLog (gra/src/main.ts:26370-26420). Poprawka: rozszerzyć opis o trwałe usuwanie.

6. [nit, opis luki] GAP_ODLOZONE_EOT (turn_events.rs:40-42) mówi tylko o wpisach eot-hint-*. Web w fazie końca tury (shouldDeferEotEvents(endTurnInProgress), gra/src/main.ts:18850) zwraca PUSTĄ listę dla wszystkich pięciu dzienników, w tym warEventLog. Port tej fazy nie ma, więc w tej fazie pokaże zdobycia, których web nie pokazuje. Poprawka: opis luki ma to nazwać.

BLOKADY: brak techniczny. Otwarta decyzja: ustalenie 3 (kryterium 7). Gałąź nie może przejść do Final Control przed poprawką ustaleń 1 i 2 oraz decyzją do 3.

RUNDY: 1/5 (wynik FAIL, ostatni werdykt FAIL, decyzja wymagana w ustaleniu 3).

NASTĘPNY KROK: Operator, runda 2, ta sama gałąź claude-wip/d3-wydarzenia i to samo ID: poprawić ustalenia 1, 2, 4, 5, 6 (2: wybrać wariant a lub b i dodać wektor z żywą luką), zaktualizować tabelę i wiersz K2 w raporcie; ustalenie 3 przekazać orkiestratorowi jako decyzję. Potem Evaluator r2 (ta sama procedura) i Final Control.

DEPLOY/PUSH: NIE WYKONANO.
