STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-PANEL-MIASTA-DTO-20261223 (D3 SILNIK-DTO, poz. 26; Evaluator, runda 1/5)
GOAL: front dostaje z silnika dla wskazanego miasta CityPanelDto z tymi danymi panelu, które silnik naprawdę liczy jak web, oraz zasięg miasta do ustawienia kamery; każda brakująca część jest jawnie wymieniona w `gaps`, a nie podana jako zero.
ZMIANY/COMMIT: ocenione df351f984d0bcd88b3476dce377451e69e34a11d (gałąź claude-wip/d3-panel, baza d5103245a). 15 plików: wszystkie w allowliście dispatchu, poza odchyleniem w pkt 4 (validate.rs: nowy wariant ViewError). Nic nie dotyka gra/, render_frame.rs, render_payload.rs, map_view.rs, playable.rs, save_load.rs, ui/**, src-tauri/src/**, WERSJE.md, playbook.json. `git diff --check` czysty. Świeży worktree (detached df351f984) usunięty wraz z katalogiem .target-eval. Raport operatora (10-operator-r1.md) jest niezacommitowanym plikiem roboczym w worktree wt-panel; commit go nie zawiera.

TESTY (wykonane przeze mnie w świeżym worktree df351f984; CARGO_INCREMENTAL=0, CARGO_PROFILE_*_DEBUG=0, prywatny CARGO_TARGET_DIR):
- view-model cargo test: EXIT 0, wszystkie targety ok (łącznie city_panel_dto 6/6).
- view-model cargo fmt --check: EXIT 0.
- engine cargo fmt --check: EXIT 0.
- engine cargo test --test city_panel_web_vectors: EXIT 0, 2 passed.
- engine cargo test --test bridge_contract: EXIT 0, 53 passed (w tym 7 bridge::city_panel_bridge_tests i 2 kontraktowe; bridge.rs jest włączany przez #[path] do tego targetu, więc --lib ich nie uruchamia; mój filtr --lib city_panel dał 0 testów, to nie jest defekt).
- engine cargo test --test unit_card_web_vectors: EXIT 0.
- engine cargo clippy --all-targets -- -D warnings: EXIT 0. view-model clippy --all-targets -- -D warnings: EXIT 0.
- Generator city_panel_gen_web_vectors.mjs uruchomiony na pinie 07d2fbd72 (TYPESCRIPT_MODULE z node_modules operatora, tylko odczyt): 18 przypadków zgodnych 1:1 z tablicą WEB_RANGE w rust-port/engine/tests/city_panel_web_vectors.rs (np. 0->0, 1->5, 4->5, 5->5, 6->6, 15->15, 16->15, 40->15, 3.7->5, 4.999->5, -1->0, -0.5->0). Stałe CITY_RANGE_MIN=5, CITY_RANGE_CAP=15, zgodne z miasto-params.json.
- Front: npm run typecheck (tsc --noEmit): EXIT 0. npm run check: EXIT 0. node --test cityPanel.test.mjs: 6/6. node --test wszystkich 34 plików *.test.mjs: 253 pass, 0 fail (zgodnie z raportem operatora).
- Połączenie HUD/kamera: brak konsumenta getCityPanel / decodeCityPanelResponse poza controller/cityPanel.ts i testami (D2 nie podłączone, zgodnie z dispatchem).
- Scalanie próbne (dispatch wymaga przed FC): git merge-tree df351f984 z origin/rust-port-wip/claude-d3-bitwa-dto-fc (c289b8786): EXIT 0, bez konfliktów. Świeżość wip fc4715dfa nie była sprawdzana.
- Nie odtwarzałem mutacji operatora (zasięg, budynki, luka); liczby operatora przyjmuję bez powtórzenia.
- Porównanie z kodem weba (pin 07d2fbd72, tylko git show): cityRangeForPopulation (okolica.ts:46-50) i terrain::city_range_for_population (terrain.rs:251-269) są semantycznie zgodne: floor, pop<=0 -> 0, max(baza, min(pop, cap)), niefinite -> 0.

BLOKADY: brak blokad po mojej stronie. Dwa punkty wymagają decyzji orkiestratora (pkt 4 i pkt 5).

ZARZUTY (wszystkie w zakresie tematu; kod i bramki są zielone, wady dotyczą dokumentacji, przypięcia dokumentacji, allowlisty i kompletności kryterium 2):

1. Fałszywe twierdzenie o webie: „openCityPanelForPlayer tylko z gałęzi własnego miasta (main.ts:32635)”. Miejsca: rust-port/engine/src/bridge.rs:129-131 (doc EngineCommand::GetCityPanel), :1142-1143 (doc city_panel_for_seat), :2871 (komentarz testu foreign_city_and_unknown_id_get_the_same_rejection), oraz treść commita (akapit „Panel tylko dla miasta aktywnego fotela”). Fakty z weba @07d2fbd72: openCityPanelForPlayer (main.ts:7195) NIE sprawdza właściciela; wywołania: main.ts:17253 i :27074 (miasto znalezione po id bez isMe), :27083, :19011 i :26537 (z isMe), :30149 i :30387 (haki testowe), :34704 i :36382 (po przejęciu miasta), :45732. Jedyna gałąź z guardem isMe to kliknięcie miasta: `if (isMe(clickedCity.ownerId))` w main.ts:32607, otwarcie w :32635; obce miasto idzie do resolveEnemyCityClick (main.ts:32639). Poprawka: opisać regułę jako wynik ścieżki kliknięcia (main.ts:32607-32635) i wprost napisać, że sama funkcja openCityPanelForPlayer właściciela nie sprawdza; nie twierdzić, że wszystkie wywołania dotyczą własnych miast. Reguła „obce i nieznane id dają ten sam błąd” pozostaje decyzją portu, a nie kopią weba.

2. Błędny cytat kamery: rust-port/view-model/src/city_panel.rs:61-62 podaje „ustawia kamerę panelu (main.ts:32428)”. Linia 32428 to kliknięcie kafelka okolicy przy otwartym panelu (toggleOkolicaTileOnMap), nie kamera. Kamerę ustawia applyCityPanelWorldView (main.ts:6589-6598): rad = cityRangeForPopulation(city.population) w main.ts:6596, dist = max(14, min(42, 10 + rad*3.8)). Poprawka: zmienić cytat na main.ts:6596 (i opis na „dystans kamery”). Ten sam błędny cytat trzeba poprawić w tabeli raportu operatora, jeśli jest tam powtórzony.

3. Przypięcie dokumentacji w trait EnginePort: rust-port/engine/src/bridge.rs:966-977. Doc-komentarz tile_yield (R-CLAUDE-TILE-YIELD-A2-20261222, linie 966-967) stoi teraz nad fn city_panel (linia 970), a fn tile_yield (linia 977) nie ma żadnej dokumentacji. rustdoc pokaże zły opis dla obu metod. Poprawka: przenieść blok GetCityPanel (linie 968-969) wraz z fn city_panel (970-975) za fn tile_yield (poniżej linii 982), tak aby doc tile_yield wrócił nad tile_yield.

4. Odchylenie od allowlisty: rust-port/view-model/src/validate.rs. Dispatch dopuszcza w tym pliku „tylko nową funkcję” (validate_city_panel). Commit dodaje też wariant ViewError::BadCityPanel (validate.rs:82-84) i ramię Display (validate.rs:124). Dodatkowo bad_panel jest nową funkcją prywatną (dopuszczalna). Poprawka: albo (a) przenieść błąd na istniejący wariant, albo (b) zostawić wariant, ale w raporcie operatora wprost zaznaczyć go jako wymuszony przez typ błędu i poprosić orkiestratora o dopisanie do allowlisty przed Final Control. Decyzja orkiestratora.

5. Kryterium 2 i 5 niedomknięte: plony i żywność (plonyBilans, zywnoscIWzrost) nie zostały zmierzone, mimo że funkcje portu istnieją: economy_yield.rs city_yield_per_turn* (linie ok. 471, 726, 938) i city_growth.rs (243, 290). Odpowiedniki weba: computeView (cityPanel.ts:1283-1445), bilansLokalny (cityPanel.ts:1400), wzrost (cityPanel.ts:1736). Dispatch wymaga w DTO tych wartości, które istniejąca funkcja liczy jak web, oraz wektorów dla co najmniej trzech miast. Operator oznaczył je NIE SPRAWDZONO, co jest uczciwe, ale kryterium 2 pozostaje niespełnione. Gaps są poprawne (nie ma zer). Poprawka: albo (a) zmierzyć i dodać wektory z generatora z kodu computeView (pin 07d2fbd72), dla >=3 miast, albo (b) jawnie oznaczyć kryterium 2 jako niespełnione dla plonów i żywności w raporcie i zgłosić do decyzji orkiestratora. Nie wolno przejść do Final Control z ocenianym statusem PASS-WITH-NOTES bez tej decyzji.

6. Test „przez most” tylko częściowo przez most (nit): dla drugiego fotela i obcego miasta testy bridge.rs (linie ok. 2800-2875) wywołują helper city_panel_for_seat bezpośrednio, nie EngineBridge::handle. Przypadki własne i nieznane id przechodzą przez handle (get_city_panel_dispatch_..., get_city_panel_rejects_...). Poprawka (opcjonalna): dodać po jednym przypadku przez EngineBridge::handle dla drugiego fotela i obcego miasta.

7. Nazwa w tabeli NAJPIERW zawyżona (nit): DTO podaje surowe city.name (rust-port/engine/src/domain/city_panel.rs:~ linia 106 w pliku z dispatchu, funkcja city_panel_dto). Web tytuł miasta gracza to formatCityMapLabel -> formatEntityDisplayName, który robi trim (gra/src/game/display-names.ts, formatEntityDisplayName). Wiersz „Nazwa (tytuł)” w tabeli nie powinien mieć werdyktu LICZY bez zastrzeżenia; poprawka: werdykt „LICZY surową nazwę, tytuł nie zgodny (trim)”.

8. Stopka commita (nit, decyzja orkiestratora): dispatch wymaga „Co-Authored-By: Claude <noreply@anthropic.com>, bez nazwy modelu”. Commit ma „Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>”. Operator zgłosił konflikt sam. Nie wymaga zmiany kodu; orkiestrator wybiera wersję przed integracją.

OCENA KRYTERIÓW (dispatch, PRAWDA/FAŁSZ):
1. Tabela NAJPIERW: obecna, kompletna, z zastrzeżeniami z pkt 7. Częściowo PRAWDA.
2. Komenda odczytu i DTO: PRAWDA dla tożsamości, populacji, zasięgu, budynków; plony i żywność NIE zmierzone (pkt 5). Stan bez zmian i bez StateChanged: PRAWDA (bridge.rs dispatch, events puste; test get_city_panel_dispatch_is_read_only...). CONTRACT_VERSION bez zmiany, pole opcjonalne: PRAWDA.
3. gaps zamiast zer: PRAWDA (7 nazw, żadnej wartości zerowej; budynki bez wpisu = pusta lista zgodnie z web `?? []`, main.ts:30814).
4. Bez drugiej kopii reguł: PRAWDA (terrain::city_range_for_population, stores.buildings_by_city).
5. Wektory z kodu weba: PRAWDA dla zasięgu (18 przypadków zweryfikowanych ponownie). Plony i żywność: NIE SPEŁNIONE (pkt 5).
6. Test przez most: CZĘŚCIOWO (pkt 6); zachowanie dla obcego miasta z linią: LINIA ISTNIEJE, ale cytat jest zbyt szeroki (pkt 1).
7. Mutacje: NIE ODTWORZONE przeze mnie; przyjęte z raportu operatora.
8. Dekoder i typ komendy, HUD i kamera niepodłączone: PRAWDA (npm check, tsc, cityPanel.test.mjs 6/6).

Linie web sprawdzone w pinie 07d2fbd72 (zgodne): main.ts:30814, 7195, 13748, 32573, 32607, 32635, 32639, 6589-6598; cityPanel.ts:12538, 1283, 1354, 1361, 1400, 1736, 340, 351, 410, 3286, 3292, 3495, 4018, 10753, 11321.

NASTĘPNY KROK: Operator, runda 2 (ten sam TEMAT, ten sam ID, gałąź claude-wip/d3-panel): poprawki pkt 1, 2, 3; pkt 4 i pkt 5 wymagają decyzji orkiestratora (albo poprawka, albo jawne zgłoszenie); pkt 6-8 opcjonalnie. Potem Evaluator r2 na nowym commicie. Przed Final Control: ponowić merge-tree ze świeżym wip i z origin/rust-port-wip/claude-d3-bitwa-dto-fc.
RUNDY: 1/5; ostatni werdykt: FAIL (Evaluator r1); decyzja wymagana: pkt 4 i pkt 5.
DEPLOY/PUSH: NIE WYKONANO
