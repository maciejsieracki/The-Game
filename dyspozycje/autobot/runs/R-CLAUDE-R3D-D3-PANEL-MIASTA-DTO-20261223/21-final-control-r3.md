# 21 FINAL CONTROL r3: R-CLAUDE-R3D-D3-PANEL-MIASTA-DTO-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-PANEL-MIASTA-DTO-20261223
GOAL: Ocena rundy 3/5 (zarzuty 1-5 i odpowiedzi 1-5) na stanie 51665d3898659e901743a65350932622233b7170 (gałąź claude-wip/d3-panel), pomiar kryteriów końca (K1) i bramek. Bez poprawek kodu, bez commitów.

ZMIANY/COMMIT: Final Control nie zmienił kodu ani nie commitował. Przegląd w świeżym worktree detached `/tmp/claude-0/s/895838939024/scratchpad/kontrola/fc-ANEL-MIASTA-DTO-20261223-r3` (usunięty na końcu).
- Baza tematu: d5103245a94037a72c604773db8206d07dc1c728 (przodek commitu dispatchu rundy 1, merge-base = baza).
- Commity tematu (kod i raporty): df351f984, b104d0c79, 61565072e, de22d17d5, 3d566fbb9, 51665d389 (+ merge 1c3b8c7e4 z wip f596948ec, bez własnej treści, oraz 661ef55c2 raporty r1).
- Pliki kodu tematu (netto względem bazy, 15 plików): bridge.rs, domain/mod.rs, domain/city_panel.rs (nowy), domain/unit_health.rs (tylko komentarze, 11 linii usuniętych to komentarze), tests/bridge_contract.rs, tests/city_panel_gen_web_vectors.mjs (nowy), tests/city_panel_web_vectors.rs (nowy), view-model/src/city_panel.rs (nowy), view-model/src/lib.rs, view-model/tests/city_panel_dto.rs (nowy), frontend controller bridgeTypes.ts, bridgeTypes.typetest.ts, commands.ts (tylko pole), cityPanel.ts (nowy), cityPanel.test.mjs (nowy). Razem 1466 insertions, 16 deletions.
- validate.rs: zmiana z df351f984 została cofnięta w b104d0c79/61565072e (netto zero względem bazy). Mieści się w allowliście (nic nie zostaje).
- Poza allowlistą: brak. Żaden plik gra/, WERSJE.md, playbook.json, src-tauri/src/, renderer/ ani client/ nie jest zmieniony przez temat (grep po liście plików tematu: 0 trafień gra/).
- Wymuszone gałęzie match / literały: EngineCommand::GetCityPanel obsłużony w bridge.rs (11 literałów BridgeResponse w bridge.rs: 10 z `city_panel: None`, 1 z `Some(city_panel)`); poza bridge.rs brak exhaustive match na tym wariancie (grep); client i src-tauri kompilują się.
- Brak zmiany CONTRACT_VERSION (diff względem bazy nie dotyka stałej; zmiana addytywna).

## Tabela K1 (kryteria końca z dispatchu i z dopisków rund 1-2, zmierzone na 51665d389)

