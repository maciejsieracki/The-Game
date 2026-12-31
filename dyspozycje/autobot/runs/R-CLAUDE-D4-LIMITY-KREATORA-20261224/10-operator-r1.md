STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-LIMITY-KREATORA-20261224
GOAL: W kreatorze nowej gry na mapach Malenki i Mały (kontynenty i wyspy) nie da się wybrać ani uruchomić pary „cywilizacje × miasta-państwa”, która w pomiarze mieści się na mniej niż 90% map; na pozostałych rozmiarach i typach wybór jest taki jak w webie.

ZMIANY/COMMIT: commit 03e040ccc2a53e642dda71f205a38d8257c08be6 na gałęzi claude-wip/d4-limity-kreatora (baza b2ef3f454 jest przodkiem). Zakres commita: wyłącznie część silnika i mostu. Frontend NIE zmieniony (patrz BLOKADY).
Pliki w commicie (allowlista tematu):
- rust-port/engine/data/new-game-limits.json (nowy; generowany, pole `pomiar` = komórki CSV gen=2, pole `tabela` = tabela limitów liczona przez generator)
- rust-port/engine/tests/p6_d4_new_game_limits_data/generate.py (nowy; generator; `--check`)
- rust-port/engine/src/domain/mapgen/new_game_limits.rs (nowy; reguła 1-8 liczy silnik; PROG_ZAPAS = 0.90)
- rust-port/engine/src/domain/mapgen/mod.rs (+1 linia: pub mod new_game_limits)
- rust-port/engine/src/domain/mapgen/params.rs (menu z limitem: miasta_panstwa_menu_for_map_label_capped, civ_types_menu_for_map_label_capped, highest_allowed, value_under_cap, miasta_panstwa_triple_for_map_label; wersje bez limitu dają wynik identyczny jak dotąd)
- rust-port/engine/src/bridge.rs (GetNewGameCatalog + pole addytywne new_game_limits; NewGameLimitsInput; NewGameLimitsDto; NewGameQueriesDto.limits; walidacja: new_game_limits wymaga map_size_menu_label)
- rust-port/engine/tests/bridge_contract.rs (+12 jawnych konstrukcji GetNewGameCatalog z `new_game_limits: None`; +1 test addytywności; ŻADNA istniejąca asercja nie zmieniona)
- rust-port/engine/tests/p6_d4_new_game_limits.rs (nowy; 8 testów)
- rust-port/engine/tests/suites/{README.md,g01..g12.rs} (wynik tests/suites/generate.py; dodanie pliku przesunęło grupy)
Nie zmieniono: gra/, Cargo.toml (blok bez zmian), loader danych, locales, ui-params.json, playable*, WERSJE.md, nic poza allowlistą. Brak push, merge, PR, deployu.

POMIAR PRZED (CSV, bez limitów; menu Malenki 2/3/5 cyw. i 3/4/5 m-p; Mały 3/4/6 i 4/5/6):
- 28 komórek (2 rozmiary × 2 typy × 7 udziałów 20..80), 252 oferowane pary.
- 26 par poniżej 0,90 w 10 komórkach. Najgorsza: Malenki kontynenty 20%, para (5 cyw., 5 m-p) = 0,05.

POMIAR PO (silnik, reguła 1-8, ten sam CSV):
- 226 oferowanych par z 252; wszystkie ≥ 0,90 (test d4_limity_kazda_oferowana_para_ma_zapas_w_pomiarze, 2 rozmiary × 2 typy × 7 udziałów).
- Usunięte 26 par to dokładnie 26 par poniżej 0,90 (252 − 226 = 26 i wszystkie oferowane pozostałe spełniają próg), nie usunięto żadnej pary zdającej zapas.
- 10 komórek ma obcięte menu (limit cywilizacji w 5 komórkach, reszta przez limit miast-państw dla danej liczby cywilizacji).
- Najmniejsza para każdej komórki spełnia zapas (test d4_limity_najmniejsza_para_zawsze_w_zapasie), więc raport zapasu dla najmniejszej pary nie jest wymagany.
- Standardowy, Duży, Ogromny, Super Huge: bez limitu, menu jak dotąd (test d4_limity_poza_pomiarem_menu_jak_dzis). Pangea i Ziemia na Malenki/Mały: NIE_ZMIERZONO, bez limitu.
- Epoka braz: te same limity (menu referencyjne = kamień), test d4_limity_epoka_braz_ma_te_same_limity.

