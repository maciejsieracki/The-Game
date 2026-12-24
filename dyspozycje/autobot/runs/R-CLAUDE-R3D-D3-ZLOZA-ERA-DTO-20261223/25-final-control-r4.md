# FINAL CONTROL r4: R-CLAUDE-R3D-D3-ZLOZA-ERA-DTO-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-ZLOZA-ERA-DTO-20261223
GOAL: gałąź tematu połączona ze świeżym wip kompiluje się i ma zielone testy w całości; DTO render_session ujawnia złoża według epoki fotela głównego, jak web.

Zarzut 1 jest naprawiony, a wszystkie mierzalne kryteria są spełnione. Uwagi nie wymagają poprawki przed integracją (`defenseNeeded=false`).

## Orzeczenie o zarzutach

1. **NAPRAW, wykonane w 27e6a25ee; nic nie zostaje do zrobienia.** Zarzut był prawdziwy: po usunięciu wiersza 207 z `rust-port/renderer/tests/view_frame_decor.rs` wraca `error[E0063]: missing field zloze_ukryte in initializer of HexDynDto`, `tests/view_frame_decor.rs:194:18`. Z tym wierszem renderer ma 839 zielonych bez gpu i 962 z gpu, zero czerwonych, czyli tyle, ile podaje odpowiedź.

## Stan i zakres

- Oceniany commit: d29a1a8d32bb6704b967ce75006d4167d406f3ae.
- W trakcie kontroli wip przesunął się z 7f1d495c7 na 9db7ad485023683e70de974ec19df9164c39024a. Merge-base z nim to 7f1d495c7.
- `git merge-tree --write-tree` z 9db7ad485: kod 0, bez konfliktów, drzewo f5c7b0a55a8421894f6d1fefc2560f4efe27e7b8. Różni się od ocenianego tylko plikiem `dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md`, więc wyniki bramek opisują też stan po scaleniu z tym wip.
- Zmiany rundy poza scaleniami z wip: `view_frame_objects.rs` (1 wiersz), `view_frame_decor.rs` (1 wiersz), test w `src-tauri/src/gpu3d/scene.rs`, dispatch i raporty. Kod produkcyjny rund 1-3 bez zmian w tej rundzie.
- Diff całego tematu względem wip mieści się w allowliście z dopiskami. Wyjątkiem jest `src-tauri/src/gpu3d/scene.rs` (część pierwsza wyłącza `gpu3d/**`): zmieniono tam tylko test, który scalenie zaczerwieniło, na co pozwala kryterium 3 rundy 4. `gra/` i `mapgen/**` bez zmian.

## Kryteria rundy 4

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Pole w `view_frame_objects.rs` i w każdym literale `HexDynDto` | Kompilacja testów renderer (bez gpu i z gpu), view-model, client i src-tauri (bez gpu3d i z gpu3d) oraz czterech testów engine: bez błędów. W `view_frame_objects.rs` pole stoi po `zloze: None,` | spełnione |
| 2. PRZED błąd, PO zielone | Usunięty wiersz 207 w `view_frame_decor.rs`: E0063 (194:18). Z wierszem 839 / 962 zielonych. Błędu w `view_frame_objects.rs` na bazie rundy nie powtarzałem; to ten sam brak pola | spełnione |
| 3. Diff rundy | `git show --stat --cc` każdego commita 2bc54a471..HEAD: jak w sekcji Stan i zakres | spełnione |
| 4. `r3d_sejw_stan_3d` | `cargo test --test r3d_sejw_stan_3d`: 33/33; plik identyczny z wip | spełnione |
| 5. merge-tree z najnowszym wip | 9db7ad485: kod 0, bez konfliktów | spełnione |

## Kryteria części pierwszej z korektą rundy 3

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Reguła web -> port | Porównane z pinem `git show 07d2fbd72:...`; tabela niżej | spełnione |
| 2. Regułę liczy silnik jedną funkcją | `git grep`: `build_hex_dyn_for_era` woła `visible_zloze` i `is_deposit_visible` z `mapgen::params`; renderer nie ma kopii reguły, czyta gotowe `zloze` | spełnione |
| 3. Test silnik -> DTO -> renderer, ta sama mapa, zmiana epoki | `client/tests/zloza_era_session.rs` zielony: miedź, cyna i żelazo ukryte, potem widoczne; węgiel nigdy; inne pola heksów bez zmian; `zloze_hidden` w teście puste | spełnione |
| 3 (korekta). Każdy patrzący widzi to samo, wg fotela głównego | `oba_fotele_widza_zloza_wedlug_epoki_fotela_glownego` i `zloza_gdy_fotel_glowny_odpadl_albo_go_nie_ma` zielone; fotel główny = `HUMAN_OWNER_ID` | spełnione |
| 4. Inni odbiorcy `zloze` nie tracą danych | `git grep zloze`: podświetlenie budowy czyta surowe złoże ze stanu (`render_frame.rs:1520`), panel kafla dostaje `zlozeUkryte` zamiast pustego wiersza, nakładki renderera biorą wartość widoczną | spełnione |
| 5. Brak wycieku innym polem mapy | `zlozeUkryte` zdradza typ złoża, ale web pokazuje ten sam tekst (`hexContextTooltip.ts:355`). `nakladka` pochodzi z `terrain_labels` i ma tylko wartości `brak` albo `las` | spełnione |
| 6a. Test czerwienieje po mutacji | Surowe `zloze` w `build_hex_dyn_for_era`: 4 czerwone w engine, 1 w client. Epoka patrzącego zamiast fotela głównego: 2 czerwone w engine. Mutacje cofnięte | spełnione |
| 6b. Rozmiar DTO w limicie | `cargo test --lib render_payload_fog -- --nocapture`: start 350 756 B, najgorszy objęty limitem przypadek 494 005 B przy limicie 500 000 B | spełnione |
| 6c. `bridge_contract` zielony, drut addytywny | 57/57; `json_keys.rs`: brak klucza `zlozeUkryte` czyta się jako `None` | spełnione |
| R3. Wiersz podpowiedzi w panelu | `hexInfoPanel.test.mjs` zielony: tekst z silnika, pod pełną mgłą nic, widoczne złoże ma pierwszeństwo | spełnione |
| R3. Lama | Web pomija podpowiedź na `ZlozeLamy` bez cywilizacji andyjskiej (`hexContextTooltip.ts:349`). W porcie ramka sesji nie może mieć tej nakładki (`terrain_labels`, `render_frame.rs:386-393`), więc rozjazd dziś nie występuje | spełnione |

