STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-PANEL-MIASTA-DTO-20261223 (D3 SILNIK-DTO, poz. 26; Operator, runda 2/5)
GOAL: front dostaje z silnika dla wskazanego miasta CityPanelDto z tymi danymi panelu, które silnik naprawdę liczy tak jak web, oraz zasięg miasta do ustawienia kamery; każda brakująca część jest jawnie wymieniona w `gaps`, a nie podana jako zero.
ZMIANY/COMMIT: commit 61565072e61aa8614bbd4f86d86a05e410192135 (gałąź claude-wip/d3-panel, worktree /tmp/claude-0/s/895838939024/scratchpad/wt-panel, baza d8aaef28f). Nic nie wypchnięto. Ten raport nie jest w commicie (plik roboczy w worktree, jak w r1).
  Allowlista (10 plików, wszystkie w allowliście dispatchu rundy 2; poza nią nic):
  - rust-port/engine/src/bridge.rs (WEB_GARRISON i testy garnizonu w city_panel_bridge_tests, komentarz decyzji właściciela o karcie w mgle, komentarz trait i doc)
  - rust-port/engine/src/domain/city_panel.rs (garrison_count przez order_effects_lane::count_law_garrison_on_city_hex, luka budynkiBudowa zamiast garnizonu)
  - rust-port/engine/src/domain/unit_health.rs (tylko komentarze: pin 07d2fbd72, numery linii weba)
  - rust-port/engine/tests/city_panel_gen_web_vectors.mjs (generator: nowe pole `garrison`, funkcja unitsOnCityHexForLaw z pinu, armyMerge.ts:1207)
  - rust-port/view-model/src/city_panel.rs (CityPanelDto.garrison_count, GAP_BUDYNKI_BUDOWA, GAP_GARNIZON usunięty, walidacja garrisonCount)
  - rust-port/view-model/src/lib.rs (reeksport GAP_BUDYNKI_BUDOWA zamiast GAP_GARNIZON)
  - rust-port/view-model/tests/city_panel_dto.rs (JSON, luki, walidacja garrisonCount)
  - src-tauri/frontend-v2/src/controller/bridgeTypes.ts (pole garrisonCount w CityPanelBridgeDto)
  - src-tauri/frontend-v2/src/controller/cityPanel.ts (dekoder garrisonCount, luka budynkiBudowa, znane luki)
  - src-tauri/frontend-v2/src/controller/cityPanel.test.mjs (testy dekodera)
  Nie zmieniono: validate.rs, commands.ts, bridgeTypes.typetest.ts, viewmodel/types.ts, bridge_contract.rs, render_frame.rs, render_payload.rs, map_view.rs, playable.rs, save_load.rs, ui/**, src-tauri/src/**, gra/, WERSJE.md, playbook.json. Wymuszone przez kompilator gałęzie match: brak w tej rundzie.

TESTY (PRZED = wartości z Obrony r1 dla b104d0c79, bo d8aaef28f nie była mierzona osobno; PO = pomiar w tej rundzie na 61565072e):
| Bramka | PRZED | PO |
| engine cargo test --lib | 242 (Obrona r1) | EXIT 0, 243 passed (uwaga: patrz BLOKADY, pkt 6) |
| engine cargo test --test bridge_contract | 55 (Obrona r1) | EXIT 0, 57 passed (+2: garrison_count_matches_the_web_vectors, panel_garrison_counts_only_own_units_on_the_city_hex) |
| engine cargo test --test unit_card_web_vectors | 3 | EXIT 0, 3 passed |
| engine cargo test --test city_panel_web_vectors | 2 | EXIT 0, 2 passed |
| engine cargo test --test r3d_sejw_stan_3d (bramka z dopisku rundy 2) | nie mierzono | EXIT 0, 33 passed |
| view-model cargo test (wszystkie targety) | 136 | EXIT 0, 136 passed (city_panel_dto 6/6) |
| engine cargo clippy --all-targets -- -D warnings | EXIT 0 | EXIT 0 (po poprawce: alias typu dla WEB_GARRISON, complexity) |
| view-model cargo clippy --all-targets -- -D warnings | EXIT 0 | EXIT 0 |
| engine cargo fmt --check | EXIT 0 | EXIT 0 (cargo fmt zastosowany tylko do plików zmienionych) |
| view-model cargo fmt --check | EXIT 0 | EXIT 0 |
| rust-port/client cargo check --all-targets | EXIT 0, 0 ostrzeżeń | EXIT 0, 0 ostrzeżeń |
| src-tauri cargo check --lib | EXIT 0, 0 ostrzeżeń | EXIT 0, 0 ostrzeżeń |
| front npm run typecheck (tsc --noEmit) | EXIT 0 | EXIT 0 |
| front npm run check | EXIT 0 | EXIT 0 (verify-port-completeness: src=271, bez_wpisu=0) |
| front node --test wszystkich src/**/*.test.mjs | 253 pass, 34 plików (r1) | 272 pass, 0 fail, 36 plików; liczby nie są porównywalne 1:1 (stan drzewa po scaleniu wip) |
| git diff --check, git diff --cached --check | OK | OK |
| git merge-tree HEAD z rust-port-wip/civ3-claude-20261220 (017eafde0, lokalny świeży wip; jest przodkiem HEAD) | nie robiono | EXIT 0, bez konfliktów |
| git merge-tree HEAD z origin/rust-port-wip/civ3-claude-20261220 (ea009609d, lokalne śledzenie) | nie robiono | EXIT 0, bez konfliktów |
| git merge-tree HEAD z origin/rust-port-wip/claude-d3-podswietlenie-budowy-fc (06131e3a1) | nie robiono | EXIT 0, bez konfliktów |