Kryterium | Pomiar (polecenie i wynik) | Wynik
--- | --- | ---
K1.1 Tabela „NAJPIERW” w raporcie | Wymaga czytania katalogu raportów, którego ten przegląd nie czyta (zakaz zlecenia). | NIE MIERZONO (zob. sekcja „Niemierzalne”)
K1.2 Jedna komenda odczytu w moście i CityPanelDto: tożsamość, populacja, zasięg, budynki; plony i żywność tylko jeśli liczone jak web; stan bez zmian, bez StateChanged; kontrakt addytywny | `grep GetCityPanel rust-port/engine/src/bridge.rs`: jeden wariant (linia 137), obsługa read-only bez StateChanged (linie 1506-1524). Pola CityPanelDto: view-model/src/city_panel.rs:71-98. Testy: `cargo test --test bridge_contract` 57/57 ok, w tym `own_city_panel_carries_identity_population_range_and_buildings`, `get_city_panel_dispatch_is_read_only_and_answers_the_panel`. CONTRACT_VERSION: brak zmiany stałej. Plony i żywność: nie podane (luki `plonyBilans`, `zywnoscIWzrost`). | SPEŁNIONE (plony i żywność: warunek „w zakresie, w jakim funkcja portu liczy je jak web” nie zachodzi; patrz U1)
K1.3 Czego stan nie niesie, jest w `gaps` z nazwą; brak wartości wymyślonej, zerowej lub domyślnej bez wpisu | PANEL_GAPS: 7 nazw (domain/city_panel.rs:44-52). Test `panel_names_every_field_the_state_does_not_carry` ok. `validate_city_panel` (view-model/src/city_panel.rs:128) wołany przez most (bridge.rs:1176). Kolejka (`kolejkaProdukcji`) w gaps. | SPEŁNIONE
K1.4 Bez drugiej kopii reguł gry; brak funkcji = kandydat D6, nie nowa implementacja | domain/city_panel.rs składa: `terrain::city_range_for_population` (terrain.rs:251), `order_effects_lane::count_law_garrison_on_city_hex` (order_effects_lane.rs:249), `stores.buildings_by_city`, pola PlayableCity. Brak nowej arytmetyki. Istniejąca kopia `city_worked_hexes` (turn_economy_loop.rs:382) sprzed tematu, nie używana przez panel. | SPEŁNIONE
K1.5 Test parytetu z wektorami z kodu weba na pinie 07d2fbd72: range dla pop 0,1,4,5,10,15 i powyżej limitu; plony i żywność (jeśli podane) dla trzech miast; generator w repo | Generator: `node rust-port/engine/tests/city_panel_gen_web_vectors.mjs` (TYPESCRIPT_MODULE z wt-panel, exit 0). 18 przypadków zasięgu z weba: 0->0, 1->5, 2->5, 4->5, 5->5, 6->6, 9->9, 10->10, 11->11, 14->14, 15->15, 16->15, 20->15, 40->15, 3.7->5, 4.999->5, -1->0, -0.5->0. Porównanie z tabelą WEB_RANGE (city_panel_web_vectors.rs): 18/18 równe. `cargo test --test city_panel_web_vectors`: 2 ok. Garnizon z weba (`unitsOnCityHexForLaw`, 4 przypadki): 2, 3, 0, 2 = tabela WEB_GARRISON w bridge.rs; test `garrison_count_matches_the_web_vectors` ok. Plony i żywność: nie podane, więc warunek „jeśli podane” nie zachodzi. | SPEŁNIONE dla podanych wartości (zasięg, garnizon); plony i żywność N/A
K1.6 Test przez most na sesji: własne miasto, miasto drugiego fotela, cudze, nieznane id; zachowanie dla cudzego jak web, z linią; aktywny fotel, nie stałe id 1 | own: `own_city_panel_carries_identity_population_range_and_buildings`. Drugi fotel: `owner_of_the_panel_is_the_active_human_seat`, `handle_answers_the_city_of_the_second_active_seat` (dispatch przez EngineBridge::handle, owner = 2). Cudze i nieznane: `foreign_city_and_unknown_id_get_the_same_rejection`, `handle_rejects_a_foreign_city_like_an_unknown_id` (ten sam kod, komunikat „is not available”, stan bez zmian). Linie webu w komentarzach (main.ts:32607, :32635, :32639, :13748). Wszystkie ok. | SPEŁNIONE (U5: sesja fixture, nie zapisana gra)
K1.7 Mutacje: zmiana zasięgu, pominięcie budynku, usunięcie wpisu z gaps czerwienią testy | Mutacja M1 `range_radius + 1.0`: `cargo test --test bridge_contract` 2 FAILED (`own_city_panel_carries...`, `range_matches_the_web_rule_at_the_edges`). M2 `built_building_ids: Vec::new()`: 1 FAILED (`own_city_panel_carries...`). M3 usunięcie GAP_RELIGIA z PANEL_GAPS: przy tablicy [&str; 7] błąd kompilacji E0308; po zmianie rozmiaru na 6: 3 FAILED (`get_city_panel_wire_shape`, `panel_names_every_field_the_state_does_not_carry`, `get_city_panel_dispatch_is_read_only_and_answers_the_panel`). Po każdej mutacji plik przywrócony z kopii, `git diff --quiet` czysty. | SPEŁNIONE
K1.8 Dekoder i typ komendy we froncie z testem; HUD i kamera NIE podłączone | `node --test src/controller/cityPanel.test.mjs`: 7/7 ok. `getCityPanel` i typ `get_city_panel` w bridgeTypes.ts; typetest (`_TwentyFourKinds`, `_CmdCityPanel`). Importerów controller/cityPanel.ts poza testem: 0 (grep po `cityPanel.ts`/`controller/cityPanel`). | SPEŁNIONE

