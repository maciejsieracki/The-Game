STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ZASADY-PRODUKCJA-PARYTET-20261230 (pozycja 17 D6)
GOAL: Nauka z miast, produkcja i wzrost miast w silniku liczą się jak w webie (pin 07d2fbd72): w zwykłej grze gracz i AI zbierają naukę ze swoich miast i kończą badania; produkcja i wzrost zgodne z webem w teście tabelarycznym.

ZMIANY/COMMIT: Brak zmian w kodzie (rust-port, tests, tools, gra/ nietknięte). Jedyny zapis: ten raport. Worktree /tmp/claude-0/s/681008379446/scratchpad/d6-produkcja, gałąź claude-wip/d6-produkcja, baza HEAD 4fed2b499c (dopisek rundy 2). Commit raportu: sekcja końcowa.

TESTY: Nie uruchomiono bramek cargo (+1.100.1 test/clippy/fmt), generatora tests/suites, testów client ani bramki-przed-push: brak zmian w kodzie, więc wynik bramek byłby wynikiem bazowym. CARGO_TARGET_DIR nie był tworzony, nic do usunięcia. Pomiar PRZED i weryfikacja faktów (grep/odczyt, bez wykonania):
- rust-port/engine/src/domain/ai_turn_research.rs:414-416: `city_economy_science` = `0.0` (stub). Wołane z ai_turn_research.rs:543 (pula AI) i player_research.rs:383, 402 (pula gracza).
- Web (pin 07d2fbd72): `runWorldEndTurn` main.ts:38130; `recomputeTradeRoutesNow(true)` main.ts:38264 (przeliczanie tras handlowych w końcu tury); `advanceCityEconomy(` main.ts:38356; sumowanie nauki per owner main.ts:38956-38983 (zgodnie z raportem rundy 1).
- Port: `advance_turn` playable.rs:2870; faza Economy (TurnPhase::Economy = 3, events.rs:52) przed Ai (5) — kolejność zgodna z webem co do miejsca ekonomii przed researchem AI.
- `run_economy_tick_for_game` / `_with_food` (turn_economy_wire.rs:234, 246) nadal wołane wyłącznie z testów (tests/p6_adv_q6_wire.rs, p6_state_src.rs, p6_empirefood_e2e.rs, p6_order_lane.rs). Potwierdzone ponownym grep.

ANALIZA WYKONALNOŚCI RUNDY 2 (dlaczego nie wykonano zakresu (1)-(3) dispatchu):
1. Brak tras handlowych w porcie. `create_trade_route` / `refresh_trade_routes*` (trade.rs) nie są wołane z żadnego pliku src poza trade.rs (grep). `PlayableState` nie ma pola tras (grep w playable.rs i save_load.rs: brak). Web przelicza trasy w każdej turze (main.ts:38264). Dochód z tras wchodzi do `city_economy_science` (przez `tk.pieniadz_z_tras`/nauka z tras w tickie). Bez tras wiązanie dałoby naukę bez składnika handlu, czyli wartość przyjętą po cichu — dokładnie to, co dispatch wskazuje jako WADĘ (K4, K7). Naprawa wymaga zmiany poza allowlistą: `rust-port/engine/src/domain/trade.rs` (2221 linii) oraz nowego stanu tras w `PlayableState` (zapis/wczytanie, migracja).
2. Brak wejść GameEconomyContext w stanie gry, które dispatch każe zmapować z PlayableState:
   - `pending_manual_work_tax_by_owner` — brak w playable.rs (grep).
   - `PlayableCity` (playable.rs:733-748) nie ma racji, okolicy, podziału handlu/pracy, magazynu żywności, budowy, ulepszeń, wzrostu ułamkowego, wealth. Pole `City` (state.rs:2096, `Default` istnieje) ma je jako `Option`. Wartości startowe z webu (cities.ts:1348-1400) trzeba wpisać jawnie i wypisać w raporcie (to pozycja zgodna z dispatchem).
   - `native_zloto_access`, `empire_active_labels`: funkcje w turn_economy_inputs_native.rs (`owner_has_native_resource_access` :162, `empire_active_resource_labels_for_owner` :253) nie mają żadnego wołającego w produkcji (grep: plik sam siebie). Wymagają mapowania z PlayableState.
   - `owner_era` (turn_war_epoch.rs:96 `empire_epoch_for_owner` istnieje, wołający produkcyjny do potwierdzenia), `owner_tech` (stores.researched_techs_by_owner, istnieje).
   - `extras` i `MennicaZlotoGraceState` są trwałym stanem tury tickie: nie wiadomo, czy PlayableState je przechowuje (nie sprawdzono w tej rundzie). Jeśli nie, K6 (sejw + dalsza tura = bez zapisu) wymaga ich zapisu lub jawnego wykluczenia z K6 przez orkiestratora.
