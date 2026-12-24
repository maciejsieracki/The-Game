# DISPATCH R-CLAUDE-R3D-D3-PANEL-MIASTA-DTO-20261223 (dział D3 SILNIK-DTO, pozycja 26)
RUNDA: 1/5. DATA: 2026-12-23. DOMAIN: GAME. ŚCIEŻKA: A (Workflow). MODEL: HAIKU/high na wszystkich etapach.
WYZWALACZ: przydział orkiestratora (ZADANIA-DZIALOW.md, D3 poz. 26; tabela montażu D2-21, wiersze onCityPanelOpen/Close); zwolnił się slot po D3-25.
BAZA: d5103245a94037a72c604773db8206d07dc1c728 = lokalne scalenie wip fc4715dfac225623143c5c19115ca3557af59f5d z gałęzią rust-port-wip/claude-d3-karta-jednostki-dto-fc@fa77073e7 (D3-25, jeszcze niescalona; ten sam most i te same typy frontu).

## KONTEKST (wstępny odczyt, do potwierdzenia)
- Web pin 07d2fbd72: gra/src/ui/cityPanel.ts (`CityPanelConfig` :331, `showCityPanel` :12538), main.ts `openCityPanelForPlayer` :7195 i miejsce, w którym main.ts podaje haki CityPanelConfig; game/okolica.ts `cityRangeForPopulation` :46.
- Port: `CityViewDto` (engine/src/domain/city_view.rs:581-622) nie ma treści panelu; `city_range_for_population` (terrain.rs:251) już jest; budynki: `stores.buildings_by_city` (playable.rs:1055); magazyn: `economy.city_stock`; plony heksu: GetTileYield. RENDER_FRAME_STATE_DEFAULTS w render_frame.rs opisuje dane, których stan nie ma (m.in. magazyn, populacja na żywo, kolejka).
- Kolejka produkcji gracza powstaje w D6-29, porządek miast w D6-34. Wzór komendy odczytu: GetUnitCard z D3-25 (bridge.rs, view-model/src/unit_card.rs, controller/unitCard.ts), razem z polem `gaps`.

## NAJPIERW
Stan PRZED (testy z BRAMKI) i tabela: każda wartość pokazywana przez panel miasta gracza w webie (nagłówek, plony i ich bilans, żywność i wzrost, kolejka, budynki, zasięg, kultura, religia, garnizon) -> funkcja i linia weba -> stan i funkcja portu (linia) -> LICZY / STAN NIE NIESIE / NIE SPRAWDZONO.

## GOAL
Front dostaje z silnika dla wskazanego miasta CityPanelDto z tymi danymi panelu, które silnik naprawdę liczy tak jak web, oraz zasięg miasta do ustawienia kamery; każda brakująca część jest jawnie wymieniona w odpowiedzi, a nie podana jako zero.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Tabela z „NAJPIERW” w raporcie.
2. Jedna komenda odczytu w moście i CityPanelDto w view-model: tożsamość miasta, populacja, zasięg, zbudowane budynki, a także plony i żywność w tym zakresie, w jakim istniejąca funkcja portu liczy je jak web. Stan bez zmian, bez StateChanged, zmiana kontraktu addytywna.
3. Czego stan nie niesie (na pewno kolejka produkcji gracza do czasu D6-29), jest w `gaps` z nazwą; żadnej wartości wymyślonej, zerowej ani domyślnej bez wpisu w `gaps`.
4. Bez drugiej kopii reguł gry: wartości liczą istniejące funkcje silnika. Brak funkcji = kandydat D6 z miejscem w webie, nie nowa implementacja.
5. Test parytetu z wektorami wygenerowanymi z kodu weba na pinie dla każdej podawanej wartości liczbowej: zasięg dla populacji 0, 1, 4, 5, 10, 15 i powyżej limitu; plony i żywność (jeśli podane) dla co najmniej trzech różnych miast. Generator w repo.
6. Test przez most na prawdziwej sesji: własne miasto, miasto drugiego fotela, cudze miasto, nieznane id. Zachowanie dla cudzego miasta jak w webie, z linią; aktywny fotel, nie stałe id 1.
7. Mutacje: zmiana zasięgu, pominięcie budynku, usunięcie wpisu z `gaps` czerwienią testy.
8. Dekoder i typ komendy we froncie z testem; HUD i kamera NIE podłączone (D2).

