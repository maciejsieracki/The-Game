# FINAL CONTROL r1: R-CLAUDE-R3D-D3-ZLOZA-ERA-DTO-20261223

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-ZLOZA-ERA-DTO-20261223
GOAL: DTO render_session ujawnia na mapie dokładnie te złoża, które web pokazuje patrzącemu graczowi w jego bieżącej epoce.

Reguła widoczności na mapie jest poprawna i dobrze pokryta testami. Niespełnione jest kryterium 4: panel kafla stracił informację o ukrytym złożu, którą web graczowi daje. Pozostałe pięć kryteriów jest spełnionych.

## Zarzuty

Nie zgłoszono żadnych, więc nie ma orzeczeń NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA. Ustalenie niżej pochodzi z własnego pomiaru kryteriów.

## Baza i zakres

- Merge-base z commitem dispatchu: df84b7ea8, jego rodzic to baza 3ee3b5434. Zgodne.
- Zmienione pliki (od dispatchu): map_view.rs, render_frame.rs, view-model/src/map.rs, renderer/src/improvements/sync/{mod,input}.rs (tylko komentarze), testy engine i client, raport operatora. Wszystkie w allowliście. `gra/` nietknięte.
- `git diff --check` 3ee3b5434..HEAD: kod 0.

## Kryteria końca (stan 95251404434b46518327a974ed531ffb4f992ee7)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1. Tabela reguły web -> port z liniami | `git show 07d2fbd72:gra/src/map/deposit-era.ts` i main.ts:3096, :3213, :3241 oraz przypisania `overlayDepositEra`, porównane z mapgen/params.rs:1329-1369. Tabela jest w raporcie operatora i zgadza się: metale, `zlozeMinEra` heksa, węgiel, brak złoża, lama jako osobna reguła | spełnione |
| K2. Jedna funkcja reguły w silniku, bez kopii w rendererze | odczyt diffu: `visible_zloze_of` tylko przekłada pola i woła `visible_zloze` -> `is_deposit_visible`; w rendererze zmienione same komentarze | spełnione |
| K3. Test silnik -> DTO -> renderer; ukryte, potem widoczne; węgiel nigdy; sąsiedzi bez zmian; dwaj gracze różnie | `cargo test` client: zloza_era_session 7/7; p4_364_render_frame 50/50. `zloze_hidden` w teście jest puste. Zastrzeżenie: epoki dwóch graczy są podane przez `OwnerEraFacts` do publicznej `viewer_hex_state`, bo stan nie niesie epok per gracz; pełna ramka tej różnicy dziś nie pokaże | spełnione z zastrzeżeniem |
| K4. Inni odbiorcy `zloze` (podświetlenie, plony, tooltip, front) nie tracą danych, które web im daje | `grep` odbiorców: podświetlenie, plony i zasady dostępu czytają surowy model, bez zmian. Panel kafla czyta hexInfoPanel.ts:130 `hexState.zloze`. Uruchomienie `renderHexInfoPanel` na fixturze: `zelazo` -> wiersz „zelazo"; `null` (nowa wartość dla ukrytego) -> brak wiersza. Web dla tego samego heksa: „Żelazo — ukryte (widoczne od epoki Żelazo)" (resource-access.ts:109-117, hexContextTooltip.ts:355) | **niespełnione** (panel kafla) |
| K5. Brak wycieku innym polem mapy | `grep` pól złoża w DTO: `MapViewDto` nie ma złoża. `nakladka` niesie rudę, glinę i konie, ale web też pokazuje je bez bramki epoki (main.ts:3212) | spełnione |
| K6a. Test czerwienieje po mutacji | Surowe `zloze`: client 1 czerwony, engine 2 czerwone. Pominięte `zlozeMinEra`: engine 2 czerwone. Zawsze epoka fotela 1: engine 1 czerwony. Mutacje cofnięte | spełnione |
| K6b. Rozmiar DTO w limicie | `cargo test --lib` w src-tauri 22/22; mapa 168x120: compact 315 719 B przy limicie 500 000 B (lib.rs:594) | spełnione |
| K6c. bridge_contract zielony, drut najwyżej addytywny | bridge_contract 34/34; kształt DTO bez zmian | spełnione |