Niemierzalne osobno:
- K1.1 (tabela „NAJPIERW” w raporcie 14-operator-r2.md): przegląd nie czyta katalogu raportów. Tabela nie została zweryfikowana przez FC. Wiersz „Plony” (linia 51) i odpowiedź 1 (linia 62) też nie zweryfikowane z tego samego powodu; ich treść jest sprawdzona tylko w kodzie (zarzut 1).

## Bramki (BRAMKI z dispatchu, zmierzone na 51665d389)

- view-model `cargo test`: 136 passed, 0 failed (17 binarek). Zgodne z deklaracją.
- `cargo fmt --check`: view-model exit 0; engine exit 0.
- `cargo clippy --all-targets -- -D warnings`: view-model exit 0; engine exit 0.
- engine `cargo test --lib` 243 passed; `--test bridge_contract` 57 passed; `--test city_panel_web_vectors` 2 passed; `--test unit_card_web_vectors` 3 passed.
- client `cargo check --all-targets`: exit 0. src-tauri `cargo check --lib`: exit 0.
- frontend-v2: `npm ci` (53 pakiety), `npm run typecheck` (tsc --noEmit) exit 0; `npm run check` exit 0; `node --test` na 48 plikach *.test.mjs: 418 pass, 0 fail.
- `git diff --check` na ścieżkach tematu: exit 0.
- `git merge-tree --write-tree HEAD <ref>` dla origin/rust-port-wip/claude-d3-bitwa-dto-fc, origin/rust-port-wip/claude-d3-podswietlenie-budowy-fc i lokalnego rust-port-wip/civ3-claude-20261220: exit 0, zero konfliktów.
- Nie uruchamiano natywnej aplikacji Tauri. Nie wykonano push, merge, PR ani deploy.

## Zarzuty (rozstrzygnięcia)

1. NAPRAW (przyjęty, wykonany w 51665d389; tylko komentarze). Zweryfikowano: `resolve_worked_tiles` jest pub (domain/okolica/auto.rs:63). `city_worked_hexes` (turn_economy_loop.rs:382) powtarza prywatną funkcję turn_economy_territory.rs:247. Realne wejścia spoza PlayableState: epoka właściciela dla plonu kafelka (`hex_tile_yield(..., owner_era)`, turn_economy_loop.rs:405/408; KNOWN_GAPS[0], turn_war_inputs.rs:100); węzły terytorium (`territory_nodes_of(cities)`, turn_economy_loop.rs:489); ustawienia okolicy (`okolica_city_of`, turn_economy_territory.rs:77-86; PlayableCity w playable.rs:443-458 ich nie ma); poziom racji (`poziom_racji` tylko w modelu City, state.rs:2109). Doc GAP_PLONY_BILANS (city_panel.rs:14-27) poprawny. Wiersz „Plony” w raporcie 14 nie zweryfikowany (K1.1).
2. NAPRAW (przyjęty, wykonany w komentarzach 51665d389, bez zmiany pól i luk). Reguła jest jedna i spójna z kodem: nazwa luki zawsze w `gaps`; wartość stanu w DTO tylko dla pól wymaganych przez zlecenie (populacja, garnizon, lista budynków). Kultura i religia nie są wymagane, więc nie są podawane, także z luką. Spójne z testami (`panel_names_every_field...`) i z doc pola `gaps` (city_panel.rs:93-97). Zauważenie: wybór zakresu, nie stanu; dopuszczony przez treść zarzutu („jedna reguła w komentarzach”).
3. NAPRAW poza tematem (nie blokuje). Potwierdzone: `armyMerge.ts:991` w pinie to pusta linia; `countLawGarrisonOnCityHex` to `armyMerge.ts:1192` (export function). Błędny cytat w rust-port/engine/src/domain/order_effects_lane.rs:8, :235 i :248 (odpowiedź wymienia tylko :8 i :235; :248 to ten sam błąd). Plik poza allowlistą, poza zakresem tematu. Osobny temat. Dodatkowo, pre-existing (poza tematem, nieobjęte zarzutem): rust-port/engine/src/domain/okolica/auto.rs:62 cytuje „okolica.ts:380” dla `resolveWorkedTiles`, a w pinie funkcja jest w okolica.ts:415.
4. DO DECYZJI CZŁOWIEKA (z korektą faktu). Część zarzutu o 3d566fbb9 jest błędna: 3d566fbb9 ma `Co-Authored-By: Claude <noreply@anthropic.com>` (zgodnie z dispatchem); ODDAL tę część. Odpowiedź jest jednak niepełna: commity z `Co-Authored-By: Claude <model>` w temacie to cztery: df351f984, b104d0c79, 61565072e i de22d17d5 (nie dwa). Commity 3d566fbb9, 51665d389, 1c3b8c7e4 i 661ef55c2 mają stopkę z dispatchu. Commit 51665d389 jest zgodny z odpowiedzią: występuje tylko w lokalnej gałęzi claude-wip/d3-panel (`git branch --contains` nie pokazuje origin), więc zmiana stopki nie dotyczy opublikowanej historii. Konflikt do rozstrzygnięcia przez właściciela przed integracją: stopka z dispatchu (bez nazwy modelu) czy stopka sesji (<model>). Ustalenia dla orkiestratora: cztery commity z Haiku oraz trzy z dispatchową stopką muszą mieć jedną decyzję.
5. DO DECYZJI CZŁOWIEKA (proces). Potwierdzone `git status` w worktree wt-panel: nieśledzone są 15-evaluator-r2.md, 17-final-control-r2.md, 18-operator-r3.md i 20-obrona-r3.md (cztery, odpowiedź wymienia poprawnie). Treści nie czytano. Dołączenie przed integracją zależy od orkiestratora.

