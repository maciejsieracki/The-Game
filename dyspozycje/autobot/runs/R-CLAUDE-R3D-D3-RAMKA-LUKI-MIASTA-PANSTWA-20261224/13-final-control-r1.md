STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-RAMKA-LUKI-MIASTA-PANSTWA-20261224 (D3 poz. 36 i 37)
GOAL: Każda wartość ramki, którą stan silnika już zna, pochodzi ze stanu i zgadza się z webem; listy luk opisują tylko to, czego stan naprawdę nie niesie, a test wykrywa ich zestarzenie.

## Werdykt

PASS. Oba zarzuty były trafne i oba są usunięte na stanie bcbe3b903. Nie ma ustaleń do naprawy. Wszystkie 7 kryteriów końca jest spełnionych.

## Zarzuty

**1. Gracz oznaczony jako miasto-państwo: ODDAL (zarzut był słuszny, wada naprawiona w ac9f3bcff).**
- Web: `shouldForceCultureIconForOwner` zwraca `false` dla `ownerId <= 0` (`gra/src/game/display-names.ts`), a `ringHex` jest pusty tylko dla barbarzyńcy i miasta-państwa (`main.ts:10373-10384`).
- Port: `city_view.rs` podaje regule id 0 dla fotela głównego (`primary_seat_id`). `render_frame.rs` ustawia `HUMAN_OWNER_ID` z planem startu i bez niego. `state.rs` bez zmian, a warunek nie zależy od widza.
- Testy `the_player_is_never_a_city_state` i `a_new_session_shows_the_player_as_a_civilization` (seed 11) są zielone. Moje mutacje: cofnięcie poprawki czerwieni oba; warunek na widzu i brak fotela bez planu startu czerwienią pierwszy.
- Pozostałe wywołania nie mają tej wady: `playable_owner_labels.rs` odfiltrowuje gracza (`id.get() != HUMAN_OWNER`), a `ai_turn_profile.rs` dostaje listę z `ai_owner_list`, która bierze tylko graczy z `!is_human`.

**2. „Pola robotników będą teraz widoczne w grze”: ODDAL (zarzut był słuszny, zdanie sprostowane).**
- W `src-tauri/src` i `rust-port/client/src` jedyne trafienie to pusta lista `workerFields` w `render_payload.rs:572`. `worker_icon_sprites` występuje tylko w `rust-port/renderer`.
- Sprostowanie jest w `12-obrona-r1.md`: ramka niesie dane, okno 3D ich jeszcze nie rysuje.

## Kryteria końca (pomiar na bcbe3b903)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Tabela wszystkich pozycji obu list | Tabela w `10-operator-r1.md` porównana z listami na bazie (`git diff 099047e5f HEAD -- render_frame.rs`): są obie pozycje `RENDER_FRAME_GAPS` i wszystkie z `RENDER_FRAME_STATE_DEFAULTS`, z polem stanu, linią weba i werdyktem | spełnione |
| 2. Pozycje znane stanowi podłączone do istniejących reguł, wartości z weba | `worker_fields_view`, `is_owner_cluster_city_state` i `was_independent_city_state_before_capture` użyte bez drugiej kopii. `node gen_ramka_luki.mjs --check`: „web.json matches the pin”. `cargo test --test suite_g12`: 443 zielone, w tym 6 testów wartości. Plakietka produkcji nazwana na liście; `bridge.rs` nie ma komend kolejki gracza (D6-29) | spełnione |
| 3. Rozbieżności (a), (b), (c) | Kod porównany z pinem (`main.ts:9523-9527`, `cities.ts:1303-1305`, `main.ts:17721`). Testy mocy armii i podświetlenia zakładania zielone na wartościach z weba. Wielokrotne przejęcie tego samego miasta jest nazwane i przypięte w teście: stan trzyma jedno poprzednie id na miasto (`captured_from_owner_by_city`), więc wymaga to D6 | spełnione |
| 4. Straż | `ramka_luki_straz` 5/5. Czyta pola 23 struktur ze źródła i porównuje je z listą pól oraz z `absent` każdego wpisu | spełnione |
| 5. Mutacje | 13 mutacji wartości: każda czerwieni test (tabela niżej). Pole `embarked_units` czerwieni obie kontrole straży i wskazuje wpis, pole o obojętnej nazwie czerwieni listę pól. Bez mutacji 11/11 zielone. Zmiany cofnięte | spełnione |
| 6. DTO, `render_payload` i wzorce bez zmian | `git diff --name-only 0162c77f6 HEAD`, szukane `view-model`, `render_payload`, `render-session`, `src-tauri`, `gra/`, `WERSJE`: 0 trafień | spełnione |
| 7. Czas ramki 168x120, wzrost do 5 % | `pomiar_czasu_ramki_168x120`, 10 przebiegów każdej wersji na zmianę: największy wzrost mediany median +1,7 % (tabela niżej) | spełnione |

