STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-PANEL-MIASTA-DTO-20261223 (D3 SILNIK-DTO, poz. 26; Evaluator, runda 2/5)
GOAL: front dostaje z silnika dla wskazanego miasta CityPanelDto z tymi danymi panelu, które silnik naprawdę liczy jak web, oraz zasięg miasta do ustawienia kamery; każda brakująca część jest jawnie wymieniona w `gaps`, a nie podana jako zero.
ZMIANY/COMMIT: ocenione 61565072e61aa8614bbd4f86d86a05e410192135 (gałąź claude-wip/d3-panel). Zakres rundy 2 (d8aaef28f..61565072e): 10 plików, wszystkie w allowliście rundy 2: rust-port/engine/src/bridge.rs; rust-port/engine/src/domain/city_panel.rs; rust-port/engine/src/domain/unit_health.rs (diff zawiera wyłącznie linie komentarzy, sprawdzone); rust-port/engine/tests/city_panel_gen_web_vectors.mjs; rust-port/view-model/src/city_panel.rs; rust-port/view-model/src/lib.rs; rust-port/view-model/tests/city_panel_dto.rs; src-tauri/frontend-v2/src/controller/bridgeTypes.ts; controller/cityPanel.ts; controller/cityPanel.test.mjs. Całość gałęzi względem f596948ec (bez scalenia wip) również mieści się w allowliście, poza dyspozycje/. Poza allowlistą: nic (gra/, render_frame.rs, render_payload.rs, map_view.rs, playable.rs, save_load.rs, ui/**, src-tauri/src/**, WERSJE.md, playbook.json nietknięte). validate.rs w r2 nietknięty. Raport operatora 14-operator-r2.md jest niezacommitowanym plikiem w worktree wt-panel. git diff --check d8aaef28f..61565072e: czysto.
TESTY (świeży worktree detached 61565072e, CARGO_INCREMENTAL=0, CARGO_PROFILE_*_DEBUG=0, prywatne katalogi target; worktree i katalogi target usunięte po bramkach):
- engine cargo test --lib: 243 passed, EXIT 0.
- engine cargo test --test bridge_contract: 57 passed, EXIT 0 (w tym garrison_count_matches_the_web_vectors, panel_garrison_counts_only_own_units_on_the_city_hex, handle_answers_the_city_of_the_second_active_seat, handle_rejects_a_foreign_city_like_an_unknown_id).
- engine --test city_panel_web_vectors: 2 passed; --test unit_card_web_vectors: 3 passed; --test r3d_sejw_stan_3d: 33 passed; wszystkie EXIT 0.
- engine cargo fmt --check: EXIT 0. cargo clippy --all-targets -- -D warnings: EXIT 0, bez ostrzeżeń.
- view-model cargo test (wszystkie targety; city_panel_dto 6/6): EXIT 0. cargo fmt --check: EXIT 0. cargo clippy --all-targets -- -D warnings: EXIT 0.
- Generator rust-port/engine/tests/city_panel_gen_web_vectors.mjs uruchomiony na pinie 07d2fbd72 (wyłącznie odczyt; TYPESCRIPT_MODULE z node_modules operatora): cases 18/18 zgodne z tablicą WEB_RANGE (city_panel_web_vectors.rs); garrison: wlasne-miasto-z-oblegajacym=2, miasto-drugiego-wlasciciela=3, pusty-heks=0, pusty-napis-i-brak-oblegania=2, zgodnie z WEB_GARRISON w bridge.rs.
- Front: npm ci (świeży), npm run typecheck (tsc --noEmit): EXIT 0; npm run check: EXIT 0; cityPanel.test.mjs: 7/7; node --test wszystkich src/**/*.test.mjs: 272 pass, 0 fail.
- git merge-tree 61565072e z: origin/rust-port-wip/claude-d3-podswietlenie-budowy-fc (06131e3a1), rust-port-wip/civ3-claude-20261220 (017eafde0), origin/rust-port-wip/civ3-claude-20261220 (1b4e5bbe2): EXIT 0, 0 konfliktów.
- Mutacje ręczne (cofane z kopii pliku, cmp OK, git status czysty po każdej):
  M1: `oblega: false` w rust-port/engine/src/domain/city_panel.rs:87 -> garrison_count_matches_the_web_vectors FAILED, przypadek wlasne-miasto-z-oblegajacym, EXIT 101.
  M3: usunięty GAP_RELIGIA z PANEL_GAPS (city_panel.rs:50) -> FAILED: get_city_panel_wire_shape, get_city_panel_dispatch_is_read_only_and_answers_the_panel, panel_names_every_field_the_state_does_not_carry, EXIT 101.
  Mutacji M2 i zasięgu z raportu operatora nie powtarzałem.

OCENA KRYTERIÓW (dispatch r2, PRAWDA/FAŁSZ):
1. Tabela NAJPIERW: obecna i w większości zgodna z kodem i webem. Linie weba sprawdzone na pinie 07d2fbd72: getUnitsAt main.ts:9335; unitsOnCityHexForLaw armyMerge.ts:1207; gCount cityPanel.ts:3490 (użycie w chipie Garnizon :3495); applyCityPanelWorldView main.ts:6589-6598, rad w :6596; main.ts:32428 to klik kafelka okolicy; getReligionState main.ts:8924; getBuiltBuildingIds main.ts:30814; okolica.ts:46; display-names.ts:18 (trim); cityPanel.ts:1283, 1327, 1333, 1362, 1382, 1400, 1448, 1736, 1822, 4018, 4145-4150, 12538; turn-economy.ts:633 i :1009; economy.ts:832; gra/src/game/unit-card-stats.ts:71 i :85; veteran.ts:65; manpower.ts:320; main.ts:32993, 33093, 33094, 38377. Wada: wiersz Religia, patrz zarzut 1. PRAWDA z uwagą.
2. Komenda odczytu i DTO: PRAWDA dla tożsamości, populacji, zasięgu, budynków (z luką) i garnizonu. Stan bez zmian (test read-only, events puste). Zmiana kontraktu addytywna (pole garrisonCount, luka budynkiBudowa; stała wersji kontraktu nie jest zmieniana w diffie). Plony i żywność nie są podane, nazwane w gaps (plonyBilans, zywnoscIWzrost). Uzasadnienie braku wejść sprawdzone: PlayableCity (playable.rs:443-458) nie ma pracujących kafelków, racji, Porządku ani bogactwa; produkcyjny rachunek plonów to turn_economy_loop.rs:747 zasilany kontekstem ekonomii na modelu City (turn_economy_wire.rs:180-200), a nie PlayableState. Zgodnie z regułą rozstrzygnięcia r2 pkt 1 (niezgodne -> gaps z nazwanym wejściem) luki są uprawnione. PRAWDA z uwagą (D2).
3. gaps zamiast zer: PRAWDA. Budynki: lista pusta plus luka budynkiBudowa (magazyn pusty w produkcji, turn_war_inputs.rs:103). Kultura: pole istnieje, wartość nie rośnie (playable.rs:455), luka nazwana.
4. Bez drugiej kopii reguł: PRAWDA. Liczą: terrain::city_range_for_population, order_effects_lane::count_law_garrison_on_city_hex, stores.buildings_by_city. Port ma też resolve_city_religion_state (order_effects_culture.rs:426); nie został użyty, a powód braku jest w luce religia (patrz zarzut 1).
5. Parytet: zasięg 18/18 PRAWDA (populacje 0, 1, 4, 5, 10, 15, powyżej limitu, ułamkowe i ujemne). Garnizon: 4 wektory z kodu weba, w tym 3 różne miasta, PRAWDA. Plony i żywność: nie podane, więc kryterium dotyczy tylko wartości podanych; warunkowo PRAWDA.
6. Most: PRAWDA. Własne miasto, miasto drugiego fotela (fog active_seat=2, handle_answers_the_city_of_the_second_active_seat), cudze miasto i nieznane id dają tę samą odpowiedź (handle_rejects_a_foreign_city_like_an_unknown_id), z linią weba main.ts:32607 -> :32635 / :32639 w dokumentacji (bridge.rs:1145-1150, 2988-2989).
7. Mutacje: PRAWDA (M1 i M3 wykonane przeze mnie, opisane wyżej).
8. Dekoder, typ komendy i test: PRAWDA. HUD i kamera nie są podłączone: getCityPanel, decodeCityPanelResponse i CityPanelBridgeDto występują tylko w controller/ i w testach.

ZARZUTY (ustalenia do poprawy przez Obronę przed FC; oba to dokumentacja, bez zmiany kodu):
1. Raport 14-operator-r2.md, tabela NAJPIERW, wiersz „Religia”: zdanie „nie podano jej, bo byłaby to wartość domyślna bez wpisu w gaps” jest sprzeczne z tym, że GAP_RELIGIA jest w gaps (rust-port/view-model/src/city_panel.rs:36-38). Prawdziwy powód: stores.religion_by_city jest pusty w produkcji (turn_war_inputs.rs:103), więc stan nie niesie składu wyznań, a domyślna kompozycja z resolve_city_religion_state nie jest wartością z gry. Poprawka: zastąpić powód w wierszu tym faktycznym; kod bez zmian.
2. Cytat gCount: `cityPanel.ts:3495` wskazuje użycie w chipie Garnizon; definicja `const gCount` jest w :3490. Miejsca w commicie: rust-port/engine/src/bridge.rs:2833, rust-port/engine/src/domain/city_panel.rs:76, rust-port/engine/tests/city_panel_gen_web_vectors.mjs:9, rust-port/view-model/src/city_panel.rs:79. Poprawka kosmetyczna: „:3490 (użycie :3495)”. Wynik testów bez wpływu.

DECYZJE DLA ORKIESTRATORA (nie są zarzutami Obrony):
D1. Stopka commita: commit ma `Co-Authored-By: Claude <model> <noreply@anthropic.com>` (zgodnie z aktywną instrukcją atrybucji); dispatch wymaga `Co-Authored-By: Claude <noreply@anthropic.com>`. Dotyczy wyłącznie metadanych commita; wybór przed integracją. Zmiana wymaga przepisania commita.
D2. Plony i żywność (kryteria 2 i 5): rekomendacja Evaluatora wariant (a), czyli PASS-WITH-NOTES tego tematu i osobny temat parytetu plonów i żywności po tym, jak stan sesji niesie wejścia (kandydat D6). Uzasadnienie: zweryfikowany brak wejść w PlayableState (patrz kryterium 2). Wariant (b) wymagałby zmian w stanie poza allowlistą.

NOTATKI (bez wpływu na werdykt):
- Nazwa: DTO podaje surowe city.name; web przycina spacje (display-names.ts:18). Różnica świadoma, pusta nazwa daje to samo ('').
- Liczby testów: porównania 242 -> 243 w raportach dotyczyły różnych drzew (przed i po scaleniu wip f596948ec). Bieżąca liczba lib: 243.
- Raporty 14-operator-r2.md i 15-evaluator-r2.md nie są w commicie (worktree wt-panel). Orkiestrator powinien odebrać je z worktree.
- Lokalne origin/rust-port-wip/civ3-claude-20261220 wskazuje dziś 1b4e5bbe2 (raport operatora podawał ea009609d). merge-tree czysty na obu.
- Logi bramek: /tmp/claude-0/s/895838939024/scratchpad/kontrola/evalr2-logs (engine.log, vm.log, front-all.log, gen.json, mut1.log, mut3.log).

BLOKADY: brak po stronie Evaluatora. Decyzje D1 i D2 należą do orkiestratora.
RUNDY: 2/5; ostatni werdykt: PASS-WITH-NOTES (Evaluator r2); decyzja wymagana: D1, D2 (orkiestrator); poprawki dokumentacji: zarzuty 1-2 (Obrona).
NASTĘPNY KROK: Obrona r2 poprawia zarzuty 1-2 (dokumentacja, bez zmiany kodu); orkiestrator rozstrzyga D1 i D2; potem Final Control na 61565072e lub na nowym commicie z tym samym ID, z ponownym merge-tree ze świeżym wip przed FC.
DEPLOY/PUSH: NIE WYKONANO
