# RAPORT OPERATORA — R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223, runda 2/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223
GOAL: Wykonać wyłącznie punkty A-D z sekcji „DOPISEK, RUNDA 2/5” (00-dispatch.md): cap magazynu drewna przy tiku wycinki, testy odmów K1 (teren/las i heks innego państwa), klucze wycinki i cofnięcia docierające do ramki przez komendę mostu, dołączenie raportu Evaluatora r1. GOAL tematu (budowa i cofnięcie ulepszeń, wycinka lasu, sejw jak web, pin 07d2fbd72) bez zmian; oceny GOAL dokonuje Evaluator r2. Brak integracji, brak merge, brak push.

ZMIANY/COMMIT: commit na lokalnej gałęzi claude-wip/d6-ulepszenia w worktree /tmp/claude-0/s/681008379446/scratchpad/d6-ulep; baza: 48ece0ae (dopisek dispatchu r2). SHA: pole `commit` wyniku.
Allowlista (wszystkie pliki w zakresie):
- rust-port/engine/src/domain/playable.rs: cap drewna w tiku wycinki (`human_resource_cap`, `tick_hex_clearing` zwraca `Result`, `credit_wood(owner, amount, cap)`), błąd wejścia w fazie Economy cofa kolejkę, wojnę i ekonomię (jak błąd dyplomacji); wariant `PlayableError::ResourceCapUnknown`; wywołanie testu jednostkowego `tick_wycinki_trzy_tury_zgodny_z_wektorem_weba` z `.expect`.
- rust-port/engine/src/domain/render_frame.rs: jedna zmiana, wejście K6: zbiór `undo` w `overlays_view` bierze `turn_keys.pending_undo_keys` zamiast pustego zbioru (patrz punkt C, odchylenie od listy A-D).
- rust-port/engine/tests/p6_ulepszenia_budowa_r2.rs: nowe testy A, B, C i jeden test zachowania (nieznana trudność); włączenie `bridge.rs` przez `#[path]` tylko w tym teście; tabela asercji w nagłówku uzupełniona.
- dyspozycje/autobot/runs/R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223/14-operator-r2.md (ten raport).
- dyspozycje/.../11-evaluator-r1.md (punkt D): plik jest w gałęzi od commita 48ece0ae, bez zmian; nic do dołączenia, `git add` nie zmienia go w tym commicie.
Poza zakresem, nietknięte: gra/, bridge.rs (kod produkcyjny), DTO `render_session` (brak nowych pól), src-tauri, client, frontend-v2, renderer, mapgen, WORK-TAX, ADV, WOJNA.

## Punkt A: limit magazynu drewna (web `drewnoCap`, `main.ts:38742-38747`)

- Web: `creditOwnerResourceStock(cities, ownerId, 'drewno', credit, drewnoCap)` z `drewnoCap = ownerResourceCap(...)`, epoka z `empireEpochForOwner`. Obcięcie: `gra/src/game/building-stock-cost.ts:291` (kredyt = min(plon, cap − zapas właściciela)).
- Silnik przed zmianą: `credit_wood` podawał `None` (brak capu).
- Wdrożenie: `human_resource_cap()` składa cap tymi samymi funkcjami co `owner_resource_cap_for` (`turn_economy_advance.rs:193`): `load_owner_storage_params`, `owner_resource_capacity_per_type`, `raw_econ_for_storage` (`econ-params.json`). Wejścia: liczba Magazynów gracza z `stores.buildings_by_city` (web `includes('magazyn')`), trudność z etykiety `state.params.difficulty` (nieznana etykieta = błąd, nie domyślna), epoka przez `owner_era_facts` + `empire_epoch_for_owner`.
- Brakujące wejście, nazwane dokładnie: `PlayableState` nie niesie śledzonej epoki gracza (web `playerStateByHuman.era`; awans epoki to pozycja D6-36 AWANS-EPOKI). Cap liczy się z epoki startu. Dla epoki 1 wynik jest zgodny z webem (cap 50000 = `magazyn_baza_surowce`, 0 Magazynów). Po awansie epoki cap będzie zaniżony; to samo ograniczenie ma `player_era` w budowie (K1), a nie nowe.
- Błąd wejścia (nieznana trudność) zwraca `ResourceCapUnknown` przed jakąkolwiek zmianą wycinek; tura nie jest zaliczona, stan wraca do stanu sprzed tury.
- Testy (`p6_ulepszenia_budowa_r2`): `k3_cap_drewna_pelny_magazyn_nie_dodaje_plonu` (zapas 50000: plon 0, las znika); `k3_cap_drewna_prawie_pelny_magazyn_obcina_plon` (zapas 49990: po turze 50000, nie 50040); `k3_nieznana_trudnosc_przy_wycince_odrzuca_ture_bez_zmiany_stanu`. Wszystkie przez `build_improvement` i `advance_turn`.

