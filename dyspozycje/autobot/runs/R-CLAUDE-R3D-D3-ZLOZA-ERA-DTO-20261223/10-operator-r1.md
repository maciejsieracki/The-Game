# OPERATOR r1: R-CLAUDE-R3D-D3-ZLOZA-ERA-DTO-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-ZLOZA-ERA-DTO-20261223
GOAL: DTO render_session ujawnia na mapie dokładnie te złoża, które web pokazuje patrzącemu graczowi w jego bieżącej epoce.

`hexState.zloze` w ramce jest teraz wynikiem webowego `visibleZloze`, liczonym w silniku. Kształt DTO się nie zmienił. Cztery uwagi wymagają przeczytania: hot-seat (U1), statyczna epoka w silniku (U2), panel kafla (U3) i to, że okno 3D w ogóle nie rysuje złóż (U4).

## Odpowiedzi z „NAJPIERW" (pin 07d2fbd72)

**Czyja epoka.** `overlayDepositEra` (main.ts:3096, start = 1) dostaje zawsze `player.era`. `player` to jeden obiekt fotela głównego, owner 0 (main.ts:13713, :13771). Decyduje epoka, nie pojedyncza technologia: `reconcilePlayerEraFromResearch` (main.ts:2521-2540) liczy ją z kompletu technologii epoki i cudu. Rejestr („wg technologii gracza") jest więc nieścisły.

**Kiedy web odświeża obraz.** Przypisanie epoki i `rebuildResourceOverlays()` następują:
- po ukończeniu cudu: :4337, :5273;
- po technologii z handlu: :12501;
- po nagrodzie z wioski: :31882;
- po badaniu na koniec tury: :39070;
- przy starcie gry lub presetu: :45446, :45715, :45963;
- po wczytaniu: przypisanie :46443, przebudowa :46140.

Zmiana fotela (`switchActiveHuman`, :13896) nie zmienia tej epoki. Port czyta epokę przy każdej ramce.

**Co widzi okno 3D portu.** Żadnego złoża, ani ukrytego, ani widocznego. Ścieżka: `SessionScene` (src-tauri/src/gpu3d/scene.rs) -> `RenderClient` -> `MapScene` -> `object_batches`. Rysowane są rzeki, granice, jednostki i miasta; nagłówek pliku odkłada dekoracje do osobnego tematu. `MapObjectsLayer` i `ExternalInputs` nie mają żadnego użycia w src-tauri ani w client/src. Przed zmianą ukryte złoże wyciekało tylko w DTO i w panelu kafla (hexInfoPanel.ts:130).

## Kryterium 1: reguła web -> port

| Przypadek | Web | Port |
|---|---|---|
| miedź, cyna: epoka >= 2; żelazo: >= 3 | deposit-era.ts:11-23; map-gen-params.json `metal_deposit_min_era` | mapgen/params.rs:1329-1363 |
| `zlozeMinEra` heksa wygrywa z tabelą | deposit-era.ts:12 | `deposit_min_era` -> render_frame.rs `snapshot_map_of` -> map_view.rs:379 `visible_zloze_of` |
| węgiel nigdy | deposit-era.ts:21 | params.rs `is_deposit_visible` |
| inne złoże (glina, sól, złoto): od epoki 1 | deposit-era.ts:15 | params.rs `zloze_min_era_for` |
| brak złoża lub `''` -> undefined | deposit-era.ts:26 | `visible_zloze` -> `None` |
| złoże w `nakladka` (ruda, glina, koń) | bez bramki epoki, main.ts:3212 | `nakladka` bez zmian |
| lama | inna reguła, wg cywilizacji: main.ts:3102-3110 | luka G3 renderera (`lama_deposit_visible`), nietknięta |

## ZMIANY/COMMIT

Commit kodu: 291c973a921c15b7a4c0451a43a791bdd00e3fd4 (gałąź lokalna claude-wip/d3-zloza-era). Raport jest w następnym commicie.

- `engine/src/domain/map_view.rs`: nowe `build_hex_dyn_for_era`, które woła istniejące `visible_zloze`. `build_hex_dyn` zostaje surowe, bo porównują je wektory webu.
- `engine/src/domain/render_frame.rs`: `viewer_hex_state(state, facts, viewer)`, używane przez `build_render_frame`.
- `view-model/src/map.rs` oraz `renderer/src/improvements/sync/{mod,input}.rs`: tylko komentarze. Luka G1 jest zamknięta u producenta, renderer nie ma własnej kopii reguły.
- Testy: `engine/tests/p4_364_render_frame.rs` (+2), nowy `client/tests/zloza_era_session.rs`.

## Pozostałe kryteria

2. **PRAWDA.** Jedna funkcja reguły: `visible_zloze` / `is_deposit_visible`.
3. **PRAWDA, z zastrzeżeniem U1 i U2.**
   - `zloza_metali_pojawiaja_sie_z_epoka_na_tej_samej_mapie`: mapa z generatora sesji, most, `MapObjectsInput`, nakładki renderera; `zloze_hidden` puste. Między epokami zmienia się tylko `zloze`, tylko na odsłanianych heksach. Generator nie kładzie węgla, więc test zamienia jedno złoże miedzi na węgiel w stanie silnika.
   - `dwaj_gracze_w_roznych_epokach_widza_rozne_zloza`: różne epoki fotelów są wstrzyknięte przez `OwnerEraFacts`, bo stan ich nie niesie.
4. **PRAWDA dla mapy i obliczeń; panel kafla: patrz U3.** Odbiorcy:
   - `terraces`, `covering_improvement`, `road_mask`: liczone z surowego modelu mapy, bez zmian (test porównuje całe heksy);
   - plony (`tile_yield_view.rs`): nie czytają `hexState`;
   - podświetlenie budowy (`improvement_build_state`): własne wejście, nietknięte (poz. 23);
   - zasady dostępu do zasobów: własne `BuildHex`, nietknięte;
   - renderer: czyta `zloze` tylko do nakładki złoża;
   - front: jedyny odczyt `hexState.zloze` to hexInfoPanel.ts:130.
5. **PRAWDA.** `MapViewDto` nie ma pola złoża, `GetState` usuwa `map.features` (bridge.rs:291). Pełny tekst zapisu gry zawiera złoża, tak jak zapis w webie.
6. **PRAWDA.** Mutacje i rozmiar niżej, drut bez zmian.

## TESTY

PRZED:
- engine: bridge_contract 34/34, p4_1b_map_view 12/12, p4_364_dto_bridge 5/5, p4_364_render_frame 48/48;
- nowy test client na niezmienionym kodzie: CZERWONY (w epoce 1 DTO niosło żelazo, cynę i miedź).

PO:
- engine: --lib 241/241, bridge_contract 34/34, p4_1b_map_view 12/12, p4_364_dto_bridge 5/5, p4_364_render_frame 50/50, p6_m02_deposit_river 7/7;
- client: wszystkie pliki zielone (7, 1, 33, 13, 40, 7);
- view-model: wszystkie zielone;
- renderer bez gpu: improvements_sync_r4, improvements_sync_g5, gpu_session_objects_cpu zielone (12, 11, 6);
- src-tauri --lib, filtr `compact` i `render_payload`: 4/4. Mapa 168x120: compact 315 719 B przy limicie 500 kB (full 5 072 696 B).

Mutacje (wszystkie cofnięte):

| Mutacja | client | engine |
|---|---|---|
| M1 surowe `zloze` | czerwony | 2 czerwone |
| M2 pominięte `zlozeMinEra` heksa | zielony | 2 czerwone |
| M3 zawsze epoka fotela 1 | zielony | 1 czerwony (dwaj gracze) |

Clippy `--all-targets -D warnings`: engine, view-model i renderer czyste. client czerwony na kodzie spoza zmiany: MSRV w engine/src/bridge.rs:34 (poz. 16) i nieużyty import w engine_bridge_renderer.rs:23.
Fmt: zmienione pliki czyste; zastany dryf w client/tests/advance_turn_cpu_snapshot.rs i empty_map_frame_rejection.rs, nietknięty.
`git diff --check`: czysto.

Nie uruchomiono: renderera z cechą gpu (w rendererze zmieniły się tylko komentarze), pełnego src-tauri --lib (render_payload bez zmian), testów frontu (front bez zmian).

## UWAGI

- **U1, hot-seat: odstępstwo od pinu, do potwierdzenia.** Web pokazuje każdemu fotelowi złoża wg epoki ownera 0. Kryterium 3 żąda epoki patrzącego, więc tak zrobiłem. Komentarz webu przy badaniach (main.ts, ok. :39005) nazywa jednoosobowe `player.era` ograniczeniem do osobnej rundy. Dziś różnicy nie widać, bo w silniku wszyscy mają epokę startu. Powrót do zachowania webu to podanie `HUMAN_OWNER_ID` zamiast `me` w `build_render_frame`; wtedy zdanie kryterium o dwóch graczach przestaje być prawdziwe.
- **U2, epoka w silniku jest statyczna.** `owner_era_facts` (turn_war_epoch.rs:118) daje każdemu epokę startu; to znana, opisana luka. W grze zaczętej w Kamieniu metale pozostaną więc ukryte przez całą partię, dopóki silnik nie zacznie awansować epok. Dlatego test zmienia epokę publicznym polem `params.epoch_id`, a nie turami. Gdy fakty epok się pojawią, ramka użyje ich bez zmian.
- **U3, panel kafla.** Tooltip webu pokazuje dla ukrytego złoża tekst „<nazwa> — ukryte (widoczne od epoki …)" (hexContextTooltip.ts:355, resource-access.ts:109). Panel portu tej podpowiedzi nigdy nie miał; pokazywał surowe id złoża, a teraz przy ukrytym nie pokazuje nic. Właściwy nośnik jest już opisany we froncie (`HexTooltipViewDto.resourceLabels`), a silnik ma `hex_hidden_deposit_hint`; brakuje producenta. To poza allowlistą, proponuję osobny temat.
- **U4, okno 3D.** Efekt na obrazie będzie widoczny dopiero po podłączeniu `MapObjectsLayer` do okna (D2). `zloze_hidden` ma wtedy zostać puste.
- **U5, stopka commita.** Użyłem `Co-Authored-By: Claude Opus 5.6`, zgodnie z ustawieniem sesji, zamiast `Claude` ze zlecenia.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator; decyzja U1 u orkiestratora
DEPLOY/PUSH: NIE WYKONANO
