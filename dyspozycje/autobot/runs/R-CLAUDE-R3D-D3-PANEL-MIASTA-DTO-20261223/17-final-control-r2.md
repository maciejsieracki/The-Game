# 17 — Final Control, runda 2/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-PANEL-MIASTA-DTO-20261223
GOAL: Front dostaje z silnika dla wskazanego miasta CityPanelDto z danymi panelu, które silnik naprawdę liczy jak web, oraz zasięg miasta do kamery; każda brakująca część jest nazwana w `gaps`, a nie podana jako zero.

ZMIANY/COMMIT: Stan kontrolowany: de22d17d5 (gałąź claude-wip/d3-panel). Merge-base z f596948ec (scalenie wip przed rundą 2) to f596948ec. Zakres f596948ec..HEAD: 21 plików, +1823/−16. Zakres mieści się w allowlist z dispatchu: bridge.rs, domain/mod.rs, domain/city_panel.rs (nowy), domain/unit_health.rs (tylko komentarze), tests/bridge_contract.rs, tests/city_panel_web_vectors.rs i city_panel_gen_web_vectors.mjs (nowe), view-model lib.rs i city_panel.rs (nowy), view-model/tests/city_panel_dto.rs (nowy), frontend controller: bridgeTypes.ts, bridgeTypes.typetest.ts, commands.ts, cityPanel.ts i cityPanel.test.mjs (nowe), oraz katalog runs tematu. Poza allowlistą nic nie zmieniono: render_frame.rs, render_payload.rs, map_view.rs, playable.rs, save_load.rs, ui/**, src-tauri/src/**, gra/, WERSJE.md, playbook.json są nietknięte. validate.rs i viewmodel/types.ts nie są zmienione (dozwolone, niewymagane). Wymuszone gałęzie match w innych plikach: brak (GetUnitCard występuje tylko w bridge.rs i view-model/unit_card.rs). Obrona de22d17d5 zmieniła wyłącznie linie komentarzy w czterech plikach kodu. Commity nie są wykonywane przez FC; worktree kontrolny usunięty; brak brancha i brak pushu.

## Tabela kryteriów końca (K1)

Pomiar wykonany na de22d17d5 w świeżym worktree (detached), usuniętym na końcu.

| # | Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|---|
| 1 | Tabela „NAJPIERW” w raporcie | NIE MIERZONO (osobno, patrz niżej): wymaga czytania katalogu raportów, którego ta kontrola nie czyta | nie zmierzono |
| 2 | Jedna komenda odczytu w moście, CityPanelDto (tożsamość, populacja, zasięg, budynki, plony i żywność w zakresie, w jakim port liczy jak web), stan bez zmian, bez StateChanged, kontrakt addytywny | bridge.rs:1506-1521: `GetCityPanel` zwraca `BridgeResult::State` z klonem stanu i `events: Vec::new()`; test `get_city_panel_dispatch_is_read_only_and_answers_the_panel`: ok. Diff kontraktu: tylko dopiski (CityPanelDto, pole `city_panel` z `skip_serializing_if`, `get_city_panel` w COMMAND_KINDS 25→26 i RUST_COMMAND_KINDS 23→24). Usunięte linie w bridge.rs to przepisane komentarze i zmiana listy importu. Plony i żywność nie są w DTO: luka nazwana (GAP_PLONY_BILANS, GAP_ZYWNOSC_WZROST), patrz D2 | spełnione (plony i żywność jako nazwana luka) |
| 3 | Czego stan nie niesie: w `gaps` z nazwą; brak wartości wymyślonej, zerowej lub domyślnej bez wpisu | test `panel_names_every_field_the_state_does_not_carry`: ok; mutacja m3 (usunięcie GAP_RELIGIA z gaps): 3 testy czerwone. DTO nie ma żadnego pola plonów, kultury ani religii | spełnione |
| 4 | Bez drugiej kopii reguł gry | domain/city_panel.rs korzysta z `terrain::city_range_for_population` (terrain.rs:251), `order_effects_lane::count_law_garrison_on_city_hex` (order_effects_lane.rs:249) i `stores.buildings_by_city`; brak nowej reguły | spełnione |
| 5 | Test parytetu z wektorami z kodu weba @07d2fbd72: zasięg dla populacji 0, 1, 4, 5, 10, 15 i powyżej limitu; plony i żywność (jeśli podane) dla ≥3 miast; generator w repo | Ponowne uruchomienie `node rust-port/engine/tests/city_panel_gen_web_vectors.mjs` (pin domyślny 07d2fbd72): 18 przypadków zasięgu, wszystkie identyczne z tabelą WEB_RANGE w city_panel_web_vectors.rs (test ok, 2/2). 4 wektory garnizonu identyczne z WEB_GARRISON w bridge.rs (liczby i listy jednostek); test `garrison_count_matches_the_web_vectors`: ok. Plony i żywność nie są podane, więc wektory nie są wymagane | spełnione |
| 6 | Test przez most na sesji: własne miasto, miasto drugiego fotela, cudze, nieznane id; aktywny fotel, nie stałe id 1 | testy ok: `own_city_panel_carries_identity_population_range_and_buildings`, `handle_answers_the_city_of_the_second_active_seat`, `handle_rejects_a_foreign_city_like_an_unknown_id`, `foreign_city_and_unknown_id_get_the_same_rejection`, `owner_of_the_panel_is_the_active_human_seat`. Reguła: bridge.rs:1151-1166 porównuje właściciela z `fog.active_seat` | spełnione |
| 7 | Mutacje: zmiana zasięgu, pominięcie budynku, usunięcie wpisu z gaps — testy czerwone | FC wykonał trzy mutacje w kopii domain/city_panel.rs i po każdej przywrócił plik (cmp, zgodność). m1 `range_radius + 1.0`: exit 101, 2 testy FAILED (`own_city_panel_carries…`, `range_matches_the_web_rule_at_the_edges`). m2 pominięcie budynków (`get(&u64::MAX)`): exit 101, 1 test FAILED (`own_city_panel_carries…`). m3 bez GAP_RELIGIA w gaps: exit 101, 3 testy FAILED (`panel_names_every_field…`, `get_city_panel_wire_shape`, `get_city_panel_dispatch_is_read_only…`). Pierwsze uruchomienie mutacji użyło złego filtra (`--lib`, 0 testów) i zostało odrzucone; powtórzono z `--test bridge_contract` | spełnione |
| 8 | Dekoder i typ komendy we froncie z testem; HUD i kamera nie podłączone (D2) | `cityPanel.test.mjs`: 7/7 ok; `node --test` 48 plików: 418/418; `tsc --noEmit`: 0; typetest `_CmdCityPanel`, `_TwentyFourKinds`. Żaden moduł runtime nie importuje `controller/cityPanel` poza testem. `ui/**` i `main` bez wiązania. Funkcje `city_panel_*` w src-tauri/src/gpu3d/camera.rs są w bazie, nie w diffie | spełnione |
| R2-1 | Pomiar plonów i żywności z wejściami, które stan naprawdę niesie (rozstrzygnięcie działu 1) | PlayableCity ma wyłącznie: id, owner_id, name, position, is_capital, population, culture (playable.rs:443-458). Brak kafelków pracy, mnożników Porządku, podziału handlu i pracy. `run_economy_tick_for_game` nie ma wywołania poza wire i komentarzami (ścieżka sesji nie liczy plonów). Luka GAP_PLONY_BILANS nazywa wejścia z linią weba (cityWorkedTilesForEconomy turn-economy.ts:633, toEconomyCity :1009, getOrderYieldMults cityPanel.ts:1362, cityYieldPerTurn economy.ts:832) | spełnione jako nazwana luka (D2) |
| R2-2 | Kultura, religia i garnizon pole po polu (rozstrzygnięcie 2) | Kultura: `PlayableCity::culture` nie rośnie między turami (playable.rs:455-457) → GAP_KULTURA. Religia: `stores.religion_by_city` pusty w produkcji (turn_war_inputs.rs:103) → GAP_RELIGIA. Garnizon: policzony (`garrison_count`), test ok | spełnione |
| R2-3 | Atrybucja commitów (zarzut 8 z rundy 2) | patrz D1 | poza kryteriami, decyzja |
| R2-4 | `validate_city_panel` w city_panel.rs, validate.rs bez zmian (rozstrzygnięcie 4) | validate_city_panel: view-model/src/city_panel.rs:115; validate.rs nie występuje w diffie | spełnione |
| R2-5 | Komentarz decyzji właściciela (karta obcej jednostki) w bridge.rs | bridge.rs:1195 i :2626 zawierają „owner decision of 2026-12-23” | spełnione |
| R2-6 | unit_health.rs tylko komentarze; :71 i :85 zgodnie z pinem | diff unit_health.rs: wyłącznie linie komentarza. Pin: `roundCardStat` unit-card-stats.ts:71, `effectiveMaxHp` :85; brak pozostałych odwołań do :65 i :79 | spełnione |

### Kryteria, których nie zmierzono (osobno, z powodem)

- K1 pkt 1, tabela „NAJPIERW” w raporcie 14-operator-r2.md: wymaga czytania katalogu raportów dyspozycji. Zgodnie z zleceniem tej kontroli katalogu raportów nie czytano. Tekst raportów (zdanie o Religii, wiersz Garnizon, cytat w 10-operator-r1.md) nie został sprawdzony. Sprawdzono wyłącznie kod i commity, na które raporty się powołują.

## Gates (BRAMKI)

Wszystkie wyniki na de22d17d5:
- engine: `cargo test --lib` 243/243; `--test bridge_contract` 57/57 (w tym 13 testów panelu miasta); `--test city_panel_web_vectors` 2/2; `--test r3d_sejw_stan_3d` 33/33; `--test unit_card_web_vectors` 3/3.
- view-model: `cargo test` 136/136.
- `cargo clippy --all-targets -- -D warnings`: engine i view-model, 0 diagnostyk.
- `cargo fmt --check`: engine i view-model, exit 0.
- src-tauri: `cargo check --lib`, exit 0, 0 ostrzeżeń. client: `cargo check --all-targets`, exit 0.
- front: `tsc --noEmit` exit 0; `npm run check` exit 0; `node --test` 418/418; `cityPanel.test.mjs` 7/7.
- `git diff --check f596948ec..HEAD`: exit 0.
- `git merge-tree --write-tree` z HEAD: wip 017eafde0 (rust-port-wip/civ3-claude-20261220) czysto; origin/rust-port-wip/claude-d3-podswietlenie-budowy-fc (06131e3a1) czysto.

## Zarzuty (werdykty)

Zarzut 1, wiersz „Religia” i zdanie o „wartości domyślnej bez wpisu w gaps”: NAPRAW (zarzut trafny, poprawka wykonana). Sprawdzono w kodzie: GAP_RELIGIA jest w gaps (view-model/src/city_panel.rs:40 i :53; engine domain/city_panel.rs:50), więc zdanie o braku wpisu było sprzeczne. Komentarz DTO (view-model/src/city_panel.rs:36-39) podaje powód faktyczny: `stores.religion_by_city` (playable.rs:1062) jest pusty w produkcji (turn_war_inputs.rs:103). Domyślna kompozycja z populacji to `default_city_religion_state` (order_effects_culture.rs:415), a `resolve_city_religion_state` jest w :426. Wskazania są poprawne. Kod nie wymaga zmiany, bo de22d17d5 zmienia tylko komentarze. Tekst wiersza w raporcie nie został sprawdzony (katalog).

Zarzut 2, cytat gCount: NAPRAW (poprawka wykonana i zweryfikowana). `cityPanel.ts:3490` to `const gCount = cfg.getUnitsAt?.(...)` (pin 07d2fbd72), a `:3495` to użycie w chipie Garnizon. Wszystkie cztery miejsca w kodzie czytają „:3490, użycie :3495”: bridge.rs:2833, domain/city_panel.rs:76, city_panel_gen_web_vectors.mjs:9, view-model/src/city_panel.rs:79. Grep `gCount` w rust-port nie zwraca cytatu bez :3490. Cytat w 10-operator-r1.md nie został sprawdzony (katalog).

## Decyzje (nie zarzuty)

D1, atrybucja commitów: DO DECYZJI ORKIESTRATORA przed integracją. Fakt: cztery commity kodu tematu (df351f984, b104d0c79, 61565072e, de22d17d5) mają stopkę `Co-Authored-By: Claude <model> <noreply@anthropic.com>`. Commity dispatchu i scalenia (d8aaef28f, 1c3b8c7e4, 661ef55c2, 121c09d1e) mają `Co-Authored-By: Claude <noreply@anthropic.com>`, zgodnie z dispatchem. Dispatch rundy 2 (pkt 3) mówi, że nazwę modelu usuwa publikacja działu i nie jest to blokada. Ten werdykt tego nie rozstrzyga. Wybór: przepisać commity na stopkę z dispatchu albo zaakceptować stopkę z nazwą modelu jako świadome odstępstwo.

D2, plony i żywność: DO DECYZJI ORKIESTRATORA. Rekomendacja FC: wariant (a). Luka GAP_PLONY_BILANS i GAP_ZYWNOSC_WZROST spełnia regułę rundy 2: nazywa konkretne brakujące wejścia i linie weba, a zweryfikowano, że stan (PlayableCity, PlayableStores) i ścieżka sesji tych wejść nie niosą. Warunek: osobny temat parytetu plonów i żywności, z wektorami z weba dla co najmniej trzech miast, po dostarczeniu wejść do stanu.

## Ustalenia do naprawy (nowe, dokumentacyjne, znalezione przez FC)

Wszystkie w komentarzach, bez zmiany kodu. Wymagają poprawy przed integracją.

1. rust-port/view-model/src/city_panel.rs:11: „`cityPanel.ts:340`” ma być „`cityPanel.ts:347`”. Członek `getProduction?` jest deklarowany w :347; :340 leży w komentarzu PYTANIE 83=B nad `getOwnerHasZlotoAccess`.
2. rust-port/view-model/src/city_panel.rs:24: „`computeGrowthPercentV85`, `cityPanel.ts:1736`” wskazuje wiersz wyświetlający „Wzrost ludności”. Wywołanie funkcji jest w `cityPanel.ts:1417`. Poprawka: `:1417` (albo dopisać „wyświetlenie :1736”).
3. rust-port/view-model/src/city_panel.rs:32: nazwa „`kultura_skumulowana`” jest zapisem portu. Nazwa webowa to `kulturaSkumulowana` (gra/src/game/cities.ts:1008, culture-religion.ts:287). Sekcja Kultura jest w cityPanel.ts:4018, to poprawne.

## Sprawdzone bez uwag

- Wszystkie kluczowe cytaty webowe z DTO i gap: `showCityPanel` :12538, `CityPanelConfig` :331, `cityRangeForPopulation` okolica.ts:46, `unitsOnCityHexForLaw` armyMerge.ts:1207, `getBuiltBuildingIds` main.ts:30814, `getUnitsAt` main.ts:9335, `getReligionState` main.ts:8924, `applyCityPanelWorldView` :6596, `defaultCityReligionState` culture-religion.ts:748, `resolveCityReligionState` :875, `cityWorkedTilesForEconomy` turn-economy.ts:633, `toEconomyCity` :1009, `cityYieldPerTurn` economy.ts:832, `getOwnerHasZlotoAccess` / `getOrderYieldMults` / `bilansLokalny` / `getCityRationLevel` / `wzrostUlamkowy` w cityPanel.ts:1327-1448 — zgodne.
- Port: `city_yield_per_turn` economy_yield.rs:471, `count_law_garrison_on_city_hex` order_effects_lane.rs:249, `city_range_for_population` terrain.rs:251, `PlayableStores` playable.rs:1055-1062, `turn_war_inputs.rs:103` — zgodne.
- Wiersze w gaps i w `PANEL_GAPS` (view-model :40-53, engine :44-52) są spójne z `KNOWN_CITY_PANEL_GAPS` i z testami.
- Stan repo: worktree wt-panel ma poza commitem niezacommitowany plik katalogu runs (15-evaluator-r2.md, wg git status). Nie wchodzi w zakres de22d17d5 i nie był czytany. Zarzut 1 mówi „niezacommitowany” o pliku 14-operator-r2.md, a ten plik jest już w historii (zakres f596948ec..HEAD). Premisa jest nieaktualna.

## TESTY

Wyniki w tabeli i w sekcji Gates. Wynik kontroli: spełnione wszystkie kryteria mierzalne. Jedyne niezmierzone kryterium to K1 pkt 1 (raport), z powodu opisanego wyżej.

## BLOKADY

Brak blokad kodowych. Nie zmierzono: tekst raportów w katalogu dyspozycji (zakaz czytania katalogu w zleceniu tej kontroli). Decyzje D1 i D2 czekają na orkiestratora.

## RUNDY

2/5 (ta kontrola). Zakończenie: PASS-WITH-NOTES; poprawka trzech cytatów w komentarzach (ustalenia 1-3) nie wymaga nowego biegu bramek poza zachowaniem formatowania.

## NASTĘPNY KROK

1. Obrona lub orkiestrator poprawia trzy cytaty w rust-port/view-model/src/city_panel.rs (ustalenia 1-3). Zmiana wyłącznie w komentarzach.
2. Orkiestrator rozstrzyga D1 (atrybucja commitów) przed integracją.
3. Orkiestrator rozstrzyga D2 (wariant a, osobny temat parytetu plonów i żywności).
4. Integracja dopiero po akceptacji orkiestratora i osobnej autoryzacji deploy/push.

DEPLOY/PUSH: NIE WYKONANO