## Uwagi (nie blokują integracji)

- U1. Dopisek rundy 2 (rozstrzygnięcie 1) wymagał porównania plonów i żywności z wektorami weba dla co najmniej trzech miast. Nie wykonano go. Luki `plonyBilans` i `zywnoscIWzrost` są nazwane przez konkretne wejścia, których PlayableState nie niesie. Te fakty zweryfikowano w repo (KNOWN_GAPS[0] i [3], PlayableCity bez pól okolicy i rationu, poziom racji tylko w City). Przyjmuję jako uzasadnienie luki. Porównanie wymagałoby generatora dla computeView (cityPanel.ts:1283) i jest kandydatem na osobny temat.
- U2. Doc `GAP_KULTURA` (city_panel.rs:41-42) cytuje „kulturaSkumulowana, cityPanel.ts:4018”. Nazwa pola nie występuje w cityPanel.ts (występuje w main.ts:2751, :2806, :3524). Linia 4018 to początek `buildKulturaDetailCard`. Nit.
- U3. Komentarz modułu engine/src/domain/city_panel.rs:10-11 wymienia „budynki (budowa)” wśród rzeczy, których tu nie ma, a DTO podaje `builtBuildingIds` z luką. Sformułowanie można doprecyzować (nit).
- U4. Semantyka garnizonu: port używa obecności w `oblega_city_by_unit`, web `!!u.oblegaCityId`. Równoważne, bo id miasta nie jest pusty. Nie jest defektem.
- U5. Test „przez most na prawdziwej sesji” używa `CivEngineAdapter::with_fixture_map()` (sesja fixture, nie zapisana gra). Ścieżka to prawdziwy `EngineBridge::handle`.
- U6. Most klonuje cały stan przy każdym odczycie (`self.game.state().clone()`), tak jak `unit_card`. Zgodne ze wzorcem, nie blokuje.
- U7. Wszystkie cytaty weba zweryfikowane na pinie 07d2fbd72 (cityPanel.ts :347, :1283, :1327, :1333, :1362, :1382, :1400, :1417, :1448, :1736, :1822, :3490, :3495, :4018, :4145-4150; main.ts :2415, :2419, :6589, :6596, :7195, :8924, :9335-9338, :13748, :17253, :27074, :27083, :30814, :32607, :32635, :32639; okolica.ts :46; turn-economy.ts :633, :1009; economy.ts :832; armyMerge.ts :1192, :1207). Zgodne, poza U2 i zarzutem 3.

## Wynik

PASS-WITH-NOTES. Kod tematu przechodzi wszystkie zmierzone kryteria i bramki. Otwarte pozostają decyzje właściciela: stopka commitów (zarzut 4) i cztery nieśledzone raporty (zarzut 5). Obrona nie musi poprawiać kodu. Korektę listy commitów z Haiku (zarzut 4) należy uwzględnić przy decyzji.

NASTĘPNY KROK: decyzja właściciela w sprawie stopki commitów i nieśledzonych raportów; po niej integracja przez orkiestratora. Osobny temat na order_effects_lane.rs (cytaty armyMerge) i auto.rs (okolica.ts:380).
RUNDY: 3/5
DEPLOY/PUSH: NIE WYKONANO
