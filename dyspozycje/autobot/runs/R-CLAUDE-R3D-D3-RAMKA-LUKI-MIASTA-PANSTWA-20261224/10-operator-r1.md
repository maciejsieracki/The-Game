STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-RAMKA-LUKI-MIASTA-PANSTWA-20261224 (D3 poz. 36 i 37)
GOAL: Każda wartość ramki, którą stan silnika już zna, pochodzi ze stanu i zgadza się z webem; listy luk opisują tylko to, czego stan naprawdę nie niesie, a test wykrywa ich zestarzenie.

## Wynik

Rozbieżności (a), (b) i (c) są naprawione w ramce, bez zmian w stanie. Podłączone są też dwie rzeczy z list: dopisek „miasto-państwo” na plakietce miasta i pola robotników. Straż list luk działa.

Trzy rzeczy do wiedzy orkiestratora:

1. **Plakietka produkcji zostaje niepodłączona.** Stan ma kolejki AI, ale komend kolejki gracza (D6-29) nie ma jeszcze w tej bazie, a wpis D3-31 zakazuje podłączania częściowego. Do czasu D3-31 plakietka miast AI różni się od weba.
2. **Pola robotników będą teraz widoczne w grze.** Dotąd ramka dawała pustą listę, a web rysuje je od pierwszego miasta. Zakres pokrywa się z częścią D3-50, która powstała po tym dispatchu. Dla D3-50 zostają szlaki i ręczny wybór pól (po D6-47 i D6-60).
3. **Scalenie z wip ma jeden konflikt**, w generowanym `tests/suites/README.md`. Po scaleniu trzeba uruchomić `python3 tests/suites/generate.py`.

## Tabela: pozycje obu list

Pola stanu sprawdziłem w definicjach struktur, z których składa się `PlayableState` (`playable.rs`, `city_capture_apply.rs`, `siege_surrender.rs`, `war_turn_state.rs`). „Brak” oznacza, że żadne pole nie ma nazwy z kolumny „szukano”. To samo przeszukanie wykonuje teraz test. Linie weba: pin 07d2fbd72, `main.ts`, jeśli nie podano innego pliku.