## Punkt B: odmowy K1 (teren/las, heks innego państwa)

- Wpływ lasu (`compute_improvement_build_impact` = None, komunikat z `get_improvement_forest_block_hint`) i gałąź terenowa („ulepszenie niedostepne na tym terenie”) w `commit_improvement_build` (`playable.rs` ok. 3159-3165) są NIEOSIĄGALNE. Dowód z kodu: `qualifies` kończy się `compute_improvement_build_impact(key, teren, nakladka, &existing).is_some()` (`improvement_build.rs:1403`). `create_build_request` odrzuca więc heks wcześniej, a wejścia impactu w commit są te same (`build_terrain` i `hex_layers`). Gałęzi nie usuwam (obrona przy zmianie danych); testem pokryty jest obserwowalny skutek.
- Test `k1_bydlo_na_lesie_odrzucone_przez_kwalifikacje`: bydlo na heksie z lasem odrzucone („nie mozna tu postawic tego ulepszenia”), stan bez zmian; kontrola: ten sam heks bez lasu przyjmuje bydlo, więc przyczyną jest las.
- Test `k1_heks_innego_panstwa_odrzucony_przed_mutacja`: obce miasto (właściciel 101) 6 heksów od stolicy; odmowa „Tylko w swoim terytorium — ten heks należy do innego państwa”, stan bez zmian.

## Punkt C: klucze wycinki i cofnięcia docierają do ramki przez komendę mostu

- Test `c_klucze_wycinki_i_cofniecia_docieraja_do_ramki_przez_most` używa `EngineCommand::LoadGame`, `BuildImprovement`, `AdvanceTurn` i `GetRenderFrame` (bez wołania funkcji wewnętrznych renderera). Sesja mostu jest zakładana przez wczytanie sejwu, bo generację nadaje tylko `CreateSession`/`LoadGame`.
  (1) Wycinka w toku z zapisu (`hexClearingStates`, bez wpisu tury): podświetlenie `wyrab` nie zawiera tego heksu; kontrola bez wycinki zawiera.
  (2) Farma zbudowana w tej turze: heks wycięty z podświetlenia celów budowy (web `filterBuildHighlightHexes`, `render/buildHighlight.ts:22-28`, `main.ts:16377`), a heks pozostaje klikalny do cofnięcia; ponowne kliknięcie cofa i heks wraca; po `AdvanceTurn` warstwa stoi i heks nie jest celem.
- Luka znaleziona i naprawiona w tej rundzie: ramka przekazywała pusty zbiór `pending_undo` do filtra podświetlenia (`render_frame.rs`, `let undo = HashSet::new()`), więc heks zbudowany w tej turze był błędnie celem budowy. Naprawa: jedna linia, zbiór z `turn_keys.pending_undo_keys` (wejście K6, bez zmiany DTO). Odchylenie od listy A-D: wymagane przez C („klucze cofania docierają do ramki”).
- Ograniczenie: pinowa wycinka ma `tury: 1`, więc klucz wycinki żyje tylko w bieżącej turze. Test (1) dlatego używa realnego stanu po wczytaniu sejwu w trakcie wycinki (K4), a nie sztucznego stanu tury.

## Testy, bramki i mutacje