### Reguła web -> port

| Reguła | Web (pin 07d2fbd72) | Port |
|---|---|---|
| Epoka sterująca | `overlayDepositEra = player.era` (`main.ts:5273`, `:39070` i inne); podpowiedź `:6815`; `player` to fotel główny (`:13713`, `:13771`) | `hex_state_of`, `HUMAN_OWNER_ID` |
| Metale | `deposit-era.ts:11-23` | `mapgen/params.rs:1329-1363` |
| `zlozeMinEra` z heksa wygrywa z tabelą | `deposit-era.ts:12` | `params.rs:1342` |
| Węgiel nigdy | `deposit-era.ts:21` | `params.rs:1359` |
| Brak złoża | `deposit-era.ts:26` | `params.rs:1367` |
| Podpowiedź o ukrytym | `resource-access.ts:109-117` | `hidden_deposit_hint`, `map_view.rs` |

Nie zmierzono:
- Opis wymagany w raportach Operatora (odpowiedź „NAJPIERW”, lista odbiorców, nazwanie zmian w raporcie): zlecenie zabrania czytać katalog raportów. Treść merytoryczną sprawdziłem samodzielnie w kodzie.
- Obraz w oknie natywnym: zakaz uruchamiania aplikacji Tauri. Ścieżkę do nakładek renderera pokrywają testy.
- Zmiana epoki turami silnika: stan silnika nie awansuje epoki w turach. Kryterium dopuszcza publiczne API stanu i tego używa test.

## ZMIANY/COMMIT

Brak zmian kodu i commitów ze strony Final Control. Ten raport jest nieśledzony w worktree tematu.

## TESTY

| Bramka | Zielone | Czerwone | Pominięte (pomiary na żądanie) |
|---|---|---|---|
| renderer bez gpu | 839 | 0 | 2 |
| renderer z gpu | 962 | 0 | 3 |
| engine: p4_364 72, p4_1b 12, bridge_contract 57, r3d_sejw 33 | 174 | 0 | 0 |
| view-model | 136 | 0 | 0 |
| client | 266 | 0 | 0 |
| src-tauri --lib | 44 | 0 | 0 |
| src-tauri --features gpu3d --lib | 201 | 0 | 4 |
| front, wszystkie `*.test.mjs` | 503 | 0 | 1 |

- `tsc` i `npm run check` czyste.
- fmt czysty dla engine, view-model, client, renderer i src-tauri.
- clippy `-D warnings` czysty dla renderera (gpu) i src-tauri (gpu3d). Engine (lib i `p4_364_render_frame`) bez ostrzeżeń. Test client `zloza_era_session` daje jedno ostrzeżenie MSRV z `engine/src/bridge.rs:35`, pliku spoza tematu. Clippy dla view-model nie uruchomiono.
- `git diff --check` rundy (2bc54a471..HEAD) czysty. Dla całego tematu jest jedno trafienie: spacja na końcu wiersza w raporcie `14-operator-r2.md:86`.

## UWAGI (bez poprawki przed integracją)

1. `map_object_rules` w `src-tauri/src/gpu3d/scene.rs:238-283` nadal liczy `zloze_hidden` z epoki patrzącego, a ramka z epoki fotela głównego. Dziś bez skutku, bo stan nie niesie różnych epok. Po D3-30 okno może ukryć złoże, które web pokazuje. Osobna pozycja: usunąć to liczenie w oknie.
2. Temat powiększa odpowiedź: start 329 652 -> 350 756 B (+6,4%), wyspy 566 300 -> 616 129 B (+8,8%). Wyspy przekraczały 500 000 B już przed tematem i test nie nakłada na nie tego limitu. Do uwzględnienia w D3-24. W najgorszym przypadku objętym limitem zostaje 5 995 B zapasu.
3. Stopki sześciu commitów rundy (dde6654a5, 11ba87d4c, 27e6a25ee, 09fe96810, 7beae7150, d29a1a8d3) zawierają nazwę modelu, a dispatch rundy 4 mówi „bez nazwy modelu”. Nie wpływa to na kod; decyzja orkiestratora przed publikacją.
4. Każdy nowy literał `HexDynDto` w wip znów zepsuje kompilację bez konfliktu w Git. Jeśli przed integracją wip zmieni coś poza `dyspozycje/`, trzeba ponownie skompilować testy renderera.

BLOKADY: brak
RUNDY: 4/5
NASTĘPNY KROK: integracja przez orkiestratora
DEPLOY/PUSH: NIE WYKONANO
