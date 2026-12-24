STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-ZLOZA-ERA-DTO-20261223 (Final Control, runda 3)
GOAL: DTO render_session ujawnia na mapie dokładnie te złoża, które web pokazuje na mapie, czyli według epoki fotela głównego.

## WERDYKT
Kod tematu nie wymaga poprawki. Jest jeden warunek dla integratora: w commicie scalającym dopisać `zloze_ukryte: None,` w `rust-port/renderer/tests/view_frame_objects.rs` po wierszu 64. Bez tego testy renderera po scaleniu się nie kompilują.

## ORZECZENIA
1. ODDAL jako zadanie dla Obrony; fakt POTWIERDZONY i przechodzi na integratora. Pliku nie ma na gałęzi tematu.
   - Próbne scalenie 6f4f6720d z wip b78ca963d: bez konfliktów, drzewo 96b6beaa0.
   - PRZED poprawką: `error[E0063]: missing field zloze_ukryte in initializer of HexDynDto`, `view_frame_objects.rs:59:25`.
   - PO dopisaniu wiersza: ten test 1 zielony, 1 pominięty; wyniki reszty bramek niżej.
   - Liczby z odpowiedzi (829, 34, 52, 111, 24) zgadzają się z moim pomiarem.

## ZAKRES I BAZA
- merge-base z bazą = 3ee3b54341c29615ddc5485a54ec151070955978 (baza z dispatchu); merge-base z wip ten sam.
- `git diff --name-only 3ee3b5434 6f4f6720d`: 30 plików (23 pliki kodu, testów i fixture'ów oraz 7 raportów), wszystkie w allowliście z korektą rundy 3. Brak zmian w gra/, mapgen/**, bridge.rs, siege_*, gpu3d/**, bunt_oblezenie_silnik.rs i podświetleniu budowy.
- W renderer/src zmieniły się tylko komentarze i jednowierszowe `zloze_ukryte: None` w session_map/mod.rs.
- `git diff --check`: czysto.
- Najnowszy wip po `git fetch`: b0810f4c2. merge-tree: brak konfliktów, drzewo 061193988. Od b78ca963d różni się tylko plikiem ZADANIA-DZIALOW.md, więc pomiar scalenia pozostaje ważny; pola nadal brakuje tylko w view_frame_objects.rs.

## KRYTERIA KOŃCA
| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| GOAL (korekta 3): złoża według epoki fotela głównego | `cargo test --test p4_364_render_frame` 52/52 i `zloza_era_session` (w pełnym przebiegu client, 101 zielonych) | spełnione |
| 1. Tabela reguły web -> port z liniami | Sprawdzona na pinie przez `git show`; tabela niżej | spełnione |
| 2. Jedna funkcja w silniku, bez kopii w rendererze | `git diff` i `git grep`: map_view.rs woła `visible_zloze` i `is_deposit_visible` z mapgen::params; w rendererze brak reguły epok, a `zloze_hidden` nie jest nigdzie wypełniane w src | spełnione |
| 3. Ta sama mapa przed i po zmianie epoki: metale ukryte, potem widoczne; węgiel nigdy; sąsiednie heksy bez zmian | `zloza_era_session.rs`: mapa generatora, epoki 1/2/3 przez publiczne `params.epoch_id`, droga most -> DTO -> nakładki renderera, `zloze_hidden` puste; zielony | spełnione |
| 3 (nowe brzmienie). Różne epoki foteli, ten sam zestaw złóż | Test `oba_fotele_widza_zloza_wedlug_epoki_fotela_glownego`, 4 pary epok, zielony; po mutacji na epokę patrzącego 2 testy czerwone | spełnione |
| 3 (uzupełnienie). Wskazanie fotela głównego i jego brak | `HUMAN_OWNER_ID` w render_frame.rs `hex_state_of`, opis w komentarzu; test `zloza_gdy_fotel_glowny_odpadl_albo_go_nie_ma` zielony | spełnione |
| 4. Inni odbiorcy pola nie tracą danych | `git grep` odbiorców; lista niżej | spełnione |
| 5. Brak wycieku innym polem mapy | `git grep` pól złóż w view-model i src-tauri: tylko `zloze` i `zlozeUkryte`. Podpowiedź web też pokazuje. Poza zakresem zostaje podświetlenie budowy (poz. 23) | spełnione |
| 6a. Test czerwienieje po mutacji | Surowe `zloze` w map_view.rs: silnik 4 czerwone, client 1 czerwony. Epoka patrzącego: 2 czerwone. Usunięty wiersz w panelu: 1 czerwony | spełnione |
| 6b. Rozmiar DTO w limicie | src-tauri `compact_render_session_standard_168x120_is_small_and_lossless` zielony (próg 500 000 B) | spełnione |
| 6c. bridge_contract zielony | 34/34 | spełnione |
| 6d. Zmiana drutu tylko addytywna | Diff render_payload.rs: nowe pole z `default` i `skip_serializing_if`; fixture i dekoder frontu zielone | spełnione |
| R3: wiersz podpowiedzi w panelu z testem | `hexInfoPanel.test.mjs`: ukryte złoże daje tekst z silnika, widoczne ma pierwszeństwo, pełna mgła nic | spełnione |
| R3: `zloze` i `zlozeUkryte` z jednej epoki | `build_hex_dyn_for_era` liczy oba pola z tego samego `deposit_era` | spełnione |
| R3: komentarze i nazwy zgodne z regułą | Przegląd diffu: mówią o fotelu głównym | spełnione |
| R3: lama | Web pomija podpowiedź dla nakładki lamy u cywilizacji spoza Andów, port nie. Przypadek nie powstaje z generatora: w gra/src/map nic nie nadaje `ZlozeLamy`, a `nakladkaBlocksDepositSpawn` blokuje złoże na heksie z inną nakładką niż las. Ustalone z kodu, bez przebiegu na mapach | spełnione (wariant „opisz z dowodem”) |
| R3: pomiar scalenia z wip | Powtórzony, patrz ZAKRES I BAZA | spełnione |

Kryteria niemierzalne: brak.

### Kryterium 1: reguła
| Przypadek | Web (pin 07d2fbd72) | Port |
|---|---|---|
| Epoka | `overlayDepositEra = player.era` (main.ts:3096, :5273, :14037, :39070) | `empire_epoch_for_owner(HUMAN_OWNER_ID)` w `hex_state_of` |
| Metale | deposit-era.ts:11-22 | params.rs:1341-1363 |
| `zlozeMinEra` heksa przed tabelą | deposit-era.ts:12 | params.rs:1342 |
| Węgiel nigdy | deposit-era.ts:21 | params.rs:1359 |
| Brak złoża | deposit-era.ts:26 | params.rs:1367 |
| Podpowiedź ukrytego złoża | resource-access.ts:109-117, wywołanie hexContextTooltip.ts:355 z `currentEra: player.era` | `hidden_deposit_hint` w map_view.rs |

### Kryterium 4: odbiorcy
- Nakładki renderera (improvements/sync): dostają widoczne `zloze`, jak web.
- Panel kafla: widoczne `zloze` albo podpowiedź, jak tooltip webu.
- Podświetlenie budowy, plony i ekonomia: czytają surowe `zloze` ze stanu silnika, nie z DTO; diff ich nie dotyka.
- Teren i dekoracje renderera: nie czytają `zloze`.

ZMIANY/COMMIT: Final Control nie zmienia kodu i nie commituje. Oceniany stan: 6f4f6720d5e39e9a701bcc18fbb7cefce3327ff2.

## TESTY
Gałąź tematu (6f4f6720d):
- engine: p4_364_render_frame 52, bridge_contract 34, p4_1b_map_view 12, `--lib` 241; wszystkie zielone.
- view-model 127, client 101, renderer bez gpu 811 (1 pominięty), src-tauri `--lib` 22; wszystkie zielone.
- front: pełny zestaw 192/192, w tym renderPayload i hexInfoPanel 18/18; `tsc` i `npm run check` zielone.
- clippy `-D warnings`: engine, view-model, renderer bez gpu i z gpu zielone. Client czerwony, patrz uwaga 1.
- fmt: engine, view-model, renderer, src-tauri zielone. Client czerwony, patrz uwaga 2.

Drzewo scalone z wip b78ca963d, z dopisanym wierszem:
- renderer bez gpu 829 (2 pominięte), renderer z gpu 949 (4 pominięte), engine 98/98 (te same trzy pliki), client 111, src-tauri `--lib` 24; wszystkie zielone.

Renderera z gpu nie uruchamiałem na samej gałęzi tematu, tylko na drzewie scalonym (na gałęzi sam clippy z gpu). Aplikacji Tauri nie uruchamiałem, zgodnie z zakazem.

## UWAGI (bez poprawki w tym temacie)
1. Clippy clienta zgłasza MSRV w engine/src/bridge.rs:34 i nieużyty import w engine_bridge_renderer.rs i save_load_client.rs. Temat tych plików nie zmienia. Nowy zloza_era_session.rs dziedziczy tylko błąd MSRV, bo włącza bridge.rs.
2. Fmt clienta zgłasza advance_turn_cpu_snapshot.rs i empty_map_frame_rejection.rs; temat ich nie zmienia.
3. Stan silnika nie awansuje epoki w turach (epoka gracza = epoka startu). Reguła jest gotowa, ale w trakcie rozgrywki złoża nie odsłonią się, dopóki stan nie będzie niósł epoki gracza.
4. W src-tauri/src nic nie tworzy `ExternalInputs`, więc rysowanie złóż jest dowiedzione testem renderera, nie działającym oknem 3D.

BLOKADY: brak dla kodu tematu. Warunek integracji: wiersz z orzeczenia 1.
RUNDY: 3/5
NASTĘPNY KROK: integracja przez orkiestratora z dopisanym `zloze_ukryte: None,` w view_frame_objects.rs i powtórzeniem testów renderera na scalonym drzewie.
DEPLOY/PUSH: NIE WYKONANO