## ALLOWLISTA
rust-port/engine/src/bridge.rs, rust-port/engine/src/domain/mod.rs, nowy rust-port/engine/src/domain/city_panel.rs; rust-port/engine/tests/bridge_contract.rs, nowe rust-port/engine/tests/city_panel_*; rust-port/view-model/src/{lib.rs,validate.rs (tylko nowa funkcja)}, nowy view-model/src/city_panel.rs i test view-model/tests/city_panel_dto.rs; src-tauri/frontend-v2/src/controller/{bridgeTypes.ts,bridgeTypes.typetest.ts,commands.ts (tylko nowe pole)}, nowe controller/cityPanel.ts i cityPanel.test.mjs, viewmodel/types.ts (tylko typy panelu); wymuszone przez kompilator gałęzie match w innych plikach (wymień je w raporcie); dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-PANEL-MIASTA-DTO-20261223/.
NIE: render_frame.rs (D3-23), src-tauri/src/render_payload.rs (D3-24), map_view.rs (D3-8), playable.rs, save_load.rs, produkcja i komendy kolejki (D6-29), ui/** i src-tauri/src/** (D2), renderer, gra/, WERSJE.md, playbook.json.

## BRAMKI
engine: nowe testy, bridge_contract, unit_card_web_vectors, --lib; view-model: cargo test; client: cargo check --all-targets; src-tauri: cargo check --lib; clippy -D warnings i cargo fmt --check na CAŁYM engine i view-model (D3-25 dostało FAIL za fmt pliku testu); front: tsc, npm run check, node --test wszystkich *.test.mjs; git diff --check. Wynik obok stanu PRZED. Przed Final Control git merge-tree ze świeżym wip i z origin/rust-port-wip/claude-d3-bitwa-dto-fc (też zmienia most).
PLIKI POMOCNICZE: tylko nazwy `panel-*` w scratchDir (równolegle pracują inne tematy); mutacje cofaj z kopii pliku, nie przez git checkout. CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR, usunięty po bramkach.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz wektorów z portu zamiast z weba. Zakaz twierdzenia „silnik liczy jak web” bez porównania liczb. Zakaz twierdzenia o webie bez linii. Raport nazywa wprost, które części panelu zostają puste. Stopka commitów: Co-Authored-By: Claude <noreply@anthropic.com>, bez nazwy modelu.
## PROCEDURA PRZY FAIL
Konkretny defekt i poprawka, to samo ID i ta sama gałąź; po 5 rundach LIMIT-5-EXCEEDED.
## GRANICE
R-PROC-AUTOBOT.md §9. Bez pushu, merge, PR i deployu; bez uruchamiania natywnej aplikacji.

---
# RUNDA 2/5 (dopisek nadpisuje wcześniejsze części tam, gdzie się różnią)
DATA: 2026-12-23. MODEL: HAIKU/high. WYZWALACZ: Evaluator r1 FAIL, Obrona DECISION_REQUIRED (raporty 11 i 12); kod po Obronie jest na gałęzi, scalony z wip f596948ec4f3632ac4849d891ea2945dd78790a0 (zawiera już D3-25 i D3-3).
ROZSTRZYGNIĘCIA DZIAŁU (nie zwracaj ich ponownie jako DECISION_REQUIRED):
1. Zarzut 5: pomiar plonów i żywności jest w zakresie tego tematu (kryteria 2 i 5). „NIE SPRAWDZONO" nie jest dopuszczalnym powodem wpisu w `gaps`.
   - Porównaj istniejące funkcje portu (economy_yield.rs city_yield_per_turn*, city_growth.rs, i to, czego używa tura sesji) z webowym computeView (cityPanel.ts:1283-1445, bilansLokalny :1400, cityFoodSplit :1558, wzrost :1736) na wektorach wygenerowanych z weba dla co najmniej trzech różnych miast, z wejściami, które stan sesji naprawdę niesie.
   - Zgodne: wartość wchodzi do CityPanelDto z testem parytetu. Niezgodne: wpis w `gaps` nazywa konkretne brakujące wejście stanu lub funkcję (plik i linia w webie), a raport zgłasza kandydata D6. Nie poprawiaj reguł gry.
2. Kultura i religia: raport r1 twierdzi, że stan ich nie niesie, a stan ma `PlayableCity.culture` (playable.rs, komentarz mówi, że nie rośnie między turami) i `stores.religion_by_city` (playable.rs; web `resolveCityReligionState`). Sprawdź każde pole sekcji panelu z osobna: podaj to, co da się policzyć jak web, resztę nazwij. To samo dla garnizonu (`inGarnizon`).
3. Zarzut 8: stopka „Co-Authored-By: Claude <noreply@anthropic.com>”; ewentualną nazwę modelu usuwa publikacja działu. Nie jest to blokada.
4. Zarzut 4: rozwiązanie Obrony (validate_city_panel w city_panel.rs, validate.rs bez zmian) przyjęte.
DO DOPISANIA PRZY OKAZJI (tylko komentarze):
5. bridge.rs, `unit_card_for_unit` i opis testu `hidden_foreign_and_unknown_units_get_the_same_rejection`: karta obcej jednostki tylko wtedy, gdy jest widoczna, to decyzja właściciela z 2026-12-23, świadome odstępstwo od webu, bo web zdradza w ten sposób mgłę wojny (zamiast „decision D2 of dispatch round 2”).
6. rust-port/engine/src/domain/unit_health.rs (dopisany do allowlisty, tylko komentarze): numery linii weba unit-card-stats.ts :65 -> :71 (roundCardStat) i :79 -> :85 (effectiveMaxHp), wszystkie wystąpienia; sprawdź na pinie.
BRAMKI: jak w rundzie 1, w tym front (Obrona go nie uruchamiała) oraz engine r3d_sejw_stan_3d. git merge-tree ze świeżym wip i z origin/rust-port-wip/claude-d3-podswietlenie-budowy-fc przed Final Control.
Raport tej rundy: 14-operator-r2.md, z poprawioną pełną tabelą „NAJPIERW”.
