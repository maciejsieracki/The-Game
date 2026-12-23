STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-PANEL-MIASTA-DTO-20261223 (D3 SILNIK-DTO, poz. 26; Obrona, runda 1/5)
GOAL: front dostaje z silnika dla wskazanego miasta CityPanelDto z tymi danymi panelu, które silnik naprawdę liczy jak web, oraz zasięg miasta do ustawienia kamery; każda brakująca część jest jawnie wymieniona w `gaps`, a nie podana jako zero.
ZMIANY/COMMIT: commit b104d0c79 (pełny SHA w polu commit odpowiedzi), gałąź claude-wip/d3-panel, worktree /tmp/claude-0/s/895838939024/scratchpad/wt-panel, na bazie df351f984. Nic nie wypchnięto.
  Allowlista (5 plików, wszystkie w allowliście dispatchu):
  - rust-port/engine/src/bridge.rs (doc GetCityPanel, doc city_panel_for_seat, doc trait EnginePort, komentarz testu obcego miasta, 2 nowe testy przez EngineBridge::handle)
  - rust-port/view-model/src/city_panel.rs (nowy plik: CityPanelInvalid, validate_city_panel przeniesione tutaj; cytat kamery)
  - rust-port/view-model/src/lib.rs (mod city_panel, reeksporty; validate.rs już nie reeksportuje validate_city_panel)
  - rust-port/view-model/src/validate.rs (PRZYWRÓCONY do stanu sprzed commita df351f984; `git diff 121c09d1e HEAD -- rust-port/view-model/src/validate.rs` pusty)
  - rust-port/view-model/tests/city_panel_dto.rs (błędy przez CityPanelInvalid, asercje na pole i regułę)
  Poza allowlistą: nic. gra/, render_frame.rs, render_payload.rs, map_view.rs, playable.rs, save_load.rs, ui/**, src-tauri/src/**, front (src-tauri/frontend-v2), WERSJE.md, playbook.json nie zmienione.
  Raporty 10-operator-r1.md, 11-evaluator-r1.md i 12-obrona-r1.md są niezacommitowanymi plikami roboczymi (jak w r1).

ODPOWIEDZI NA ZARZUTY:
1. PRZYJMUJĘ — poprawiono. Sama funkcja openCityPanelForPlayer (main.ts:7195-7215) nie sprawdza właściciela. Wywołania bez isMe: main.ts:17253 i :27074 (`cities.find(c => c.id === cityId)`), :27083 (`cities.find(c => c.id === prodCityId)`), :34704 i :36382 (callback po zdobyciu), :45732 (`preset.playerCityId`). Guard isMe jest w ścieżce kliknięcia: main.ts:32607 `if (isMe(clickedCity.ownerId))` -> openCityPanelForPlayer w :32635; obce miasto -> resolveEnemyCityClick w :32639. Poprawione: doc GetCityPanel (bridge.rs ok. 128-137), doc city_panel_for_seat (bridge.rs ok. 1145-1150), komentarz testu foreign_city_and_unknown_id_get_the_same_rejection (bridge.rs ok. 2873-2876). Nowy commit opisuje to poprawnie; treść df351f984 zostaje niezmieniona (bez przepisywania historii). Grep po kodzie: brak zdania „tylko z gałęzi własnego miasta” w rust-port i frontendzie.
2. PRZYJMUJĘ — poprawiono. Cytat kamery w view-model/src/city_panel.rs (doc pola range_radius): dystans kamery ustawia applyCityPanelWorldView, main.ts:6589-6598, z `const rad = cityRangeForPopulation(city.population);` w main.ts:6596. main.ts:32428 to `const rad = cityRangeForPopulation(panelCity.population);` w kliknięciu kafelka okolicy (toggleOkolicaTileOnMap w :32431), nie kamera. Korekta wiersza „Zasięg okolicy” w tabeli 10-operator-r1.md: „kamera: applyCityPanelWorldView main.ts:6589-6598 (rad w :6596); main.ts:32428 = klik kafelka okolicy”.
3. PRZYJMUJĘ — poprawiono. bridge.rs trait EnginePort: doc tile_yield (R-CLAUDE-TILE-YIELD-A2-20261222, linie 969-970) stoi nad fn tile_yield (971). Blok city_panel (doc 978-979, fn 980) przeniesiony za tile_yield. Brak wpisów bez dokumentacji wśród tych dwóch metod.
4. PRZYJMUJĘ — poprawiono innym sposobem niż (a) lub (b) z zarzutu: żaden istniejący wariant nie przepina się uczciwie. ViewError (validate.rs:40-100) ma ContractVersion, LengthMismatch, NonFinite, OutOfRange (tylko liczby całkowite z min/max), BadRingHex, HexOrder. Reguły panelu (ujemna liczba, pusty id budynku, nieznana albo podwójna luka) nie mieszczą się w żadnym bez zakłamania typu błędu. Zrobiono: validate_city_panel i osobny typ CityPanelInvalid { field, reason } w rust-port/view-model/src/city_panel.rs (plik z allowlisty). validate.rs przywrócony do stanu 121c09d1e (diff pusty), więc ViewError bez zmian i żaden plik poza allowlistą. Dowód: cargo test view-model: 136 passed, w tym tests/city_panel_dto.rs 6/6 (testy nazywają pole i regułę); clippy -D warnings EXIT 0. Decyzja orkiestratora nie jest potrzebna, chyba że woli wariant z wpisem do ViewError: wtedy trzeba poszerzyć enum o cztery reguły.
5. DO DECYZJI CZŁOWIEKA — zarzut trafny w faktach, nie wykonano pomiaru. Kryteria 2 i 5 dla plonyBilans i zywnoscIWzrost NIE są spełnione: computeView (gra/src/ui/cityPanel.ts:1283-1445 @ 07d2fbd72, bilansLokalny w :1400, wzrost w :1736) zależy od pracujących kafelków, wpisów budynków, mnożników Porządku, racji i stanu bogactwa; w repo jest generator wektorów tylko dla zasięgu (rust-port/engine/tests/city_panel_gen_web_vectors.mjs). Port ma funkcje (economy_yield.rs city_yield_per_turn*, city_growth.rs:243 i :290), ale nie zostały porównane z computeView. Wybrany wariant (b) z zarzutu: oba pola są w `gaps` (GAP_PLONY_BILANS, GAP_ZYWNOSC_WZROST, bez wartości, bez zera) i w tym raporcie kryteria 2 i 5 są oznaczone jako NIESPEŁNIONE dla plonów i żywności. Do decyzji orkiestratora: (i) PASS-WITH-NOTES z osobnym tematem na plony i żywność (wektory z computeView dla co najmniej 3 miast, GetTileYield i wejścia panelu), albo (ii) pomiar w tym temacie w rundzie 2. Do Final Control bez tej decyzji nie wolno iść.
6. PRZYJMUJĘ — dodano dwa testy przez EngineBridge::handle (bridge.rs, moduł city_panel_bridge_tests): handle_answers_the_city_of_the_second_active_seat (PlayableGame::from_state, fog_session_parts ustawia active_seat = 2, miasto ma owner 2; odpowiedź owner 2, brak zdarzeń, stan bez zmian) i handle_rejects_a_foreign_city_like_an_unknown_id (fotel 1, miasto fotela 2 vs id nieznane: ten sam code i komunikat „is not available”, stan bez zmian). Dowód: cargo test --test bridge_contract: 55 passed (przed: 53).
7. PRZYJMUJĘ — werdykt zmieniony, kod bez zmian. Tabela NAJPIERW, wiersz „Nazwa (tytuł)”: LICZY surową nazwę (`city.name`, DTO `name`). Tytuł różni się: cityPanelTitle (cityPanel.ts:10753-10755) -> formatCityMapLabel (display-names.ts:171) -> formatEntityDisplayName, które robi `(ctx.baseName ?? '').trim()` i przy pustej nazwie zwraca '' (display-names.ts:17-19 @ 07d2fbd72). DTO tego nie robi, bo trim byłby drugą kopią reguły wyświetlania. NIE SPRAWDZONO dla nazw z białymi znakami na brzegach i pustej nazwy.
8. DO DECYZJI CZŁOWIEKA — konflikt instrukcji, bez zmiany kodu. Dispatch wymaga dosłownie `Co-Authored-By: Claude <noreply@anthropic.com>`, a aktywna instrukcja atrybucji każe `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Commit b104d0c79 ma wersję z nazwą modelu (zgodnie z instrukcją atrybucji), tak samo jak df351f984; linia Claude-Session jest identyczna w obu. Orkiestrator wybiera wersję przed integracją; zmiana wymagałaby przepisania commita.

TESTY (PRZED = df351f984 wg raportu operatora r1; PO = b104d0c79, uruchomione przeze mnie):
| Bramka | PRZED | PO |
| view-model cargo fmt --check | EXIT 0 | EXIT 0 |
| view-model cargo test (wszystkie targety) | 130 -> 136 passed (r1) | EXIT 0, 136 passed (city_panel_dto 6/6) |
| view-model cargo clippy --all-targets -- -D warnings | EXIT 0 | EXIT 0 |
| engine cargo fmt --check | EXIT 0 | EXIT 0 (po rustfmt tylko w nowych testach bridge.rs) |
| engine cargo test --lib | 242 passed | EXIT 0, 242 passed |
| engine cargo test --test bridge_contract | 53 passed | EXIT 0, 55 passed |
| engine cargo test --test city_panel_web_vectors | 2 passed | EXIT 0, 2 passed |
| engine cargo test --test unit_card_web_vectors | 3 passed | EXIT 0, 3 passed |
| engine cargo clippy --all-targets -- -D warnings | EXIT 0 | EXIT 0, bez ostrzeżeń |
| rust-port/client cargo check --all-targets | EXIT 0 | EXIT 0, bez ostrzeżeń |
| src-tauri cargo check --lib | EXIT 0 | EXIT 0, bez ostrzeżeń |
| git diff --check (także --cached) | OK | OK |
| git merge-tree HEAD z origin/rust-port-wip/claude-d3-bitwa-dto-fc | nie robiono w r1 (ewaluator: EXIT 0 dla df351f984) | EXIT 0, brak konfliktów |
Front (tsc, npm run check, node --test): NIE uruchamiano w tej rundzie, bo żaden plik frontu nie został zmieniony; wynik z r1 (253 pass) nie został przeze mnie powtórzony.
Mutacje: NIE powtarzano w tej rundzie. Mutowane miejsca (zasięg, budynki, luka) nie zmieniły się; nowe testy handle nie były mutowane.
Target cargo (.target w worktree) usunięty po bramkach.

NAJPIERW — korekty tabeli operatora (wiersze do poprawy, reszta bez zmian):
- Zasięg okolicy: „kamera: applyCityPanelWorldView main.ts:6589-6598 (rad w :6596); main.ts:32428 = klik kafelka okolicy, nie kamera”.
- Nazwa (tytuł): „LICZY surową nazwę; tytuł różni się trimem (display-names.ts:18) i dla pustej nazwy daje ''; NIE SPRAWDZONO dla białych znaków na brzegach”.
- Plony, Żywność netto i wzrost, Kultura, Religia, Garnizon: bez zmian (NIE SPRAWDZONO / STAN NIE NIESIE), zgodnie z gaps.

BLOKADY:
- Kryteria 2 i 5 dla plonyBilans i zywnoscIWzrost NIE spełnione (zarzut 5): decyzja orkiestratora (i) albo (ii).
- Konflikt stopki commita (zarzut 8): decyzja orkiestratora.
- Pozostałe gaps (kolejkaProdukcji, populacjaWTurze, kultura, religia, garnizon) bez zmian: STAN NIE NIESIE albo NIE SPRAWDZONO, zgodnie z tabelą.

NASTĘPNY KROK: decyzja orkiestratora w sprawie zarzutów 5 i 8. Potem Evaluator r2 na b104d0c79 (runda 2/5). Final Control dopiero po decyzji i po ponownym merge-tree ze świeżym wip.
RUNDY: 1/5; ostatni werdykt: FAIL (Evaluator r1); decyzja wymagana: pkt 5 i pkt 8.
DEPLOY/PUSH: NIE WYKONANO
