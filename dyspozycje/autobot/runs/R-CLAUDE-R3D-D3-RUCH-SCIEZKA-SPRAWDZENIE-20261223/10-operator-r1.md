STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-RUCH-SCIEZKA-SPRAWDZENIE-20261223
GOAL: Kontrakt ścieżki ruchu na granicy silnik -> most -> odbiorcy jest sprawdzony i pilnowany testem: zapis zgadza się z webem, a front dostaje dokładnie to, czego oczekuje jego dekoder.

## WYNIK
Zapis `PlayerMoveRecord` po prawdziwej komendzie `MoveUnit` zgadza się z `movePath` weba. Kontrakt pilnuje nowy plik z 7 testami; 11 z 11 mutacji źródła je czerwieni. Front TS nie używa ścieżki ruchu, więc testu dekodera nie dodano (kryterium 4 = nie). Przy okazji potwierdzono dwie różnice portu wobec weba w regułach ruchu, poza samym zapisem (niżej, niepoprawiane).

## ZMIANY/COMMIT
Commit testów `8c17193f49943aec237f40ca9b90d7f0a3f3a55c` (gałąź claude-wip/d3-ruch-sciezka); raport w następnym commicie.
- nowy `rust-port/engine/tests/r3d_ruch_sciezka_kontrakt.rs`
- ten raport
Źródła silnika, mostu, okna, frontu i `gra/` bez zmian. `bridge_contract.rs` nie wymagał zmiany.

## WEB (pin 07d2fbd72, gra/src/main.ts)
- `startAnimatedMove` :31373-31424: start z `u.q, u.r`, `pathHexes` = `movePath` bez startu, cel ostatni. Wywołanie marszu :31541-31542.
- Brak animacji: brak punktów ruchu :31490-31493, przeszkoda :31512-31515, limit stosu :31518-31523.
- Koniec tury: `runPlannedMarchesAtPlayerEndTurn` :31684 i `applyMarchSegmentInstant` :31567, bez animacji.
- Wczytanie gry zeruje `anim`: :9696-9698.

## KRYTERIA
1. Zapis wykonanego ruchu: SPEŁNIONE. Testy `move_unit_przez_most_zapisuje_start_i_caly_wykonany_odcinek` (trasa z załamaniem wokół wody) i `odcinek_konczy_sie_na_wykonanym_heksie_a_seq_rosnie_z_kazdym_ruchem` (marsz przez 3 tury, seq 1, 2, 3, ostatni heks = pozycja z odpowiedzi mostu).
2. Ruch odrzucony, inne komendy, koniec tury: SPEŁNIONE.
   - Odrzucone: jednostka nieznana, obca, niezaznaczona, brak trasy, obce miasto. Zapis bez zmian, seq nie jest zużywany.
   - Przyjęte (`Ok`), ale bez ruchu: brak punktów ruchu i postój przed własną jednostką. Zapis bez zmian, jak w webie.
   - Inne komendy: GetState, GetFieldPower, GetTileYield, GetRenderLayers, SaveGame, AddPlayer, CancelPlannedMarch, SelectUnit, ClearSelection i dwa AdvanceTurn. Zapis bez zmian. Pozostałych komend (m.in. bitwy oblężniczej, FoundFirstCity, DeclareWar) test nie obejmuje.
   - LoadGame i CreateSession: zapis znika, numeracja rusza od 1. Odrzucone LoadGame nie rusza zapisu.
3. JSON po MoveUnit: SPEŁNIONE. Test porównuje pełny zestaw ścieżek kluczy odpowiedzi (lista `RESPONSE_KEYS`) oraz klucze koperty zdarzenia, a stan w zdarzeniu ma być równy stanowi w odpowiedzi. „Dotychczasowy" wynika z diffu e484a86a6..c634a196f: w bridge.rs doszedł tylko getter `last_player_move()`, a `PlayerMoveRecord` (playable.rs:1543-1544) nie ma `Serialize`.
4. Czy front używa ścieżki ruchu: NIE.
   - W `src-tauri/frontend-v2/src` nie ma żadnego wystąpienia `last_player_move`, `lastPlayerMove`, `movePath` ani `move_path`.
   - `move_unit` występuje tam tylko jako typ (controller/bridgeTypes.ts:65), w jego teście typów i w asercji, że panele go nie wysyłają (main.cameraFocus.test.mjs:290). `pathRoute` w dwóch fixture'ach to podgląd trasy (`null`), nie wykonany ruch.
   - Stary `src-tauri/frontend/main.js:657` wysyła `move_unit`, ale ścieżki nie czyta. Okno serwuje `frontend-v2/dist` (tauri.conf.json:16).
   - Jedyny odbiorca to okno 3D w Rust, w tym samym procesie: gpu3d/scene.rs:543-550, gpu3d/runtime.rs:356, gpu3d/move_anim.rs (`detect`).