Mutacje (cofane z kopii pliku, cmp OK po każdej):
- M1, pominięcie oblegania: `oblega: false` w city_panel.rs -> bridge_contract: garrison_count_matches_the_web_vectors FAILED, przypadek "wlasne-miasto-z-oblegajacym", EXIT 101.
- M2, zdublowanie luki budynkiBudowa (wpis zamieniony na kultura) -> co najmniej 8 testów FAILED (city_panel_bridge_tests i get_city_panel_*), EXIT 101.
- Mutacje r1 (zasięg, budynki, luka) nie były powtarzane: ich kod się nie zmienił, a test zasięgu z 18 wektorami przeszedł w tej rundzie.

NAJPIERW (tabela z dispatchu; web = pin 07d2fbd72; port = stan/funkcja; korekty względem r1 oznaczone "KOREKTA"):
| Wartość panelu | Web (funkcja, linia) | Stan / funkcja portu (linia) | Werdykt |
| Nazwa (tytuł) | cityPanelTitle cityPanel.ts:10753-10755 -> formatCityMapLabel display-names.ts:171 -> formatEntityDisplayName (trim, pusta nazwa daje '') display-names.ts:17-19 | PlayableCity.name playable.rs:446; DTO name = surowa nazwa | LICZY surową nazwę. Różnica świadoma: web przycina spacje (display-names.ts:18), DTO tego nie robi, bo byłaby to druga kopia reguły wyświetlania; zostaje dla frontu przy podłączeniu HUD (D2). KOREKTA r1 (dopisek r2 pkt 2). |
| Populacja (nagłówek) | city.population cityPanel.ts:11321-11324 | PlayableCity.population playable.rs:453; nie rośnie między turami (playable.rs:451) | STAN NIE NIESIE wzrostu: wartość stanu z luką populacjaWTurze |
| Poziom (getLevel) | poza nagłówkiem panelu (cityPanel.ts:11321-11324) | CityViewDto.level city_view.rs | NIE DOTYCZY panelu, nie podany |
| Plony: Praca, Pieniądz, Nauka, Kultura | computeView cityPanel.ts:1283-1445; cityYieldPerTurn economy.ts:832; bilans budynków :1354; mnożnik Porządku :1362 | city_yield_per_turn_from_worked_imp (economy_yield.rs:938) wołana tylko w turn_economy_loop.rs:747 z AdvanceLoopInput budowanego w pętli tury. Funkcja `resolve_worked_tiles` (okolica/auto.rs:63) jest publiczna. PlayableState nie niesie wejść: epoki właściciela dla plonu kafelka (turn_economy_loop.rs:405; turn_war_inputs.rs:100), węzłów terytorium (turn_economy_loop.rs:489) i ustawień okolicy miasta (tryb, fokus, ręczne przypisanie; PlayableCity ich nie ma) (patrz luka plonyBilans) | STAN NIE NIESIE: luka plonyBilans, bez wartości (szczegóły w odpowiedzi na ustalenie 2) |
| Żywność netto (bilansLokalny) i wzrost | bilansLokalny = zywnoscBrutto - kosztRacji, cityPanel.ts:1400; wzrost computeGrowthPercentV85 w computeView; pasek wzrostu cityPanel.ts:1736 | city_growth.rs:243 (growth_threshold), :290 (apply_fractional_growth) są, wejścia nie | STAN NIE NIESIE: luka zywnoscIWzrost, bez wartości |
| Kolejka produkcji | config.getProduction cityPanel.ts:340 | brak kolejki miasta gracza (D6-29) | STAN NIE NIESIE: luka kolejkaProdukcji |
| Budynki | getBuiltBuildingIds = cityBuilt.get(id) ?? [], main.ts:30814 | stores.buildings_by_city playable.rs:1055; w produkcyjnym stanie pusty (turn_war_inputs.rs:103) | LICZY jako stan (lista w kolejności stanu, pusta gdy brak wpisu), ale NIEPEŁNE: luka budynkiBudowa. KOREKTA r1: r1 nie zgłaszał pustego magazynu. |
| Zasięg okolicy | cityRangeForPopulation okolica.ts:46-50; kamera applyCityPanelWorldView main.ts:6589-6598 (rad w :6596); main.ts:32428 to klik kafelka okolicy, nie kamera | terrain::city_range_for_population terrain.rs:251 | LICZY: 18 wektorów z kodu weba (city_panel_web_vectors.rs, generator .mjs) zgodne. KOREKTA r1 (cytat kamery, dopisek pkt 2 z Obrony) |
| Kultura (sekcja Kultura) | buildKulturaDetailCard cityPanel.ts:4018; kultura_skumulowana | PlayableCity.culture playable.rs:457 (u32), nie rośnie między turami (playable.rs:455) | STAN NIESIE POLE, ALE NIE WARTOŚĆ Z GRY: luka kultura, bez wartości. KOREKTA r1 ("stan nie niesie" było nieprecyzyjne: pole istnieje, wartość stoi w miejscu). |
| Religia | getReligionState main.ts:8924 (dominujaca, udzialPct, wplywSzczescie, przyrostWiernych, stateReligion, sklad), pola panelu cityPanel.ts:4145-4150 | stores.religion_by_city playable.rs:1062, w produkcyjnym stanie pusty (turn_war_inputs.rs:103); przyrost wiernych (cityPanel.ts:1822) poza stanem; default_city_religion_state order_effects_culture.rs:415 i resolve_city_religion_state :426 dają kompozycję z populacji, nie wartość z gry | STAN NIE NIESIE: luka religia, bez wartości. Powód: składy wyznań w stanie są puste w produkcji, a jedyna dostępna kompozycja to domyślna z populacji (default_city_religion_state, order_effects_culture.rs:415), nie stan gry; podanie jej jako składu byłoby wymyśleniem. KOREKTA r1; KOREKTA r2 (zarzut 1: poprzedni powód „wartość domyślna bez wpisu w gaps” był sprzeczny z GAP_RELIGIA w gaps). |
| Garnizon | getUnitsAt main.ts:9335-9338 = unitsOnCityHexForLaw armyMerge.ts:1207; gCount cityPanel.ts:3490 (użycie :3495) | order_effects_lane::count_law_garrison_on_city_hex (order_effects_lane.rs:249) na LawGarrisonUnit z PlayableUnit i PlayableState.oblega_city_by_unit (playable.rs:823). CityViewDto.unit_count_on_hex (city_view.rs:617) liczy WSZYSTKIE jednostki na heksie, nie garnizon, i nie jest użyte | LICZY: garrisonCount. 4 wektory z kodu weba (3+ miasta: heksy (3,4), (10,2), (0,0), (7,9)) zgodne 1:1 (bridge.rs garrison_count_matches_the_web_vectors). KOREKTA r1 (r1 napisał "nie sprawdzono"). |
| Właściciel (pole kontrolne) | isMe/ME() main.ts:13748; otwarcie tylko z gałęzi kliknięcia main.ts:32607 -> :32635 (obce -> :32639); sama openCityPanelForPlayer main.ts:7195 nie sprawdza właściciela | PlayableFogSession.active_seat playable.rs:1455; most city_panel_for_seat | LICZY: aktywny fotel (nie stałe id 1) |

