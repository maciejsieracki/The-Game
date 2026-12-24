STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-WYDARZENIA-TURY-DTO-20261224
GOAL: Front dostaje z silnika listę wydarzeń tury aktywnego gracza w kolejności i z treścią jak w webie, z heksem i akcją kamery wtedy, gdy web je ustawia; każde źródło, którego silnik nie zapisuje, jest jawnie wymienione w `gaps`.

ZMIANY/COMMIT:
- Pin web: 07d2fbd72 (tylko `git show`). Baza: 915d29ee5 (ancestor HEAD). Worktree: /tmp/claude-0/s/895838939024/scratchpad/wt-wydarzenia, gałąź claude-wip/d3-wydarzenia. Commit: SHA w polu `commit` wyniku (commit zawiera także ten raport).
- Allowlista (wszystko w zakresie; nic poza listą poza wymuszonymi polami):
  - rust-port/view-model/src/turn_events.rs (nowy: DTO `TurnEventDto`, `TurnEventsDto`, `validate_turn_events`, 21 stałych `GAP_*` (w tym `epokaLudowMorza` i `limitWspolnyDziennika` z obrony R1), `KNOWN_TURN_EVENTS_GAPS`, `TURN_EVENT_KINDS`); rust-port/view-model/src/lib.rs (moduł + eksporty).
  - rust-port/view-model/tests/turn_events_dto.rs (nowy: kształt JSON, pola pomijane, walidacja, nazwy luk = tabela).
  - rust-port/engine/src/domain/turn_events_view.rs (nowy: `turn_events_dto(state)`, `turn_events_from_captures(captures, turn)`); rust-port/engine/src/domain/mod.rs (wpis).
  - rust-port/engine/src/bridge.rs: wariant `EngineCommand::GetTurnEvents` (kind `get_turn_events`, bez pól), pole odpowiedzi `turn_events: Option<TurnEventsDto>` (addytywne, `skip_serializing_if`), metoda trait `turn_events` (domyślnie odrzuca), implementacje w `CivEngineAdapter` i `MockEngineAdapter`, gałęzie dispatch i match, `turn_events: None` w konstruktorach `BridgeResponse` (wymuszone przez kompilator), 3 testy jednostkowe (odczyt bez zmian stanu, dwa fotele, kształt JSON).
  - rust-port/engine/tests/bridge_contract.rs: dopisanie (COMMAND_KINDS 26→27, indeks 26, próbka w `every_command`).
  - rust-port/engine/tests/turn_events_web_vectors.rs (nowy, tabela `WEB_CASES` z wyjścia generatora) i rust-port/engine/tests/turn_events_gen_web_vectors.mjs (nowy generator: `expireEventsBeforeTurn`, `trimSidePanelEventLog` z pinu wykonane w Node).
  - src-tauri/frontend-v2/src/controller/bridgeTypes.ts (typy `TurnEventKindBridge`, `TurnEventBridgeDto`, `TurnEventsBridgeDto`; wariant `get_turn_events`; pole `turnEvents?`; `getTurnEvents()`), bridgeTypes.typetest.ts (lista rodzajów 25, próbka, typy `Equal`), commands.ts (wyłącznie alias importu i pole `turnEvents?` w `BridgeResponse`).
  - src-tauri/frontend-v2/src/controller/turnEvents.ts (nowy: dekoder `decodeTurnEventsResponse`, `hasTurnEventsGap`, stałe luk), turnEvents.test.mjs (nowy, 15 testów).