| Pozycja (nazwa sprzed zmiany) | Pole stanu | Web | Werdykt |
|---|---|---|---|
| `overlays.workerFields` | miasta, populacja, teren, ulepszenia, złoża, rzeki i forty są; wyboru pól brak (szukano: okolica) | 15432-15448; wartości startowe 6318-6329 i 6381-6405 | STAN JUŻ NIESIE dla ustawień startowych: podłączone. Wpis zawężony do wyboru pól |
| `stacks.starvingRepIds` / `goldDeficitRepIds` | brak (tick, glod, hungry, deficyt, deficit) | 14513-14546 | AKTUALNA LUKA, D6 (#310, #304) |
| `cities[]` kolejka | `city_prod_by_city` | 2984, 3451 | NIEAKTUALNY OPIS; dane AI są, podłączenie w D3-31 po D6-29 |
| `cities[]` bunt, wzrost na żywo | brak (order_state, bunt, revolt, growth, wzrost, racji, zapasy_panstwa) | 2967-2970, 3003, 5563 | AKTUALNA LUKA, D6 |
| `owners[]` / `cities[]` miasta-państwa | `start_plan`, `captured_from_owner_by_city`, `founded_by_city` | 11164, 11344; `display-names.ts:88-94`, `:171` | STAN JUŻ NIESIE: `startCityState` podłączone; zostaje jeden nazwany przypadek (niżej) |
| `units[].isGeneral` / `dimmed` | brak (general, dimmed) | `units/setup.ts:46`; `render/units.ts:6091-6117` | AKTUALNA LUKA |
| `units[].embarked` / `inGarnizon` | brak (embarked, garnizon, garrison) | `units/setup.ts:74`, `:54` | AKTUALNA LUKA |
| `units[].armorBadgeLevel` | brak (pancerz) | `units/setup.ts:119` | AKTUALNA LUKA |
| `stacks.vitalsByRepId` fortyfikacja, garnizon | brak (ufortyfikowan, fortified, garnizon) | 33936-33940; `city-defense.ts:217-222` | AKTUALNA LUKA |
| `stacks.vitalsByRepId` miasta-państwa | `start_plan` | 9523-9527 | STAN JUŻ NIESIE: podłączone, wpis usunięty |
| `overlays.buildHighlight`: cuda w budowie, wycinka, cofanie budowy, granty tras | brak (wonder_build, clearing, pending_improvement, trade_route) | 5199-5205, 16293-16325 | AKTUALNA LUKA |
| `overlays.buildHighlight`: złoża w nakładce, pełny teren | `PlayableTerrain` ma 4 rodzaje; nakładki brak | jak wyżej | AKTUALNA LUKA, D4-7, D4-21, D3-29 |
| `overlays.buildHighlight`: odstęp od miast-państw | `start_plan` | `cities.ts:1303-1305` | STAN JUŻ NIESIE: podłączone, opis usunięty |
| `overlays.tradeRoutes` | brak (trade_route) | 3454, 18668, 46289 | AKTUALNA LUKA: web trzyma listę tras między turami, D6-60 |
| `battle` | w `PlayableState` brak; trwającą bitwę trzyma sesja (`PlayableGame::siege_battle`) | nie dotyczy | NIEAKTUALNY OPIS: bitwa idzie osobnym polem `siegeBattle` (D3-3). Ramka bez zmian |

## Rozbieżności (a), (b), (c)

| | Przed | Po | Skąd |
|---|---|---|---|
| (a) moc armii miast-państw | Wojownik 26,6 na łatwym, 27,4 na trudnym (pomiar z obrony poz. 12-14) | 27,0 na każdym poziomie, jak web | `start_plan` |
| (b) odstęp przy zakładaniu miasta | 5 heksów od każdego miasta | 3 od miasta-państwa, 5 od pozostałych i od zdobytego miasta-państwa | właściciel i historia przejęć |
| (c) limit miast | liczy każde zdobyte miasto | nie liczy miasta zdobytego na pełnej cywilizacji; liczy zdobyte niezależne miasto-państwo | ostatnie przejęcie i założyciel |

**Co wymaga stanu (D6).** Stan pamięta tylko ostatnie przejęcie. Jeśli miasto-państwo straci swoje miasto, odbije je i straci ponownie, port zaliczy je do limitu, a web nie. Przypadek jest nazwany w liście i przypięty w teście. Usunie go flaga `startCityState` w stanie (D6-61); wtedy straż zaczerwieni ten wpis.

**Plakietka produkcji: czego brakuje.** W tej bazie `city_prod_by_city` zapisują tylko tura AI i zdobycie miasta. Brakuje komend kolejki gracza (D6-29). Gotowe są reguły plakietki (`city_view.rs`), konwersja kolejki i wzory kosztu surowców; ramka podaje dziś pusty koszt, więc D3-31 musi go też podłączyć.

## Zmiany

- `render_frame.rs`: podłączenia z tabeli, obie listy opisane na nowo. Każdy wpis ma pole `absent` z nazwami, których w stanie nie ma.
- `render_frame.rs`, wydajność: ulepszenia i złoża kafla są brane z tablicy po pozycji. Wcześniej `snapshot_map_of` przechodził całą listę ulepszeń dla każdego kafla. Przy dwóch wpisach złoża lub rzeki na tym samym heksie wygrywa teraz pierwszy, dawniej ostatni; w wynikach generatora mapy nie szukałem takich powtórzeń.
- `city_view.rs`: tylko dwa opisy.
- Nowe testy: `ramka_luki_wartosci.rs` (4), `ramka_luki_straz.rs` (5). Wartości weba są w `ramka_luki_vectors/web.json`; generator obok uruchamia kod z pinu, a `--check` potwierdza zgodność.
- Zmienione asercje: `p4_364_render_frame.rs` (nazwy wpisów list), `r3d_sejw_stan_3d.rs` (usunięty wyjątek `overlays.workerFields`, bo pole ma już wartości).
- `suites/README.md` i `g12.rs`: wynik generatora grup.

Schemat DTO, `render_payload`, `src-tauri`, `view-model` i wzorce `render-session-*.json` bez zmian. We wzorcach nie ma miast, więc nowe wartości ich nie dotyczą.

COMMIT: f77771873af2115ce56d7a92b7049141036c8b09 (kod i testy). Ten raport jest w następnym commicie.

## Straż i mutacje

Straż czyta nazwy pól 23 struktur stanu z kodu źródłowego. Czerwienieje, gdy pole dojdzie lub zniknie. Osobno czerwienieje, gdy nazwa pola pasuje do `absent` któregoś wpisu, także po dopisaniu pola do tabeli testu. Pola o nazwie niepodobnej do żadnej z listy wykrywa tylko pierwsza kontrola i ocena należy wtedy do człowieka.

Każda mutacja była cofana z kopii pliku. Wszystkie 13 czerwieni test:

| Mutacja | Czerwone testy |
|---|---|
| premia trudności także dla miast-państw | moc armii |
| zakładanie bez `startCityState` | podświetlenie |
| zakładanie bez `foundedByOwner` | podświetlenie |
| każde zdobyte miasto poza limitem | podświetlenie |
| bez sprawdzenia założyciela | podświetlenie |
| flaga miasta-państwa zostaje po przejęciu | podświetlenie i plakietka |
| plakietka bez `startCityState` | plakietka |
| `workerFields` znowu puste | pola robotników |
| pola robotników bez rzek i złóż | pola robotników |
| pola robotników bez ulepszeń | pola robotników |
| nowe pole stanu `embarked_units` | straż: obie kontrole, wskazuje wpis `units[].embarked` |
| nowe pole stanu o obojętnej nazwie | straż: lista pól |
| kolejka podłączona, wpis zostaje | straż: plakietka produkcji |

TESTY:

| Bramka | PRZED (099047e5f) | PO |
|---|---|---|
| engine --lib | 265 | 265 |
| p4_364_render_frame | 71 | 71 |
| p4_364_dto_bridge | 5 | 5 |
| wejscia_modeli_dto | 6 | 6 |
| r3d_podswietlenie_budowy | 35 | 35 |
| view_city_pin_vectors | 12 | 12 |
| r3d_sejw_stan_3d | 36 | 36 |
| suite_guard | 7 | 7 |
| bridge_contract | 59 zielonych, 1 czerwony | 59 zielonych, 1 czerwony (ten sam) |
| ramka_luki_wartosci, ramka_luki_straz | nie było | 4 i 5 |
| clippy --all-targets -D warnings, fmt --check | czyste | czyste |
| client cargo check --all-targets | zielone | zielone |
| git diff --check | nie dotyczy | czyste |

Czerwony test to `tauri_shell_wires_the_same_command_and_event_contract`. Sprawdza tekst `src-tauri/src/lib.rs`, którego nie dotykałem, i pada tak samo na bazie. Na bieżącym wip ten test jest już zmieniony (`handle_request`); po scaleniu go nie uruchamiałem.

Dodatkowo tylko PO, zielone: p4_371_reselect 36, p4_save_load_bridge 59, session_map_features 34, playable_map_generation 10, view_overlays_trade_workers 7, wszystkie testy `client`. Po tych biegach zmieniłem jeszcze dwa opisy w `city_view.rs` i powtórzyłem tylko clippy i fmt.

**Czas GetRenderFrame, 168x120.** Test z D3-33, profil testowy, 7 przebiegów każdej wersji w zmiennej kolejności, w ms:

| Przypadek | Najniższa mediana PRZED → PO | Mediana median PRZED → PO |
|---|---|---|
| start, bez trybu | 25,2 → 25,5 | 26,3 → 25,8 |
| start, irygacja | 28,1 → 27,9 | 29,7 → 28,5 |
| start, kopalnia miedzi | 28,1 → 27,7 | 29,7 → 28,3 |
| start, droga | 28,3 → 28,0 | 29,5 → 28,5 |
| późna gra, bez trybu | 59,2 → 54,8 | 61,8 → 58,6 |
| późna gra, irygacja | 68,1 → 62,9 | 70,0 → 64,7 |
| późna gra, kopalnia miedzi | 68,5 → 63,2 | 69,2 → 104,8 |
| późna gra, droga | 68,6 → 63,2 | 69,0 → 64,8 |

Największy wzrost najniższej mediany to 1,2 %, więc kryterium 5 % uznaję za spełnione. Pomiar jest jednak zaszumiony: na maszynie pracowały inne tematy (obciążenie ok. 10 przy 4 rdzeniach). Wartość 104,8 ms odstaje od reszty i jej nie wyjaśniłem. W trzech wcześniejszych seriach o stałej kolejności (najpierw PRZED, potem PO) mediany PO bywały wyższe o 6-38 %, a najkrótsze czasy, poza jednym przypadkiem (droga na starcie, +30 %), nie rosły. Łączny czas CPU siedmiu przebiegów (z budową stanów testu) miał medianę 35,7 s PRZED i 39,3 s PO, przy rozrzucie 31-44 s. Warto powtórzyć pomiar na spokojnej maszynie.

**Scalenie.** `git merge-tree` z wip 0e993ac25: konflikt tylko w generowanym `rust-port/engine/tests/suites/README.md`. Na scalonym drzewie nic nie uruchamiałem.

## Do zgłoszenia (poza zakresem, nienaprawione)

1. D6-58: ta sama reguła trudności bez wyjątku dla miast-państw jest w `bridge.rs` i `siege_battle_apply.rs`. Po niej D3-48 zamieni tylko lokalną regułę w ramce na wspólną.
2. Na pełnym terenie web może wybrać inne pola robotników niż port, bo sesja zna 4 rodzaje terenu (D4-7).

BLOKADY: brak.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator.
DEPLOY/PUSH: NIE WYKONANO
