# Raport Operatora, runda 1

STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-JEDNOSTKI-KOLOR-20261224
GOAL: Jednostki na mapie mają w oknie kolor właściciela i obwódkę relacji z DTO sesji, tak jak w webie, także po zmianie relacji i właściciela.

Sześć kryteriów dispatchu jest spełnionych, ale jedna bramka jest czerwona: `rust-port/client cargo test`, 134 zielone i 1 FAIL, przebieg przerwany na tym teście. Test `scene_is_built_once_per_session_and_keeps_caller_state` (`rust-port/client/tests/engine_bridge_renderer.rs:726-792`) zapisuje właśnie usuwaną wadę: oczekuje, że żeton gracza ma obwódkę wroga i kolor zapasowy `0xe53935`. Żadna realizacja celu w `MapScene` nie może go spełnić, a `rust-port/client` jest poza allowlistą i w granicach tematu. Nie zmieniłem go.

Potrzebna zgoda orkiestratora na dopisanie dwóch plików do allowlisty: `rust-port/client/tests/engine_bridge_renderer.rs` i `rust-port/client/src/lib.rs` (tylko komentarz). Gotowa poprawka leży w `11-propozycja-client.patch` obok tego raportu, poza commitem. Sprawdziłem ją na osobnej kopii commita: client 275/0, clippy czysty. Test nadal pilnuje, że scena powstaje raz na sesję, ale na regułach obiektów mapy zamiast na kolorach.

## Stan przed zmianą

| Co | Web (pin 07d2fbd72) | Port | Okno przed zmianą |
|---|---|---|---|
| Kolor modelu, obwódki i ramki mocy na tabliczce, pasa generała, pierścienia zaznaczenia | `main.ts:10346`, `units.ts:6008-6020`, `:6139`, `:6157`, `:6235` | `map_units/mod.rs`, `ring_color` | paleta zapasowa `OWNER_COLORS[id % 8]` |
| Czerwona obwódka | `main.ts:10337-10342`, `units.ts:6022-6036` | `token.rs`, `attach_owner_ring` | każdy poza graczem o id 0, więc także własne jednostki (fotel gracza ma w porcie id 1) |
| Emblemat na tabliczce | `main.ts:10373-10384`, `units.ts:6228` | `TokenOverlays::plate_owner` | brak |

Zmiana w trakcie gry w webie (`units.ts:6120-6151`): nowa relacja (stan obwódki) albo nowy właściciel jednostki buduje żeton od nowa. Zmiana samego koloru tego samego właściciela nie przebudowuje żetonu ani obwódki, dociera tylko do tabliczki. Port robił to samo, brakowało mu danych.

## ZMIANY/COMMIT

Commit `0d1a7ba26cd7a4d4debf0bc64cef30ccb4f82f15` na `claude-wip/d1-jednostki-kolor`, 13 plików, wszystkie z allowlisty.

- `src/view/units.rs`: `UnitOwners` (tabela z `owners[]`) i `unit_ring_stance` (reguła webu). Emblemat idzie przez istniejące `owner_emblem_context` z `view/cities.rs`.
- `src/view/frame.rs`: `MapScene::apply` ustawia trzy funkcje przed synchronizacją jednostek.
- `src/map_units/mod.rs`: licznik zbudowanych żetonów `token_builds`.
- Jednostka, której właściciela nie ma w `owners[]`, daje błąd klatki, tak jak dziś miasto. Kolor nie jest zmyślany.
- Testy: nowy `tests/view_unit_owners.rs`, poprawiony `tests/view_frame.rs`, dwa testy i jeden pomiar w `scene.rs`.
- Scena `owner_colors` na końcu list, wpis w CI high i w README.

## Kryteria

1. **Prawdziwa ścieżka okna: spełnione.** Test na żywej sesji z sześcioma państwami (gracz, sojusz, wojna, pokój, miasto-państwo, brak kontaktu) porównuje partie z listy rysowania okna z kolorami z `civs.json`. Po odpięciu każdej z trzech funkcji osobno test jest czerwony. Kolory różnią się od zapasowych u każdego użytego właściciela, co test sprawdza. Relacje i pozycje jednostek ustawia edycja zapisu gry, bo silnik odrzuca dziś `DeclareWar`. Okno nie rysuje medalionu (poz. 27), więc emblemat sprawdzam tu w stanie żetonu, a obraz w web_compare.
2. **Tabela relacji: spełnione.** Dziesięć przypadków: gracz, sojusz, pokój, wojna, brak kontaktu, miasto-państwo (także w wojnie), barbarzyńcy, plus kolejność warunków.
3. **Zmiana między klatkami: spełnione.** Wojna i pokój na sesji okna: przebudowany dokładnie jeden żeton, zmienia się 549 pikseli klatki 640x400. Zmiana właściciela sprawdzona na `MapScene`, nie na sesji. Klatka bez zmian: zero przebudów. Koszt na mapie 168x120 z 640 jednostkami (kompilacja dev, 4 naprzemienne pary, mediany): zastosowanie klatki 70,9-74,6 ms przed i 71,6-75,6 ms po, lista rysowania 826-906 ms przed i 842-897 ms po, czyli w granicach szumu.
4. **Scena `owner_colors`: spełnione.** 7 właścicieli, 35 ROI, wejście przez DTO i `MapScene`. Kolejność rysowania: wrong 0, webOnly 0.
5. **Negatywy: spełnione.** Wyniki niżej, pełna tabela w README.
6. **Dotychczasowe klatki: spełnione.** 48 scen w medium i 48 w high identyczne bajtowo z bazą, żadna się nie zmieniła.