Odpowiedzi na ustalenia Final Control (runda 1 -> runda 2):
1. Plony i żywność (kryteria 2 i 5). Nie podano wartości liczbowych i nie porównano ich z computeView na wektorach. Powód to brak wejść w stanie, a nie brak czasu: computeView czyta pracujące kafelki z mapy (cityWorkedTilesForEconomy, turn-economy.ts:633), podział handlu i pracy (toEconomyCity, turn-economy.ts:1009), poziom racji (getCityRationLevel), mnożniki Porządku (cfg.getOrderYieldMults, cityPanel.ts:1362), premie tras i ręczną pracę (ctx.premiaHandluTrasHandlowych, ctx.additionalTax), badania (researched_techs_by_owner, pusty w produkcyjnym stanie), dostęp do złota (cityPanel.ts:1327), administratora (cityPanel.ts:1333), bogactwo (City.wealthState) i postęp wzrostu (City.wzrostUlamkowy, cityPanel.ts:1448). Port ma funkcje (economy_yield.rs, city_growth.rs; `resolve_worked_tiles` w okolica/auto.rs:63 jest publiczna), ale brakuje wejść ze stanu: epoki właściciela dla plonu kafelka (`hex_tile_yield(..., owner_era)`, turn_economy_loop.rs:405; PlayableState nie ma epoki per właściciel, turn_war_inputs.rs:100), węzłów terytorium (`territory_nodes_of(cities)`, turn_economy_loop.rs:489, z modelu City tury) i ustawień okolicy miasta (tryb, fokus, ręczne przypisanie; PlayableCity nie ma tych pól, playable.rs:443-458). Kopia `city_worked_hexes` (turn_economy_loop.rs:382) powtarza prywatną funkcję turn_economy_territory.rs:247; nie jest przyczyną luki. PlayableCity nie ma żadnego z tych pól (sprawdzone grepem w playable.rs). Gdyby panel liczył plony z wejść podanych ręcznie do funkcji portu, byłby to drugi rachunek, a nie stan silnika. Zgodnie z regułą "niezgodne -> gaps z nazwanym wejściem" obie luki są w gaps z listą wejść. Numeryczny parytet plonów i żywności przesuwam na osobny temat (kandydat D6), po tym jak stan niesie te wejścia. Patrz DECYZJA D2.
2. Kultura, religia, garnizon: opisane w tabeli NAJPIERW. Garnizon jest policzony i sprawdzony wektorami (zmiana względem r1). Kultura i religia są w gaps z nazwanym polem (korekta względem r1).
3. Komentarze: bridge.rs ma komentarz o decyzji właściciela z 2026-12-23 (karta obcej jednostki tylko wtedy, gdy jest widoczna, świadome odstępstwo od webu) w doc unit_card_for_unit i w teście hidden_foreign_and_unknown_units_get_the_same_rejection. Zamiast "decision D2 of dispatch round 2".
4. unit_health.rs: odwołania przepięte na pin 07d2fbd72 (nagłówek zmieniony z 4bbef081d): roundCardStat unit-card-stats.ts:71 (było :65), effectiveMaxHp :85 (było :79), main.ts:32993 (normFieldVal), main.ts:33093 (unitHealth), main.ts:33094 (fallback 30), main.ts:38377-38384 (closure getMaxHp), manpower.ts:320 (wywołanie getMaxHp). Treść tych funkcji sprawdzona porównaniem między pinami: identyczna. Linie veteran.ts (65, 71-76, 95, 118, 123, 139) są takie same w obu pinach. W unit_health.rs nie ma już odwołań do pinu 4bbef081d (sprawdzone grepem).