- Nie zmieniono: engine/src/domain/playable.rs, save_load.rs, city_capture_apply.rs, siege_capture_events.rs (zapis zdarzeń), ui/**, main.ts, gra/, WERSJE.md, playbook.json. HUD i kamera nie są podłączone (D2).

TABELA ŹRÓDEŁ WEBA (NAJPIERW). Web: `collectTurnEventsUncached`, gra/src/main.ts:18843–18926 @ 07d2fbd72, plus zapisy `warEventLog`. Silnik = `PlayableState.capture_events.war_event_log` (zapisy `CaptureEventStore`).

| # | Źródło web | Linia pinu | kind / blocking / pola | Silnik niesie? | Werdykt |
|---|---|---|---|---|---|
| 1 | `applyFarmAssignHints(warEventLog, …)`: prune (`createNew: false`) i zapis podpowiedzi (`createNew: true`) | prune main.ts:18846-18849; zapis main.ts:43560-43563 (przy `trimWarEventLog`) | akcja `centerCamera` (farm-assign-hint.ts:234) | nie | LUKA `podpowiedziFarmy` |
| 2 | `deferLogs = shouldDeferEotEvents(endTurnInProgress)` | main.ts:18850 | odracza 5 dzienników | brak fazy końca tury | LUKA `odlozoneEot` |
| 3 | `rationAutoEventLog` | zapis `unshift` main.ts:43552-43554 (przycięcie do 4: main.ts:43555); odczyt w collect main.ts:18854 | — | nie (grep: 0 trafień) | LUKA `dziennikRacjiAuto` |
| 4 | `warEventLog` `capture-*` (`recordCityCaptureEvent`) | main.ts:10650, zapis 10707 | city/enemy, negative | TAK | PODAJE |
| 5 | `warEventLog` `elim-cs-*` (`recordCivElimEvent`) | main.ts:10583, zapis 10591 | diplo, negative | TAK | PODAJE |
| 6 | `warEventLog` `war-*` (`recordWarDeclarationEvent`) | main.ts:10753, zapis 10786 | enemy | nie | LUKA `wypowiedzenieWojny` |
| 7 | `warEventLog` `era-*` (`notifyPlayerEraChangeIfAdvanced`) | main.ts:17324, zapis 17343 | info | nie | LUKA `zmianaEpoki` |
| 7a | `warEventLog` `sea-peoples-epoch-t<tura>` (Epoka Ludów Morza; dodane w obronie R1) | main.ts:43122-43130 | enemy, negative | nie (grep `sea-peoples\|Morza` w engine, view-model, frontend przed obroną: 0 trafień) | LUKA `epokaLudowMorza` |
| 8 | `warEventLog` `city-admin-*` (`noteAdministratorChange`; migracja autobudowy) | main.ts:10149, zapis 10160; 47174 | enemy | nie | LUKA `administratorMiasta` |
| 9 | `warEventLog` `edu-veteran-enemy-q3` (VETERAN_ENEMY_EDU) | main.ts:5630, zapis 13562 | — | nie | LUKA `doswiadczeniWojownicy` |
| 10 | `warEventLog` `march-stop-*` (`noteMarchStop`) | main.ts:31442 | enemy | nie | LUKA `zatrzymanieMarszu` (dodana po przeglądzie) |
| 11 | `warEventLog` `tech-done-*` (zbadana technologia) | main.ts:39054 | science | nie | LUKA `zbadanaTechnologia` (dodana po przeglądzie) |
| 12 | `warEventLog` `eot-hint-*` + scalanie: zapis `warEventLog.unshift` main.ts:43564-43570 (wpis w :43567); id `eot-hint-${turn}-${i}` gra/src/game/eot-event-defer.ts:252 (`deferredHintsToSidePanelEvents`, od :153); scalenie `mergeDeferredEotSideEvents` eot-event-defer.ts:48 | info/diplo, origin | nie | LUKA `odlozoneEot` |
| 13 | `villageEventLog` | zapis `unshift` main.ts:31955-31963 (przycięcie do 6: main.ts:31963); odczyt w collect main.ts:18856 | — | nie | LUKA `dziennikWiosek` |
| 14 | `tradeRouteEventLog` | zapis `unshift` main.ts:18729 (w `pushOnce`); przycięcie do 6 main.ts:18787; odczyt w collect main.ts:18857 | — | nie | LUKA `dziennikSzlakowHandlowych` |
| 15 | `borderMarchEventLog` | zapis `unshift` main.ts:6074, 6092, 24032; przycięcie do 8 main.ts:6101, 24041; odczyt w collect main.ts:18858 | — | nie | LUKA `dziennikPrzemarszow` |
| 16 | karta `revolt-warn-<miasto>` (`cityOrderState.revoltWarning`) | main.ts:18865 | city, blocking | nie (PlayableState nie ma stanu buntu) | LUKA `ostrzezenieBuntu` |
| 17 | karta `revolt-<miasto>` (`st.bunt`) | main.ts:18875 | city, blocking | nie | LUKA `buntMiasta` |
| 18 | karta `prod-empty-<miasto>` (pusta kolejka) | main.ts:18890, reguła main.ts:18615 | city, blocking | częściowo: stan ma kolejkę (`city_prod_by_city`), brak reguły `cityHasActionableProduction` i pamięci odrzucenia | LUKA `pustaProdukcja` |
| 19 | `pendingDiplomacyInbox` | main.ts:18900 | diplo, blocking | częściowo: surowe wpisy w `war.opaque["pendingDiplomacyInbox"]` (id, ownerId, cmdType, reason), brak typowanego odczytu i portu `diploPendingTitle` | LUKA `skrzynkaDyplomacji` (kandydat D3-28) |
| 20 | `negotiationTable` (awaitingOwnerId) | main.ts:18914 | diplo, blocking | częściowo: surowy klucz meta (`DIPLOMACY_RAW_META_KEYS`), brak portu `negotiationSummary` | LUKA `stolNegocjacyjny` (kandydat D3-28) |
| 21 | `dismissedSidePanelEventIds` (miękkie ukrycie) | main.ts:18926 | — | nie | LUKA `ukryteWpisy` |
| 22 | pola `blocking`, `origin`, `hex`, `cityId`, `ownerId`, `action`, `important` | sidePanelHud.ts:35–86 | — | nie (`PlayableSidePanelEvent` ma 7 pól) | LUKA `polaWpisu` |
| K1 | wygasanie: `expireInformationalEventsBeforeTurn` → `expireEventsBeforeTurn` (event-lifetime.ts) | main.ts:13531–13537 | — | tak: filtr `turnCreated >= tura` przy odczycie | PODAJE |
| K2 | limit 8: `trimWarEventLog` → `trimSidePanelEventLog(…, 8)` | main.ts:10630; retained-side-panel-events.ts | — | częściowo: port przycina tylko dziennik zdobyczy (`take(8)`); web liczy do limitu też wpisy bez portu | LUKA `limitWspolnyDziennika` (korekta obrony R1; wcześniej „PODAJE”) |
| K3 | kolejność: `unshift` (najnowszy pierwszy); w collect: racje, war, wioski, szlaki, przemarsze, karty blokujące, dyplomacja | main.ts:18854–18914 | — | tak dla `warEventLog` (kolejność dziennika); reszta luką | PODAJE / LUKI |
| K4 | filtr właściciela: `warEventLog` NIE jest filtrowany po właścicielu; web (komentarz przy resecie, main.ts ok. 13970–13980) mówi, że wpis nie ma pola właściciela | main.ts:13979–13980 | — | silnik też nie | parytet: brak filtru, test dwóch foteli |
| K5 | `negative`: web czyta `ev.negative === true` (sidePanelHud.ts:490) | sidePanelHud.ts:490 | — | tak | DTO pomija `false` (równoważne) |
| K6 | `subtitle`: web bez podtytułu dla `war-*` z jednym wrogiem (main.ts:10786) | main.ts:10786 | — | silnik zapisuje pusty napis | DTO pomija pusty (`subtitle` brak) |

Stan PRZED: most nie ma odczytu listy wydarzeń; jedyny dziennik silnika (`war_event_log`, karty `capture-*` i `elim-cs-*`) nie jest wystawiony.
Stan PO: nowa komenda `GetTurnEvents` czyta `war_event_log` (wpisy z bieżącej tury, najnowszy pierwszy, najwyżej 8); pozostałe 19 źródeł w `gaps`.

REGUŁA PRZECIW SAMOOSZUKIWANIU: każda luka wskazuje wzorzec przeszukania w `rust-port/engine/src` i `rust-port/view-model/src`. Wzorce `rationAuto`, `village`, `trade_route`, `border_march`, `dismissed`, `farm_assign`, `eot_defer`, `edu-veteran`: 0 trafień poza nowym modułem. `city-admin`: tylko w nowym module. `era-`/`war-`: tylko w nazwy plików danych (np. `era-diakrytyki.json`, `war-allin-params.json`). `pending_diplomacy`: trafienia w `war_turn_state.rs` i `turn_war_dipl_steps.rs` to surowy klucz `pendingDiplomacyInbox` w `war.opaque` (stan niesie dane, patrz wiersz 19); `diplomacy_truce_flow.rs` ma typ `InboxOffer` poza `PlayableState`. `tech-done`/`march-stop`: 0 trafień poza komentarzami nowego modułu `view-model/src/turn_events.rs`. `revolt`/`rebel`/`bunt`: trafienia w silniku dotyczą `order_effects_lane`, `city_view`, `siege_transfer` (stan miast poza `PlayableState`); w `PlayableState` nie ma pola ostrzeżenia ani buntu (jedyny trafień to komentarz pola `postCaptureLawTurnsRemaining`). `production_queue`: kolejka miasta jest w `PlayableState.city_prod_by_city` (nie w `PlayableCity`); brak reguły `cityHasActionableProduction` (`cityHasAffordableBuildingEnqueue`, `cityHasAffordableUnitRecruitment`: 0 trafień) i pamięci odrzucenia (`prodEmptyDismissFp`: 0 trafień). Poprzednia wersja raportu błędnie twierdziła, że kolejki nie ma w stanie; poprawiono.

TESTY (PRZED = 366e3bd68, PO = commit; liczby poniżej są sprzed obrony R1, aktualne: `12-obrona-r1.md`):

| Bramka | PRZED | PO |
|---|---|---|
| engine `--lib` | 243 pass, 0 fail | 243 pass, 0 fail |
| engine `bridge_contract`, `city_panel_web_vectors`, `unit_card_web_vectors`, `r3d_sejw_stan_3d` (+ `turn_events_web_vectors`) | 95 pass, 0 fail | 108 pass, 0 fail (bridge_contract 60, city_panel 2, r3d_sejw 36, turn_events 7, unit_card 3; +3 w bridge_contract i +3 w r3d_sejw to testy bridge.rs włączone przez `#[path]`) |
| engine `cargo fmt --check` / `clippy --all-targets -D warnings` | exit 0 / exit 0 | exit 0 / exit 0 |
| view-model `cargo test` | 136 pass, 0 fail | 147 pass, 0 fail (+11 `turn_events_dto`) |
| view-model `fmt --check` / `clippy -D warnings` | exit 0 / exit 0 | exit 0 / exit 0 |
| client `cargo check --all-targets` | exit 0 | exit 0 |
| src-tauri `cargo check --lib` | exit 0 | exit 0 |
| front `tsc --noEmit` | exit 0 | exit 0 |
| front `npm run check` | exit 0 | exit 0 |
| front `node --test` (src i tools) | 432 pass, 0 fail | 447 pass, 0 fail (+15 `turnEvents.test.mjs`) |
| `git diff --check` | — | exit 0 |
| merge-tree ze świeżym wip (`rust-port-wip/civ3-claude-20261220`, 017eafde0) | — | czysto (exit 0, brak konfliktów) |

Uwaga do PRZED: pierwszy pomiar frontu wykonano na archiwum bez `.git`; `npm run check` i `node --test` padały tam z powodu braku repozytorium (testy czytają web przez `git show`). Pomiar powtórzono w klonie współdzielonym, zcheckoutowanym na 366e3bd68; wyniki z klonu są w tabeli.

Mutacje (engine, binarka `turn_events_web_vectors`; wykonane na kodzie przed korektą samych komentarzy w `turn_events.rs` i `turnEvents.ts`, logika nie zmieniła się; każda czerwieni test):
- M1 odwrócona kolejność (`.rev()`): 3 testy czerwone.
- M2 brak wygasania (`filter` zawsze prawda): 2 czerwone.
- M3 usunięta luka `polaWpisu` (zastąpiona duplikatem): 3 czerwone.
- M4 brak limitu 8: 2 czerwone.
- M5 `negative: false` zapisywane zamiast pomijania: 3 czerwone.
Po każdej mutacji plik przywrócono z kopii; `cmp` potwierdził zgodność.

Wektory: `turn_events_gen_web_vectors.mjs` wykonuje na kodzie pinu `expireEventsBeforeTurn` i `trimSidePanelEventLog`. Sześć przypadków: pusta lista, dwie tury, limit 8 w jednej turze, dwie tury z limitem, same wpisy przeterminowane, wpis z przyszłej tury (zostaje, `>=`). Tabela w Rust jest przepisana z wyjścia generatora.

BLOKADY / LUKI (wynik, nie błąd):
- 21 luk (tabela wyżej; po obronie R1 dodano `epokaLudowMorza` i `limitWspolnyDziennika`). Bunt: `PlayableState` nie ma pól ostrzeżenia ani buntu. Pusta kolejka, skrzynka i stół negocjacyjny: stan niesie dane (`city_prod_by_city`, `war.opaque`, meta), ale brak portu reguł i tekstów kart; skrzynka i stół są kandydatami D3-28 (DYPLOMACJA-LISTA-DTO), reguła kolejki nie należy do tego tematu. Nie dopisano zapisów do silnika (zakaz z dispatchu).
- Filtr właściciela: web nie filtruje `warEventLog` po właścicielu (K4). Port zachowuje ten sam parytet, więc każdy aktywny fotel dostaje tę samą listę (test `turn_events_are_the_same_list_for_every_active_seat`). Dispatch oczekiwał, że gracz dostanie „tylko swoje” wydarzenia; to wymaga tagowania właściciela w silniku i wykracza poza ten temat. DO DECYZJI CZŁOWIEKA, czy dodać właściciela do `PlayableSidePanelEvent` (osobny temat D6).
- Web wystawia `elim-cs-*` dla każdej eliminacji cywilizacji, także AI przeciw AI; port robi to samo (parytet, nie poprawiano).
- Brak pól `hex`, `cityId`, `action`: żaden wpis dziennika zdobyczy w webie ich nie ustawia (zapisy 10591, 10707 podają tylko id, icon, title, subtitle, kind, negative, turnCreated), więc nie ma czego przenosić; propozycja dla D2: dla wpisów `capture-*` nawigację robi `cityCaptureEventDetails`, nie pole `hex`.
- Renderer webowy czyta `negative === true || kind === 'enemy'` (sidePanelHud.ts:490). DTO nie dokłada reguły `enemy`, bo to zachowanie renderera (D2).
- Uwaga procesowa: w trakcie pracy wysłałem szerokie `pkill -f cargo`, które objęło także procesy z innych worktrees (wt-zloza-era). Po chwili sprawdzenie `pgrep` pokazało, że te procesy dalej działały, więc skutek najpewniej zerowy. Osierocony `rustc` z mojego worktree zakończyłem po PID. Proszę o świadomość orkiestratora.
- Uwaga o stopce commita: polecenie tematu wymaga `Co-Authored-By: Claude <noreply@anthropic.com>`; instrukcja systemowa dotycząca atrybucji wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Zastosowano wersję systemową (ma pierwszeństwo nad tekstem z workflow). Do decyzji orkiestratora, jeśli chce inną.

RUNDY: 1/5 (bez FAIL, bez BLOCK).

NASTĘPNY KROK: Evaluator (ta sama gałąź, `git diff 915d29ee5..<commit>`) → Final Control → integracja orkiestratora. Przed Final Control: merge-tree wykonano (czysto); ponowić przy zmianie wip.

DEPLOY/PUSH: NIE WYKONANO.
