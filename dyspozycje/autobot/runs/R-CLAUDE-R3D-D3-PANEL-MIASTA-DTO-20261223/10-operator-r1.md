STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-PANEL-MIASTA-DTO-20261223 (D3 SILNIK-DTO, poz. 26; runda 1/5)
GOAL: front dostaje z silnika dla wskazanego miasta CityPanelDto z tymi danymi panelu, które silnik naprawdę liczy jak web, oraz zasięg miasta do ustawienia kamery; każda brakująca część jest jawnie wymieniona w `gaps`, a nie podana jako zero.
ZMIANY/COMMIT: commit df351f984d0bcd88b3476dce377451e69e34a11d (gałąź claude-wip/d3-panel, worktree /tmp/claude-0/s/895838939024/scratchpad/wt-panel, baza wip d5103245a). Nic nie wypchnięto.
  Allowlista (zmienione/nowe pliki, 15):
  - rust-port/engine/src/bridge.rs (komenda GetCityPanel, pole BridgeResponse.city_panel, gałęzie dispatch, metody adaptera, helper city_panel_for_seat, moduł testów city_panel_bridge_tests)
  - rust-port/engine/src/domain/mod.rs (pub mod city_panel)
  - rust-port/engine/src/domain/city_panel.rs (NOWY: city_panel_dto, CityPanelError)
  - rust-port/engine/tests/bridge_contract.rs (COMMAND_KINDS 25->26, command_index, próbka komendy, 2 testy kontraktowe)
  - rust-port/engine/tests/city_panel_web_vectors.rs (NOWY: wektory zasięgu z kodu weba)
  - rust-port/engine/tests/city_panel_gen_web_vectors.mjs (NOWY: generator wektorów z pinu 07d2fbd72)
  - rust-port/view-model/src/city_panel.rs (NOWY: CityPanelDto, stałe luk)
  - rust-port/view-model/src/lib.rs (mod + reeksporty)
  - rust-port/view-model/src/validate.rs (NOWE: validate_city_panel, wariant ViewError::BadCityPanel, bad_panel)
  - rust-port/view-model/tests/city_panel_dto.rs (NOWY)
  - src-tauri/frontend-v2/src/controller/bridgeTypes.ts (komenda get_city_panel, getCityPanel, CityPanelBridgeDto, pole cityPanel)
  - src-tauri/frontend-v2/src/controller/bridgeTypes.typetest.ts (24 rodzaje, próbka, _CmdCityPanel, kształty odpowiedzi)
  - src-tauri/frontend-v2/src/controller/commands.ts (tylko pole cityPanel w BridgeResponse + import typu)
  - src-tauri/frontend-v2/src/controller/cityPanel.ts (NOWY: dekoder decodeCityPanelResponse, stałe luk)
  - src-tauri/frontend-v2/src/controller/cityPanel.test.mjs (NOWY, 6 testów)
  Poza allowlistą: nic. gra/, render_frame.rs, render_payload.rs, map_view.rs, playable.rs, save_load.rs, ui/**, src-tauri/src/**, WERSJE.md, playbook.json nie zmieniono.
  Wymuszone przez kompilator (wymienione): bridge.rs (2 gałęzie match EngineCommand: CivEngineAdapter i MockEngineAdapter, 10 literałów BridgeResponse dostało `city_panel: None`), tests/bridge_contract.rs (command_index, tablica rodzajów), bridgeTypes.typetest.ts (licznik rodzajów 23->24), commands.ts (BridgeResponse). Client i src-tauri kompilują się bez zmian.

TESTY (PRZED = HEAD d5103245a/121c09d1e w eksporcie git archive, bramki wg BRAMKI dispatchu; PO = df351f984):
| Bramka | PRZED | PO |
| engine cargo test --lib | EXIT 0, 242 passed | EXIT 0, 242 passed |
| engine cargo test --test bridge_contract | EXIT 0, 44 passed | EXIT 0, 53 passed (+9: 7 w city_panel_bridge_tests, 2 kontraktowe) |
| engine cargo test --test unit_card_web_vectors | EXIT 0, 3 passed | EXIT 0, 3 passed |
| engine cargo test --test city_panel_web_vectors (nowy) | - | 2 passed (ponowione na końcowym kodzie: 2 passed) |
| view-model cargo test | EXIT 0, 130 passed | EXIT 0, 136 passed (+6 city_panel_dto) |
| engine + view-model cargo clippy --all-targets -- -D warnings | EXIT 0, 0 ostrzeżeń | EXIT 0, 0 ostrzeżeń |
| engine + view-model cargo fmt --check | EXIT 0 | EXIT 0 (po cargo fmt tylko w moich plikach: mod.rs, bridge.rs, bridge_contract.rs, lib.rs, validate.rs, nowe pliki) |
| rust-port/client cargo check --all-targets | EXIT 0 | EXIT 0, 0 ostrzeżeń |
| src-tauri cargo check --lib | EXIT 0 | EXIT 0, 0 ostrzeżeń |
| front npm run typecheck (tsc --noEmit) | EXIT 0 | EXIT 0 |
| front npm run check | EXIT 0 (po uruchomieniu z GIT_DIR, patrz BLOKADY) | EXIT 0 |
| front node --test wszystkich *.test.mjs | EXIT 0, 247 pass, 0 fail | EXIT 0, 253 pass, 0 fail (+6 cityPanel.test.mjs) |
| git diff --check | - | OK (także git diff --cached --check) |
Mutacje (cofane z kopii pliku, przywrócono identycznie, cmp OK):
- zasięg: `range_radius = city_range_for_population(pop) + 1.0` -> 2 testy FAILED (own_city_panel_carries..., range_matches_the_web_rule_at_the_edges), EXIT 101.
- budynki: `built_building_ids: Vec::new()` -> 1 test FAILED (own_city_panel_carries...), EXIT 101.
- luka: wpis GAP_GARNIZON zamieniony na GAP_KULTURA (duplikat; usunięcie wpisu psuje typ tablicy [&str; 7]) -> 7 testów FAILED, walidator odrzuca, EXIT 101.
Wektory: city_range_for_population == web cityRangeForPopulation dla pop 0, 1, 2, 4, 5, 6, 9, 10, 11, 14, 15, 16, 20, 40, 3.7, 4.999, -1, -0.5 (18 przypadków; web z AST okolica.ts, pin 07d2fbd72; CITY_RANGE_MIN=5, CITY_RANGE_CAP=15 z gra/data/miasto-params.json). Wektory plonów i żywności NIE są podane (patrz niżej), więc nie ma dla nich wektorów.
Test przez most na sesji fixture: własne miasto (identity, populacja 4 -> zasięg 5, lista budynków w kolejności stanu), brak wpisu budynków = pusta lista, drugi fotel (aktywny fotel, nie id 1), miasto obce i nieznane id (ten sam błąd engine_rejected), zakres zasięgu na krawędziach (0, 1, 5, 10, 15, 16, 40), kształt JSON i komendy, odpowiedź przez EngineBridge: brak StateChanged, stan bez zmian, cityPanel obecne tylko dla get_city_panel.

NAJPIERW (tabela z dispatchu; web = pin 07d2fbd72; port = stan/funkcja):
| Wartość panelu | Web (funkcja, linia) | Port (stan / funkcja, linia) | Werdykt |
| Nazwa (tytuł) | cityPanelTitle -> formatCityMapLabel, cityPanel.ts:10753, display-names.ts:171; dla własnego miasta = formatEntityDisplayName(name.trim()), display-names.ts:17-24 | PlayableCity.name, playable.rs:446; city_panel.rs city_panel_dto | LICZY jako surowa nazwa. Różnica: web przycina spacje (trim), port nie. NIE SPRAWDZONO dla nazw z białymi znakami na brzegach |
| Populacja (nagłówek, `civ-v-w3-city-pop`) | city.population, cityPanel.ts:11321-11324 | PlayableCity.population, playable.rs:453; populacja nie rośnie między turami (brak fazy Economy) | STAN NIE NIESIE wzrostu: wartość stanu w DTO, luka populacjaWTurze |
| Poziom (getLevel) | nie występuje w nagłówku panelu (cityPanel.ts:11321-11324) | CityViewDto.level (city_view.rs) poza panelem | NIE DOTYCZY panelu, nie podany |
| Plony: Praca, Pieniądz, Nauka, Kultura, Żywność (Bilans plonów) | computeView, cityPanel.ts:1283-1445 (bilans z budynków: :1354; mnożniki Porządku: :1361) | economy_yield.rs city_yield_per_turn* (:471, :726, :938) istnieją, ale wejścia panelu (pracujące kafelki, racje, Porządek, spichlerz) nie są podłączone i nie porównano ich z computeView | NIE SPRAWDZONO. Luka plonyBilans, zero nie podano |
| Żywność netto (bilansLokalny) i wzrost ludności | bilansLokalny = zywnoscBrutto - kosztRacji, cityPanel.ts:1400; cityFoodSplit :1558-1564; buildGrowthProgressUi :1723-1736 | city_growth.rs (apply_fractional_growth :290, growth_threshold :243) istnieje, nie podłączone do panelu | NIE SPRAWDZONO. Luka zywnoscIWzrost |
| Kolejka produkcji | config.getProduction, cityPanel.ts:340 (hook) | brak kolejki miasta gracza w PlayableState (D6-29) | STAN NIE NIESIE. Luka kolejkaProdukcji |
| Budynki | getBuiltBuildingIds = cityBuilt.get(id) ?? [], main.ts:30814 | stores.buildings_by_city (playable.rs:1055); city_panel.rs | LICZY: lista id w kolejności stanu, pusta gdy brak wpisu (test) |
| Zasięg okolicy | cityRangeForPopulation, okolica.ts:46-49; panel ustawia kamerę wg main.ts:32428 | terrain::city_range_for_population, terrain.rs:251 (ta sama formuła max(baza, min(pop, cap)), floor, 0 dla pop<=0) | LICZY: parytet wektorami (18 przypadków) |
| Kultura (sekcja Kultura) | buildKulturaDetailCard, cityPanel.ts:4018; kultura_skumulowana | PlayableCity.culture, playable.rs:457; nie rośnie między turami | STAN NIE NIESIE. Luka kultura (pole istnieje, wartość nieaktualna, nie podano) |
| Religia | getReligionState, cityPanel.ts:410; relState, :3292 (computeOrderStateLocal) | brak zgodnego stanu religii miasta | STAN NIE NIESIE. Luka religia |
| Garnizon (liczba jednostek) | getUnitsAt, cityPanel.ts:350; gCount, cityPanel.ts:3495 | CityViewDto.unit_count_on_hex (city_view.rs) liczy wszystkie jednostki na heksie, nie garnizon inGarnizon | NIE SPRAWDZONO. Luka garnizon |
| Właściciel (pole kontrolne) | isMe/ME(), main.ts:13748; otwarcie tylko dla własnego miasta, main.ts:32635; obce miasto -> resolveEnemyCityClick, main.ts:32639 | PlayableFogSession.active_seat, playable.rs:1455; bridge.rs city_panel_for_seat | LICZY: aktywny fotel |

Gaps w odpowiedzi (zawsze wszystkie 7, żadna wartość zerowa): kolejkaProdukcji, plonyBilans, zywnoscIWzrost, populacjaWTurze, kultura, religia, garnizon.

Kryteria końca (dispatch):
1. Tabela NAJPIERW: wykonana (powyżej). Pola plonów, żywności, wzrostu, garnizonu i nazwy z trim oznaczone jako NIE SPRAWDZONO.
2. Jedna komenda odczytu w moście i CityPanelDto: wykonane dla tożsamości, populacji, zasięgu i budynków. Plony i żywność NIE są podane (brak potwierdzonego parytetu), więc nie weszły do DTO. Stan bez zmian, bez StateChanged, zmiana addytywna (CONTRACT_VERSION bez zmiany, pole cityPanel opcjonalne).
3. Brakujące części w gaps: wykonane, nie ma wartości wymyślonych ani zerowych.
4. Bez drugiej kopii reguł: zasięg z terrain::city_range_for_population, budynki z stores.buildings_by_city. Brak funkcji dla plonów/żywności/kolejki/kultury/religii/garnizonu: kandydaci D6 (wpisane w gaps, nie zaimplementowane).
5. Test parytetu: wykonane dla zasięgu (pop 0, 1, 4, 5, 10, 15 i powyżej limitu, plus ułamki i ujemne). Plony i żywność nie podane, więc bez wektorów.
6. Test przez most na sesji: wykonane (własne, drugi fotel, cudze, nieznane id; aktywny fotel).
7. Mutacje: wykonane (zasięg, budynki, luka), wszystkie czerwone.
8. Dekoder i typ komendy we froncie z testem: wykonane. HUD i kamera NIE podłączone.

BLOKADY / UWAGI:
- Zakres: część plonów, żywności i wzrostu NIE została wykonana jako parytet (funkcje portu istnieją, ale nie sprawdzono ich z computeView). To główna luka względem pełnego zakresu dispatchu; wpisana w gaps, nie ukryta. Kandydat na osobny temat (plonyBilans z GetTileYield i wejściami panelu) albo D6.
- Populacja i kultura w stanie nie rosną między turami (znane luki PlayableState); populacja jest podana jako wartość stanu z luką populacjaWTurze, kultura nie jest podana.
- Nazwa: DTO podaje surową nazwę; web pokazuje nazwę po trim. Różni się tylko białymi znakami na brzegach; nie sprawdzono.
- Obce miasto: web nie otwiera panelu miasta dla obcego miasta (main.ts:32635 vs :32639); most odrzuca je tym samym błędem co nieznane id, jak w teście.
- Pre-check front: w eksporcie git archive (bez .git) `npm run check` kończył się błędem verify-repin-ui2-copies (niezgodnych=2), bo skrypt czyta git. Ponowne uruchomienie z GIT_DIR wskazującym na repo dało EXIT 0 (PRZED). Na PO `npm run check` przechodzi w worktree z git.
- Konflikt atrybucji: dispatch każe stopkę `Co-Authored-By: Claude <noreply@anthropic.com>` bez nazwy modelu, a aktywna instrukcja systemowa podaje `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Commit ma wersję z nazwą modelu (instrukcja systemowa). Claude-Session jest zgodne w obu. Do decyzji orkiestratora, czy zostawić.
- Gałąź wip d5103245a zawiera D3-25 (fc4715dfa) jako baza; w tej rundzie NIE wykonano merge-tree z origin/rust-port-wip/claude-d3-bitwa-dto-fc (dispatch wymaga tego przed Final Control). Do wykonania przez integrację.
- Dispatch: target usuwany po każdej bramce, rozumiany jako po każdym bloku bramek (engine testy, view-model, lint, client, src-tauri). Po bramkach usunięto .target w worktree. Eksport PRZED (panel-base) i katalog iteracyjny zostały usunięte po pomiarach.
- Raport nie jest w commicie (zapisany w worktree jako plik roboczy; commit zawiera kod).

NASTĘPNY KROK: Evaluator (weryfikacja tego commita, tabeli NAJPIERW i mutacji) -> Final Control. Przed Final Control: git merge-tree ze świeżym wip i z origin/rust-port-wip/claude-d3-bitwa-dto-fc (zmienia most).
DEPLOY/PUSH: NIE WYKONANO