- `cargo test --no-fail-fast` (toolchain 1.97.0, CARGO_BUILD_JOBS=2, pełny zestaw raz, na finalnym kodzie): 604 binarki, 4864 passed, 0 failed, 2 ignored, exit 0. Obrona r1 raportowała 4852 passed; różnica +12 pochodzi z nowych testów tej rundy oraz testów jednostkowych mostu włączonych do binarki `p6_ulepszenia_budowa_r2`. Nie ma żadnego niezaliczonego testu, więc porównanie z bazą nie wykazuje regresji (baza 6d6d7485 nie była uruchamiana ponownie w tej rundzie).
- `cargo clippy --all-targets -- -D warnings` (domyślny `stable` = rustc 1.97.0): exit 0. `cargo +1.97.0 clippy` nie działa, bo komponent clippy nie jest zainstalowany dla jawnie wskazanego toolchaina; wynik z domyślnego toolchaina 1.97.0 jest równoważny.
- 1.100.1: `cargo +1.100.1 test --test p6_ulepszenia_budowa_r1 --test p6_ulepszenia_budowa_r2 --test bridge_contract`: r1 4/4, r2 27/27, bridge_contract 34/34, exit 0. `cargo +1.100.1 clippy --all-targets -- -D warnings`: exit 0. `cargo +1.100.1 fmt --check`: exit 0. Znany stan zastany `edge_tax_for_work_amount_bitexact` nie należy do tych binarek i nie był uruchamiany w tej rundzie.
- `cargo fmt --check` (1.97.0): OK po `cargo fmt` (zmienione tylko pliki tematu). `git diff --check`: OK.
- Front (`src-tauri/frontend-v2`) nie został dotknięty (K5 bez zmian), więc `node --test` nie był wymagany.
- Mutacje (sprawdzenie, że testy wykrywają usunięcie poprawki; każda przywrócona i sprawdzona):
  - cap usunięty (`credit_owner_resource_stock(..., None)`): padają `k3_cap_drewna_pelny_magazyn_nie_dodaje_plonu` (plon 50) i `k3_cap_drewna_prawie_pelny_magazyn_obcina_plon` (50040);
  - klucze tury wyzerowane (`improvement_turn_keys` puste): padają `c_klucze_wycinki_i_cofniecia_docieraja_do_ramki_przez_most` oraz `k4_zapisany_stan_wycinki_blokuje_druga_wycinke_na_heksie`;
  - pusty zbiór `undo` w ramce: pada `c_klucze_wycinki_i_cofniecia_docieraja_do_ramki_przez_most` na asercji (2).
- Punkt D: `11-evaluator-r1.md` jest już w gałęzi (commit 48ece0ae), nie został zmieniony.

## Punkty dopisku rozstrzygnięte bez zmian

- Pkt 1 (liczby pinu: 1 tura, 50 drewna, koszt 2.5 Pracy): stosowane, test `k3_wycinka_koszt_startu_cofniecie_plon_i_koniec_lasu` i `k7_wycinka_zgodna_z_wektorami_weba`.
- Pkt 2 (odmowa „ulepszenie już stoi” przed mutacją): zostaje, test `k1_ulepszenie_juz_stoi_odrzucone_przed_mutacja`.
- Pkt 3 (fort, posterunek, stadnina odroczone; jawna odmowa): zostaje, test `k1_fort_posterunek_stadnina_odroczone_bez_zmiany_stanu`.
- Pkt 4 (potwierdzenie `needsConfirm` we froncie): silnik bez pola potwierdzenia; bez zmian.
- Pkt 5 (`pub(crate)` na `improvement_build_state`): bez zmian w tej rundzie.
- Pkt 6 (K7 bez generatora dla `improvement-build.ts`): ograniczenie jawne; pokrycie to testy zachowania i tabela asercji w nagłówku `p6_ulepszenia_budowa_r2.rs`.

## Ograniczenia i uwagi dla Evaluatora r2

1. Epoka gracza (patrz punkt A): cap z epoki startu, brak śledzenia awansu w `PlayableState`.
2. Dwie gałęzie w `commit_improvement_build` są nieosiągalne (dowód z kodu, punkt B); pozostają jako obrona.
3. Klucz wycinki w ramce widoczny tylko w bieżącej turze (pinowe `tury: 1`); pokrycie przez wczytany sejw.
4. Zmiana w `render_frame.rs` poza listą A-D (jedna linia, wejście K6) — do oceny przez Evaluatora.
5. Poza zakresem tej rundy, bez zmian: `needsConfirm` (front), fort/posterunek/stadnina (odroczone), AI budowa ulepszeń (kandydat K8: web usuwa las od razu, `main.ts:42934-42962`; Rust nie ma tej ścieżki, `ai_turn_core.rs:34-35`).

RUNDY: 2/5 (obrona zarzutów Evaluatora r1, punkty A-D dopisku)
NASTĘPNY KROK: Evaluator r2 na tym samym ID i gałęzi claude-wip/d6-ulepszenia (ocena K1-K7 i punktów A-D, mutacje jak wyżej), potem Final Control. Operator nie integruje, nie deployuje i nie pushuje.
DEPLOY/PUSH: NIE WYKONANO