| Przebieg `owner_colors` | medium | high |
|---|---|---|
| pełna klatka (MAE / BAD% / SSIM) | 0.25 / 0.15 / 0.9932, PASS | 0.43 / 0.05 / 0.9929, PASS |
| najgorsze ROI (SSIM) | ring@0#right 0.9063 | model@0 0.9628 |
| kolor zapasowy | FAIL, wszystkie 14 ROI obwódek | FAIL, wszystkie 14 ROI obwódek |
| zła relacja | FAIL, 8 z 10 ROI zmienionych właścicieli | FAIL, 7 z 10 |
| medalion następnego właściciela | FAIL, 6 z 6 medalionów graczy | FAIL, 6 z 6 |
| brak pierwszej jednostki | FAIL | FAIL |

Marginesy negatywów relacji: każdy z pięciu zmienionych właścicieli ma co najmniej jedno ROI w FAIL. Najsłabszy jest wróg bez czerwonej obwódki: SSIM 0.8354 w medium i 0.8360 w high przy progu 0.90.

## TESTY

| Bramka | Wynik |
|---|---|
| renderer `cargo test` bez cech | 850 / 0 |
| renderer z `gpu`, `--test-threads=1` | 988 / 0, bez pominięć GPU |
| renderer clippy `-D warnings` (oba), fmt | rc 0 |
| `run.sh all` medium i high, 49 scen | rc 0 i rc 0 |
| `check-reference.sh` | rc 0 |
| src-tauri clippy `--all-targets`, fmt | rc 0 |
| src-tauri `test --lib` z `gpu3d` | 244 / 0 |
| **client `cargo test`** | **134 / 1, FAIL (patrz początek raportu)** |
| Rust 1.88, `check --all-targets`: renderer z `gpu`, src-tauri z `gpu3d` | rc 0 |
| actionlint, `git diff --check` | rc 0 |

## Uwagi

1. **Okno sceny ma 1280x800, nie 640x400.** W mniejszym obwódki miały 2 px i w medium jeden wiersz pikseli przenosił ROI przez próg, zależnie od ułamka kamery. Położenie jednostek, kamerę i kształt ROI dobierałem w kilku próbach. Progów nie ruszałem.
2. **Najcieńszy margines pełnej klatki: ring@0#right w medium, 0.0063 nad progiem.** Różnicą jest jeden wiersz krawędzi sąsiedniego heksu, nie obwódka. Może się okazać wrażliwy na inną wersję Mesa.
3. **Poza ROI są cyfry i paski tabliczki.** Cyfry mocy mają w webie inny font (README, „Fonts”), a tło ramki mocy jest w webie jaśniejsze o około 13 poziomów. To drugie wygląda na poz. 38 (TABLICZKA-ODBLASK), czego nie potwierdzałem.
4. **Usterka producenta DTO, dla D3:** silnik oznacza własny fotel gracza jako miasto-państwo (`isCityState: true`, `ringHex: null`). Web wyłącza gracza warunkiem `ownerId <= 0` (`display-names.ts:114`), a w porcie gracz ma id 1. Po poz. 27 własny medalion pokaże znak kultury zamiast portretu. Test okna jawnie pomija tę flagę u gracza.
5. **Barbarzyńcy:** silnik nie wysyła ich jeszcze w `owners[]`. Reguła i kolor są sprawdzone na DTO, nie na sesji. Gdy zacznie wysyłać ich jednostki, musi wysłać też wpis właściciela, inaczej klatka zgłosi błąd.
6. Negatyw relacji usuwa przezroczystą obwódkę, więc `WEB_COMPARE_WRONG_RELATION` ustawia w tej scenie `webOnlyAllowed`. W tym jednym przebiegu brak obiektu w Rust ocenia tylko ROI.

BLOKADY: czerwony test klienta, wymaga rozszerzenia allowlisty o dwa pliki `rust-port/client`.
RUNDY: 1/5
NASTĘPNY KROK: orkiestrator decyduje o allowliście. Po zgodzie Operator nakłada `11-propozycja-client.patch` i powtarza bramkę klienta, potem Evaluator.
DEPLOY/PUSH: NIE WYKONANO