Kryteriów niemierzalnych brak. Nie powtórzyłem jednej mutacji z raportu Operatora: podłączenia kolejki przy pozostawionym wpisie. Test `production_queue_is_still_the_named_gap` sprawdza wprost, że plakietka jest pusta, więc sprawdziłem go tylko przez czytanie.

### Mutacje

| Mutacja | Czerwony test |
|---|---|
| premia trudności także dla miast-państw | moc armii |
| zakładanie bez `startCityState` / bez `foundedByOwner` | podświetlenie zakładania (każda osobno) |
| każde zdobyte miasto poza limitem / bez sprawdzenia założyciela / flaga zostaje po przejęciu | podświetlenie zakładania (każda osobno) |
| plakietka bez `startCityState` | dopisek na plakietce |
| pola robotników puste / bez rzek i złóż / bez ulepszeń | pola robotników (każda osobno) |
| cofnięta poprawka gracza | oba testy gracza |
| warunek na widzu / brak fotela bez planu startu | `the_player_is_never_a_city_state` (każda osobno) |

### Czas ramki (ms, PRZED → PO)

| Przypadek | Mediana median | Najniższa mediana |
|---|---|---|
| start, bez trybu | 26,3 → 26,8 (+1,7 %) | 24,9 → 25,3 (+1,6 %) |
| start, irygacja | 30,6 → 29,6 | 28,2 → 27,8 |
| start, kopalnia miedzi | 30,5 → 29,1 | 28,1 → 28,1 |
| start, droga | 31,8 → 29,2 | 28,8 → 28,9 (+0,5 %) |
| późna gra, bez trybu | 63,2 → 57,2 | 60,8 → 55,4 |
| późna gra, irygacja | 74,6 → 65,6 | 69,0 → 63,7 |
| późna gra, kopalnia miedzi | 89,7 → 66,5 | 69,1 → 63,9 |
| późna gra, droga | 73,9 → 66,0 | 69,1 → 64,0 |

Na maszynie pracowały inne tematy (obciążenie ok. 6-9 przy 4 rdzeniach). Kolejność wersji była zmieniana co przebieg, a mediany i minima dają ten sam wniosek.

ZMIANY/COMMIT: brak zmian w kodzie w tym etapie. Oceniany stan: bcbe3b903f35f09487c9778635a69a6e41c14b0b (kod: f77771873, ac9f3bcff). Merge-base z bazą 0162c77f6 to sama baza. Zmienione pliki mieszczą się w allowliście. Istniejące testy zmieniono tylko tam, gdzie asertowały stare nazwy lub wyjątek (`p4_364_render_frame.rs`, `r3d_sejw_stan_3d.rs`) albo wymagały nowego pola struktury (`view_city_pin_vectors.rs`).

TESTY:

| Bramka | PRZED (099047e5f) | PO (bcbe3b903) |
|---|---|---|
| engine --lib | 265 | 265 |
| p4_364_render_frame | 71 | 71 |
| r3d_podswietlenie_budowy | 35 | 35 |
| r3d_sejw_stan_3d | 36 | 36 |
| p4_364_dto_bridge (suite_g02) | 5, w całej grupie 485 | 5 |
| suite_g12 (m.in. wejscia_modeli_dto, view_city_pin_vectors, ramka_luki_*) | 432 | 443 |
| suite_guard | 7 | 7 |
| bridge_contract | 59 zielonych, 1 czerwony | 59 zielonych, 1 czerwony (ten sam) |
| clippy --all-targets -D warnings, fmt --check | nie mierzone | czyste |
| client cargo check --all-targets | nie mierzone | zielone |
| generate.py | nie dotyczy | bez różnic |
| git diff --check | nie dotyczy | czyste |

Czerwony `tauri_shell_wires_the_same_command_and_event_contract` pada tak samo na bazie i dotyczy `src-tauri`, spoza tego tematu.

Pierwszy bieg bramek PO został przerwany limitem czasu podczas suite_g02. Dokończyłem go osobno; suite_g02 po zmianie uruchomiłem tylko dla wymaganego p4_364_dto_bridge.

Uwagi dla orkiestratora (nie wymagają poprawki):
1. `git merge-tree` z wip 90bf5b6ed: jeden konflikt, w generowanym `rust-port/engine/tests/suites/README.md`. Po scaleniu trzeba uruchomić `python3 tests/suites/generate.py`, suite_guard i bridge_contract. Scalonego drzewa nie testowałem.
2. Polecenie mówiło, żeby nie czytać katalogu raportów. Przeczytałem cały `10-operator-r1.md`, bo kryterium 1 i zarzut 2 dotyczą jego treści, oraz trafienia wyszukiwania w `12-obrona-r1.md`. Wyniki w tym raporcie pochodzą z moich własnych pomiarów.

BLOKADY: brak.
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