BLOKADY I DECYZJE DLA ORKIESTRATORA:
- D1, atrybucja commita: dispatch każe stopkę `Co-Authored-By: Claude <noreply@anthropic.com>`, a aktywna instrukcja atrybucji każe `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Commit ma wersję z nazwą modelu (zgodnie z instrukcją systemową), jak r1. Linia Claude-Session jest identyczna. Zmiana wymaga przepisania commita; decyzja orkiestratora przed integracją.
- D2, zakres plonów i żywności: wynik to nazwane luki bez pomiaru liczbowego (patrz ustalenie 1). Do wyboru: (a) zaakceptować jako PASS-WITH-NOTES tego tematu i otworzyć osobny temat na parytet plonów i żywności po tym, jak stan niesie wejścia; (b) wymusić pomiar w tym temacie, co wymaga najpierw dodania podziałów, racji, stanu Porządku i pracujących kafelków do PlayableState (to zmiana poza allowlistą). Rekomendacja operatora: (a).
- D3, zmiana kontraktu (addytywna, nie w produkcji): luka budynkiBudowa dodana, luka garnizon usunięta (garrisonCount to nowe pole). CONTRACT_VERSION bez zmian. Front i Rust zmienione razem; HUD i kamera nie są podłączone, więc żaden konsument tego nie czyta.
- Pozostałe luki (kolejkaProdukcji, populacjaWTurze, plonyBilans, zywnoscIWzrost, kultura, religia) bez zmian nazwy.
- Pkt 6, liczba testów lib: Obrona r1 podawała 242 przed zmianą. Bieżące drzewo daje 243. Testy dodane w tej rundzie (2) są w bridge_contract, nie w lib (moduł city_panel_bridge_tests uruchamia się w bridge_contract przez #[path]), więc lib nie powinien się zmienić. Nie wyjaśniono rozbieżności o 1; zgłaszam jako uwagę do Evaluatora, bez wpływu na wyniki.
- Origin: lokalne śledzenie origin/rust-port-wip/civ3-claude-20261220 (ea009609d) różni się od zdalnej gałęzi (ls-remote 817c7620a). Nie pobierano; merge-tree zrobiono na lokalnym wip (017eafde0) i lokalnym śledzeniu. Przed FC może być potrzebny fetch, decyzja orkiestratora.
- Nazwa (tytuł): różnica trim świadoma (patrz tabela). Nie blokuje.
- CLAUDE.md §0c: komenda grep na dyspozycje/PYTANIA-OTWARTE.md zwraca 72 trafienia (nowa forma). W tej rundzie nie zarejestrowano żadnego nowego pytania, więc nie ma czego potwierdzać. Decyzje D1-D2 są tu opisane dla orkiestratora.

RUNDY: 2/5; ostatni werdykt: FAIL (Evaluator r1), Obrona r1 DECISION_REQUIRED (pkt 5 i 8). Ta runda: zmiany z ustaleń 1-4; decyzje pkt 5 i 8 (D2, D1) pozostają do orkiestratora.
NASTĘPNY KROK: Evaluator r2 na commit 61565072e61aa8614bbd4f86d86a05e410192135 (weryfikacja tabeli NAJPIERW, wektorów garnizonu i mutacji M1/M2, decyzja D2). Przed Final Control: merge-tree wykonany (EXIT 0 dla trzech wejść), powtórzyć po ewentualnym fetch.
DEPLOY/PUSH: NIE WYKONANO