3. Brak bazy wektorów K2: generator .mjs uruchamiający kod pinu (tests/p6_produkcja_vectors/) nie był pisany — zależy od pkt 1-2 tylko dla K3, ale K2 (nauka/produkcja/wzrost, ≥3 miasta) jest niezależny i mógłby ruszyć w osobnej rundzie.
4. Pozostałe kryteria: K1 (tabela webu z liniami) nie była wykonana w tej rundzie; K5 (przegląd oczekiwań istniejących testów advance_turn, np. playable.rs:4257) wymaga uruchomienia testów po wiązaniu — nieosiągalne bez zmiany kodu.

Wniosek: nie jest to brak pracy (dispatch słusznie tego nie uznaje za powód BLOCK), lecz brak subsystemu w porcie (trasy handlowe, których nigdzie nie tworzy się w grze) poza allowlistą. Wiązanie bez tras musiałoby przyjąć 0 jako wartość zastępczą dla części nauki, czego dispatch zabrania (K4, WADA „wartość przyjęta po cichu”). Dlatego BLOCK technicznie z decyzją dla orkiestratora, a nie PASS-WITH-NOTES.

BLOKADY:
(1) Allowlista: trade.rs i stan tras w PlayableState poza zakresem. Potrzebna decyzja: rozszerzyć allowlistę o trade.rs i pola tras (z migracją zapisu), czy wyciąć z tematu trasy i świadomie zaakceptować brak składnika handlu (wymaga zgody właściciela; nie jest to pytanie „czy zrobić jak w webie”, web jednoznacznie tworzy trasy w turze).
(2) Mapowanie wejść GameEconomyContext z PlayableState (pkt 2 analizy): lista wartości startowych z webu do wpisania jawnie w raporcie rundy 3.
(3) K1, K2, K5, K6 nie wykonane w tej rundzie.

RUNDY: 2/10; zużyte 2; ostatni werdykt BLOCK (techniczny: poza allowlistą, brak wejść). Decyzja właściciela wymagana w pkt (1).

LUKI WOBEC WEBU (K7, plik:linia):
- rust-port/engine/src/domain/ai_turn_research.rs:414-416: city_economy_science = 0.0 (web main.ts:38956-38983).
- rust-port/engine/src/domain/player_research.rs:371-402: pula gracza bez dochodu z miast (web main.ts:38779, 38956).
- rust-port/engine/src/domain/playable.rs:2918-2930: faza Economy wykonuje tylko wycinki i oblężenie; brak ekonomii miast (web main.ts:38356 advanceCityEconomy).
- rust-port/engine/src/domain/turn_economy_wire.rs:234, 246: wiązanie bez wołającego w grze.
- rust-port/engine/src/domain/trade.rs (cały moduł): trasy nigdy nie tworzone w grze (web main.ts:38264 recomputeTradeRoutesNow).
- rust-port/engine/src/domain/playable.rs:733-748: PlayableCity bez pól racji/okolicy/podziałów (web cities.ts:1348-1400 wartości startowe).

NASTĘPNY KROK: decyzja orkiestratora i właściciela w pkt (1). Po decyzji: runda 3 — (a) mapowanie wejść GameEconomyContext z lista wartości startowych w raporcie, (b) trasy handlowe w fazie Economy wg web main.ts:38264 (jeśli allowlista rozszerzona), (c) K3 przez advance_turn, (d) K2 generator .mjs, (e) K6. Bez decyzji (1) żadna bramka K nie przechodzi bez wartości zastępczych.

DEPLOY/PUSH: NIE WYKONANO