5. Mutacje: SPEŁNIONE, tabela niżej.
6. Istniejące pokrycie, niepowielone:
   - p4_1h_move_q6.rs:626 i :645: zapis i koniec tury na poziomie `PlayableGame`, bez mostu. Reguły trasy, limit stosu i cel z wrogiem: ten sam plik.
   - bridge_contract.rs: kształt komend, koperta, warianty wyników. Zestawu pól po MoveUnit ani `last_player_move` nie sprawdzał.
   - src-tauri/src/gpu3d/move_anim.rs: ślizg żetonu w oknie.

## MUTACJE (uruchomione, źródło cofnięte z kopii pliku, `git status` czysty poza nowym testem)
| Mutacja | Czerwone testy kontraktu |
|---|---|
| M1 path z heksem startu | 3 |
| M2 seq bez wzrostu | 2 |
| M3 zapis przy ruchu odrzuconym | 1 |
| M4 path = tylko cel | 2 |
| M5 from = koniec odcinka | 2 |
| M6 path dopełniona celem rozkazu | 1 |
| M7 zapis przy `Ok` bez ruchu | 2 |
| M8 ClearSelection kasuje zapis | 1 |
| M9 koniec tury tworzy zapis | 4 |
| M10 wczytanie zostawia zapis | 1 |
| M11 nowe pole w JSON stanu | 1 |

## RÓŻNICE WOBEC WEBA (bez poprawki, źródła poza allowlistą)
Obie potwierdzone jednorazową sondą przez most; plik sondy usunięty.
1. Koniec tury nie kontynuuje marszu. Web przesuwa jednostkę bez animacji (:31684, :31567). W porcie po rozkazie na (5,0) i dwóch AdvanceTurn jednostka nadal stoi na (2,0), a plan marszu zostaje. Zgłoszone już w raporcie MARSZ-ANIM. Brak zapisu ścieżki jest tu zgodny z webem; brakuje samego ruchu. Test celowo nie utrwala pozycji po końcu tury.
2. Jednostka oblegająca miasto może odejść zwykłym `MoveUnit`. Web odrzuca taki rozkaz (`if (u.oblegaCityId)`, :31230). Port go wykonał (z (2,0) na (4,0)), utworzył zapis ścieżki i zostawił wpis `oblega_city_by_unit`. `playable_movement.rs` nie czyta tego pola. Kandydat na osobny temat silnikowy.

Różnica konstrukcyjna, bez skutku dla ścieżki: web przesuwa jednostkę po animacji, port od razu, a okno animuje na podstawie zapisu.

## TESTY
PRZED (baza adb7079f8): bridge_contract 34/34, p4_1h_move_q6 25/25.
PO:
- r3d_ruch_sciezka_kontrakt 13/13: 7 nowych i 6 testów z `bridge.rs`, dołączanych przez `#[path]` tak jak w bridge_contract.
- bridge_contract 34/34, p4_1h_move_q6 25/25.
- rustfmt --check nowego pliku: rc=0. git diff --cached --check: rc=0.
- clippy nowego testu z `-D warnings -A clippy::incompatible_msrv`: czysto.
- `node --test tests/bridge_contract.cjs`: CZERWONY, niezależnie od tematu. Pada na asercji `generate_handler![engine_command]`, bo lib.rs rejestruje dziś więcej komend. Skrypt kompiluje też `tests/bridge_contract.rs`, którego już nie ma w katalogu głównym. Nie jest dowodem w tym temacie.
- Testy src-tauri i frontendu: NIE URUCHAMIANO, bo te pliki się nie zmieniły.
CARGO_TARGET_DIR usunięty.

## BLOKADY
Brak.

## UWAGI
- Test JSON pilnuje całej odpowiedzi, więc każde nowe pole stanu widoczne na starcie gry (także z innych tematów D3) go zaczerwieni. Tego wymaga kryterium 3; świadoma zmiana kontraktu wymaga dopisania pola do `RESPONSE_KEYS`.
- Pola pomijane, gdy są puste, i niewystępujące w stanie startowym (np. plany marszu) nie są na tej liście.

RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