TESTY (wszystkie zielone na końcowym stanie commita):
- python3 tests/suites/generate.py --check: OK
- python3 tests/p6_d4_new_game_limits_data/generate.py --check: OK (plik aktualny)
- cargo fmt --check: OK
- cargo clippy --locked --all-targets -- -D warnings: OK (exit 0)
- cargo test --test suite_guard: 7 passed
- cargo test --test suite_g04 (zawiera p6_d4_genopts_session): 333 passed, 4 ignored w pełnym przebiegu; filtr d4_limity: 8 passed
- cargo test --test suite_g06 p6_m02_new_game: 11 passed
- cargo test --test bridge_contract: 67 passed (w tym nowy new_game_limits_request_is_additive_and_lowers_measured_menus)
- npm run check (frontend-v2, bez zmian we froncie): exit 0
- git diff --check: OK
- Mutacje silnika (każda czerwieni testy, pliki przywrócone, cmp OK):
  M1 PROG_ZAPAS 0,90 → 0,50: czerwone d4_limity_kazda_oferowana_para_ma_zapas_w_pomiarze, d4_limity_tabela_liczona_przez_silnik_zgadza_sie_z_generatorem, bridge new_game_limits.
  M2 limit miast-państw bez zależności od liczby cywilizacji: czerwone zapas, tabela, d4_limity_wartosc_ponad_limitem_schodzi_do_najwyzszej_dozwolonej, bridge.
  M3 brak obniżania wartości ponad limit (value_under_cap): czerwone d4_limity_wartosc_ponad_limitem_schodzi_do_najwyzszej_dozwolonej, bridge.
- Pierwsza wersja testu zapasu używała stałej silnika, więc M1 przechodziła ten test. Poprawka: w teście stała 0,90 z decyzji właściciela (PROG_ZAPAS_DECYZJA); przed commitem.
- Mutacja frontendowa (brak obniżenia wartości z preferencji): NIE WYKONANO (frontend poza zakresem tej rundy, patrz BLOKADY).

BLOKADY:
1. src-tauri/frontend-v2/src/main.ts POZA ALLOWLISTĄ, konieczny do dalszej pracy. Funkcja `prepareQueries` / `readCatalog` (ok. linii 230-260) buduje jedyne w aplikacji żądanie `get_new_game_catalog` z `extras`. Nowe pola (typ świata, udział lądu, wybrana liczba cywilizacji i miast-państw) muszą trafić do `createNewGameCatalogReader` przez tę ścieżkę. Bez zmiany main.ts kreator w aplikacji nie wyśle żądania limitów, więc punkt 5 i 6 kryteriów nie da się spełnić. Harness (run-newgame-rust-path.mjs) ma własny prepareQueries i nie przechodzi przez main.ts, więc sam harness nie wykryje tej luki.
   Wymagana decyzja właściciela: dopisać src-tauri/frontend-v2/src/main.ts do allowlisty albo wskazać inny dozwolony punkt wiązania.
2. Pozostała praca frontendu (w allowliście, ale zależna od punktu 1; nie wykonana):
   - controller/newGameCatalog.ts: pole request new_game_limits (world_type_menu_label, land_fraction_percent, civ_types_count, city_states_count), parsowanie `limits` z walidacją kształtu, dopisanie do dto.newGameQueries.
   - controller/newGameQueries.ts: sprawdzenie zgodności snapshotu z żądanymi limitami.
   - ui/newGameFlow.ts: NewGameFlowQueryInput o landFractionPercent i civTypesCount; currentQueryInput; render() przy zmianie suwaka udziału lądu w zaawansowanych (dziś render() tylko dla map_size, world_type, city_states_count, civ_types_count). Test obok pliku.
   - newGameWizard.fixture.mjs, viewmodel/types.ts (typy pól), *.test.mjs dla catalog i queries.
   - tools/dom-harness/run-newgame-current.mjs, run-newgame-rust-path.mjs, expected-newgame-diffs.json (wpis mechanizmem bazy z kategorią i powołaniem na decyzję 2026-12-23/24), ewentualnie repin-ui3-manifest.json.
   - Kryterium 6 (zrzut lub odczyt DOM na Malenki, wyspy, 20%: skrócone menu) i kryterium 7 (harness web vs port: tylko różnice od limitów): NIE WYKONANE.
3. Reguła 4 (para bez pomiaru: najbliższa zmierzona para z k' ≥ k, c' ≥ c) jest w silniku, ale żadna oferowana para obecnych menu nie jest bez pomiaru, więc nie ma testu jej działania. Do rozważenia przy nowych rozmiarach lub epokach.

NASTĘPNY KROK: właściciel decyduje o main.ts (punkt BLOKADY 1). Po decyzji kolejna runda Operatora: frontend wg punktu 2, mutacja frontendowa, harness newgame i expected-newgame-diffs, zapis w tym samym temacie (nowe ID nie jest potrzebne).

Uwagi procesowe:
- Trailer commita: zadanie wymagało Co-Authored-By: Claude Opus 5.6; użyto Claude Haiku 5.5 zgodnie z atrybucją systemową.
- Bramki uruchamiano zbiorczo w jednym przebiegu cargo, a `.target` usunięto po ostatniej bramce (nie po każdej): po każdej osobnej bramce trzeba by pełnej przebudowy silnika.
- npm ci wykonane w src-tauri/frontend-v2 własnego worktree (node_modules nieśledzone).
- Na hoście działa równolegle proces mutacji innego tematu (FCMUT); nie dotykano go.
- Kontrola §0c (grep STATUS OTWARTE w dyspozycje/PYTANIA-OTWARTE.md): 72 trafienia. Ten temat nie rejestrował nowych pytań, a istniejącej zaległości nie ruszano; zgłaszam jako obserwację.

DEPLOY/PUSH: NIE WYKONANO