Kryteria niemierzalne: brak.

## Ustalenia do naprawy

1. Panel kafla traci ukryte złoże (K4). Miejsce: rust-port/engine/src/domain/render_frame.rs `viewer_hex_state` oraz src-tauri/frontend-v2/src/ui/hexInfoPanel.ts:130.
   - Skutek: gracz w Kamieniu klika heks z żelazem. Web podaje nazwę i epokę odsłonięcia, port przed zmianą podawał surowe „zelazo", po zmianie nie podaje nic. Epoka w silniku jest dziś stała, więc trwa to całą partię.
   - Operator opisał to jako U3, ale oznaczył kryterium jako PRAWDA „dla mapy i obliczeń". Kryterium wymienia tooltip i front wprost.
   - Poprawka: addytywne pole w `HexDynDto` z podpowiedzią dla złoża ukrytego, wyliczone w silniku tą samą regułą i epoką patrzącego (treść jak web `hexHiddenDepositHint`; silnik ma `hex_hidden_deposit_hint`, active_access.rs:117). Do tego kodowanie compact i dekoder frontu, wiersz w panelu oraz test. `zloze` zostaje przefiltrowane, a renderer nie używa nowego pola. Limit 500 000 B obowiązuje.
   - Allowlista: hexInfoPanel.ts i jego test są poza nią. Orkiestrator musi ją rozszerzyć albo jawnie wyjąć panel z K4 i przenieść go do osobnego tematu. Bez jednego z tych kroków K4 pozostaje niespełnione.

## Uwagi bez poprawki

- Hot-seat: web zawsze bierze `player.era` fotela głównego (main.ts:13713), port epokę patrzącego fotela. Tak nakazuje K3. Dziś obie drogi dają ten sam wynik.
- Epoka w silniku jest statyczna (`owner_era_facts`, turn_war_epoch.rs:118). Metale odsłonią się w trakcie partii dopiero, gdy silnik zacznie awansować epoki. Poza tematem.
- Okna 3D nie sprawdzano na obrazie. Teza operatora, że okno nie rysuje dziś złóż, nie była tu osobno weryfikowana.

## ZMIANY/COMMIT

Brak zmian FC. Oceniono 291c973a9 (kod) i 952514044 (raport operatora).

## TESTY

- engine: bridge_contract 34/34, p4_1b_map_view 12/12, p4_364_dto_bridge 5/5, p4_364_render_frame 50/50.
- client: 6 z 6 plików testów zielone (dwa przebiegi, bo pierwszy uciął limit czasu). view-model: wszystkie zielone.
- renderer bez gpu: improvements_sync_r4 12/12, improvements_sync_g5 11/11, gpu_session_objects_cpu 6/6.
- src-tauri --lib: 22/22. Front: hexInfoPanel.test.mjs 12/12 (atrapa DTO, nie obejmuje złoża ukrytego).
- clippy `--all-targets -D warnings`: engine, view-model, renderer czyste. client czerwony na plikach spoza zmiany: engine/src/bridge.rs:34 (MSRV) i engine_bridge_renderer.rs:23 (nieużyty import).
- fmt: zmienione pliki czyste; dryf w dwóch testach client spoza zmiany.
- Nie uruchomiono: renderera z cechą gpu (zmienione tylko komentarze), pełnego zestawu engine i frontu.

BLOKADY: brak technicznych; poprawka panelu wymaga rozszerzenia allowlisty przez orkiestratora
RUNDY: 1/5
NASTĘPNY KROK: orkiestrator rozstrzyga allowlistę dla ustalenia 1, potem Operator r2, Evaluator, Final Control
DEPLOY/PUSH: NIE WYKONANO
