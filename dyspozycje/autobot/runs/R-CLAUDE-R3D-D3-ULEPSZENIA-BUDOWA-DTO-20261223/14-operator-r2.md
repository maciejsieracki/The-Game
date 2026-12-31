# 14 OPERATOR, runda 2: R-CLAUDE-R3D-D3-ULEPSZENIA-BUDOWA-DTO-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-ULEPSZENIA-BUDOWA-DTO-20261223
GOAL: DTO render_session niesie dla każdego heksa „wycinka lasu w toku” z `PlayableGame::hex_clearing`, tak żeby 3D (D1) mogło narysować dokładnie to, co rysuje web. Nic ponad web.

## Do decyzji orkiestratora (przed integracją)
1. **Odstępstwo od allowlisty.** Dispatch wymaga pola na hex DTO i zarazem wyklucza `rust-port/renderer/src/**`. `renderer/src/session_map/mod.rs` buduje `HexDynDto` literałem, więc bez jednego wiersza `forest_clearing: false,` crate (i `src-tauri`) się nie kompiluje. Dodałem ten wiersz oraz po jednym wierszu w 8 plikach `rust-port/renderer/tests/`. Zachowanie renderera się nie zmienia. W D3-ZLOZA-ERA identyczny wiersz został dopuszczony przez orkiestratora, ale tamta zgoda dotyczyła tamtego tematu.
2. Jeśli ten wiersz nie może wejść, temat ma status DECISION_REQUIRED.

## ZMIANY
| Plik | Zmiana |
|---|---|
| `rust-port/view-model/src/map.rs` | `HexDynDto.forest_clearing: bool` (`forestClearing`); `serde(default)`, więc stare ramki czytają się jako `false` |
| `rust-port/engine/src/domain/render_frame.rs` | `mark_forest_clearing`: klucze `"q,r"` z `ImprovementTurnKeys` (czyli z `PlayableGame::hex_clearing` przez `session_render_frame`) ustawiają flagę pod indeksem `r*width+q`; usunięty wpis luki `hexState[] wycinka w toku` |
| `rust-port/engine/src/domain/map_view.rs` | `forest_clearing: false` (migawka mapy nie zna wycinek) |
| `src-tauri/src/render_payload.rs` | `HexPattern.forestClearing`, pomijane gdy `false`; heks z samą flagą nie jest domyślny; układ drutu bez zmian (`WIRE_FORMAT` 4) |
| `src-tauri/frontend-v2/src/rendering/renderPayload.ts` | `forestClearing: false` w heksie domyślnym; test dekodera i obie fikstury przegenerowane |
| testy silnika | nowy `tests/p6_wycinka_dto.rs` (grupy przez `generate.py`); `ramka_luki_straz.rs` i `p4_364_render_frame.rs` bez wpisu luki; `r3d_sejw_stan_3d.rs`: scenariusz zapisu dostał wycinkę w toku (komendą `BuildImprovement`) |
| testy view-model, `src-tauri/src/lib.rs` | lista kluczy, klucz addytywny, obieg kompaktowy z flagą |

Bez zasad gry, bez `gpu3d`, bez `gra/`.

## Web vs port: start i koniec wycinki (pin `07d2fbd72`, linie `gra/src/main.ts`)
| Ścieżka | Web | Port (`rust-port/engine/src/domain/`) | Zgodność |
|---|---|---|---|
| Start: klik gracza | 16651-16685 (`spawnClearingMesh` 16680) | `playable.rs` `commit_improvement_build` (3625, `hex_clearing.push` 3680) | TAK |
| Start: automat ulepszeń gracza | 40178-40196 | brak (żadna ścieżka produkcyjna automatu nie dopisuje do `hex_clearing`) | BRAK, kandydat D6 |
| Start: odczyt sejwu | 47310-47318, `syncClearingMeshesFromState` 16976-16983 | `playable.rs` 3386 (`hex_clearing_states`; zapis 3292) | TAK |
| AI cywilizacji | 42925 i dalej: las znika od razu, bez stanu | stanu nie tworzy | TAK (brak flagi) |
| Koniec: tick po turach | 38710-38755, `finalizeHexClearing` 17008-17017 | `tick_hex_clearing` 3776 (wywołanie 2853), `finalize_hex_clearing` 3912 | TAK |
| Koniec: cofnięcie w tej samej turze | 16558-16561 | `undo_improvement` 3591, usunięcie 3604 | TAK |
| Koniec: założenie miasta na heksie | 16172-16173 | `end_clearings_under_cities` 3932; `playable/first_city.rs` 138, `playable.rs` 2903 (po fazie AI) | TAK |
| Koniec: siatka „pod miastem nie ma lasu” | 16193-16207, wołana 16210 (odczyt/preset) i 38173 (granica tury) | tylko `end_clearings_under_cities` przy założeniu i po fazie AI, nie przy odczycie | CZĘŚCIOWO: stary zapis z wycinką pod miastem ma flagę do następnej tury (web usuwa ją przy odczycie) |
| Koniec: nowa gra / czyszczenie | 45171, 45442, 45697, 45931, 47310 | nowa sesja / odczyt podmienia cały `PlayableGame` | TAK |

`turnsLeft` nie zmienia obrazu (`spawnClearingMesh` 16958 dostaje sam klucz heksa). `HexClearingState.turnsLeft` czyta i zmienia tylko `game/improvement-tech.ts` (160-180); pozostałe `turnsLeft` w `gra/src` dotyczą badań i umów, więc panel go nie pokazuje. Pola nie dodałem i nie zgłaszam go jako kandydata.

## Mgła
Web chowa mesh wycinki tylko gdy heks nie jest ani widoczny, ani odkryty (`syncImprovementMeshFog` 3322-3328); odkryty i niewidoczny jest przyciemniony (`fogBrightnessForHex`). `refreshFog` woła to z mgłą (13496) i bez mgły z `ALL_KEYS` (13508); także po odtworzeniu kontekstu (16001). Filtr właściciela nie istnieje. DTO robi to samo co dla ulepszeń: flaga jest surowa (każdy fotel, także przed mgłą), a mgłę nakłada renderer z warstwy `fog`.

## Model dla D1 (nie rysowany w tym temacie)
**Sprostowanie do dispatchu:** `improvements.ts:359` (`case 'wyrab': return wyrab()`) to gałąź stylu klasycznego, w grze nieużywana. `GAME_MAP_RENDER_STYLE = 'roblox'` (`mapRenderStyle.ts:40`), więc `buildImprovement` wraca już w linii 344 do `buildRobloxImprovement`, a rysowany jest `buildWyrab()` z `render/ulepszenia-modele-p3a.ts:133-183` (rejestr `robloxImprovements.ts:403`). Port tego modelu już jest w rendererze: `renderer/src/models/improvements/p3a.rs:75` (`build_wyrab_into`), obrót w `roblox.rs:285`.

### Osadzenie
- `spawnClearingMesh` (`main.ts:16958-16974`): osobna grupa, warstwy `['wyrab']`, `buildImprovementVisual(layers, {}, ROAD_MASK_NONE)`, bez drogi i bez próbkowania reliefu.
- Pozycja: `axialToWorld(q, r, HEX_R)`, `HEX_R = 1.0` (`hexutil.ts:24`); `y = topYAt(q, r) + 0.01` (`improvementMeshPlacement` 16867-16875).
- Układ sektorowy (`improvements.ts:464-518`): model z `rotation.y = -0.35` (`ulepszenia-modele-p3a.ts:494`), wyśrodkowany w XZ po AABB, sektor „las” 240 stopni (linia 435), skala 0.30 (393), promień 0.72 (392); przesunięcie względem środka heksa około `(-0.624, 0, +0.360)`.
- Grupa jest niezależna od grupy ulepszeń heksa. Tartak na tym samym heksie ma ten sam sektor 240 stopni, więc modele się nakładają (tak jak w webie).
- Las na heksie nie jest chowany ani podmieniany w czasie wycinki (`spawnClearingMesh` nie woła `hideDecorAtHex`; uwaga o „przetrzebionym” wariancie w `lasy-modele.ts:72` to komentarz, nie kod).

### Części (jednostki modelu przed obrotem i skalą, spód na `y = 0`, przód `+x`)
Materiały: `MeshLambertMaterial`, `flatShading`, `castShadow`. 372 trójkąty.

| Część | Kształt i wymiary | Kolor | Pozycja i obrót |
|---|---|---|---|
| Pieńki, 3 szt. | walec 6-kątny: góra r, dół r*1.12, wys. h | `0x8a5a2e` | `(x, h/2, z)`: (-0.36, -0.20) r .075 h .10; (-0.10, -0.50) r .062 h .085; (-0.58, 0.16) r .058 h .075 |
| Przekroje pieńków | stożek 6-kątny r*0.95, wys. 0.014 | `0xe8b46b` | `y = h + 0.007`, nad każdym pieńkiem |
| Powalony pień (grupa) | pozycja (-0.16, 0.078, -0.35), `rotY 0.62` | | |
| - pień | walec 6: r 0.068 / 0.082, dł. 0.72 | `0x8a5a2e` | `rotZ π/2` |
| - odziomek | stożek 6: r 0.085, wys. 0.016 | `0xe8b46b` | x = -0.368, `rotZ π/2` |
| - kikut gałęzi | box .16 x .045 x .045 | `0x8a5a2e` | (0.18, 0.07, 0.02), `rotZ 0.5` |
| Kozioł (grupa) | pozycja (0.30, 0, 0.22), `rotY 0.55` | | |
| - nogi, 4 szt. | box .035 x .26 x .035 | `0x6b4423` | (±0.14, 0.125, ±0.055), `rotX +0.5` dla z>0, `-0.5` dla z<0 |
| - bal | walec 6: r 0.058, dł. 0.52 | `0xcd853f` | (0, 0.235, 0), `rotZ π/2` |
| - piła | box .014 x .17 x .05 | `0xd7dde2` | (0.07, 0.29, 0), `rotZ 0.08` |
| - uchwyt | box .11 x .028 x .028 | `0x6b4423` | (0.07, 0.385, 0) |
| Chrust (grupa) | pozycja (-0.30, 0, 0.50), `rotY -0.3` | `0x9a6a3a` | |
| - 4 gałęzie | .42x.030x.030; .38x.028x.028; .40x.028x.028; .32x.025x.025 | | (0, .018, .02) `rotY .28`; (.02, .042, -.02) `-.35`; (-.02, .068, .01) `.62`; (.02, .092, .01) `.1` |
| Pieniek roboczy | walec 6: r .072 / .080, wys. .13 | `0x8a5a2e` | (0.54, 0.065, -0.22) |
| Siekiera: trzonek | box .02 x .18 x .02 | `0x6b4423` | (0.58, 0.21, -0.18), rot (0.25, 0, -0.5) |
| Siekiera: ostrze | box .055 x .055 x .016 | `0xd7dde2` | (0.525, 0.155, -0.215), `rotX 0.25` |
| Szczapy, 2 szt. | box .055x.045x.14; .05x.04x.13 | `0xcd853f` | (0.40, .0225, -0.02) `rotY 0.4`; (0.48, 0.02, 0.06) `rotY -0.25` |

## KRYTERIA
| # | Kryterium | Wynik |
|---|---|---|
| 1 | Pole na hex DTO (pełny i kompaktowy) z `hex_clearing` przez `session_render_frame`; inaczej false/brak | PRAWDA |
| 2 | Test przez komendy: start, kolejna tura, koniec po 3 turach, cofnięcie, miasto na heksie, zapis/odczyt; czerwony po odłączeniu źródła | PRAWDA, z uwagami niżej |
| 3 | Wpis luki usunięty | PRAWDA |
| 4 | Ładunek kompaktowy poniżej 500 000 B | PRAWDA: największy 459 000 B (Kontynenty 99 dense wizard late SYNTHETIC) |
| 5 | Tabela web vs port | PRAWDA |
| 6 | Bramki | PRAWDA (tabela TESTY) |

Uwagi do kryterium 2:
- Dane pinu dają `wyrab` **1 turę** (`terrain-improvements.json`, `tury: 1`), nie 3. Tekst w webie (`main.ts:16683`, „przez 3 tury”) jest nieaktualny. Przypadek 3 tur to zapis z gry z podmienionym `turnsLeft: 3` (jak syntetyczny wektor weba), wczytany przez `load_json`; flaga stoi po turze 1 i 2, znika po 3.
- Test miasta: terytorium przed pierwszym miastem daje fort dołożony do stanu; wycinka i założenie to komendy (`build_improvement`, `found_first_city`).
- Żaden test nie wpisuje wartości do ramki.
- Mutacja: `mark_forest_clearing` z pustym zbiorem daje 5/5 testów `p6_wycinka_dto` czerwonych.

## TESTY (cargo +1.100.1)
| Bramka | Wynik |
|---|---|
| silnik, cały crate `cargo test --no-fail-fast` | 5901 zielonych, 2 czerwone, 8 pominiętych. Czerwone to nieaktualne oczekiwania testów (`p4_364_render_frame::h_jawne_luki_ramki`, `r3d_sejw_stan_3d`: liść `forestClearing` bez pokrycia); po poprawce testów ponowione tylko te dwa cele: 81/81 i 42/42. Kod produkcyjny nie zmienił się po pełnym przebiegu; całego crate'a drugi raz nie uruchamiałem |
| view-model | 162/162 |
| renderer | 854 zielone, 0 czerwonych, 2 pominięte |
| client | 329/329 |
| `src-tauri --lib` | pierwszy przebieg 89/1 (asercja słownika w `render_payload`); po poprawce cały: 90/0, 13 pominiętych |
| `src-tauri --lib --features gpu3d` | pełny przebieg 385/1 (ta sama asercja), 24 pominięte; po poprawce tylko filtr `render_payload`: 8/0, 13 pominiętych |
| `payload_limit -- --ignored` | 13/13 |
| clippy `-D warnings` | engine, view-model, renderer, src-tauri, src-tauri gpu3d: zielone; client: **nie sprawdzone** |
| fmt `--check` (5 crate'ów), `git diff --check`, `generate.py --check` | zielone |
| front `node --test` (całość) | pierwszy przebieg 820/1/5 pominiętych (indeks słownika w teście dekodera); po poprawce cały zestaw kod 0 |
| `tsc --noEmit`, `npm run check` | zielone |
| `node tools/bramki-przed-push.mjs --base 19fb18e793` | kod 0, 9/9 szybkich bramek zielonych; bramki „długie” i „tylko CI” skrypt oznacza jako nieuruchomione (długie pokryte wyżej poza `bridge-contract-cjs` i clippy klienta) |

Stanu testów przed zmianą nie mierzyłem osobno. `tests/bridge_contract.cjs` (sonda Tauri) i CI nie były uruchamiane. Aplikacji natywnej nie uruchamiałem. `.target` i `node_modules` usunięte.

## KANDYDACI NA OSOBNE TEMATY
1. D1: rysowanie wycinki z `hexState[].forestClearing` (model już jest; dziś pominięte jawnie, `renderer/src/improvements/sync/mod.rs:61`).
2. D6: automat ulepszeń gracza nie startuje wycinki w porcie (web 40178-40196).
3. D6: siatka „pod miastem nie ma lasu” przy odczycie zapisu (web 16193-16210).
4. Web: nieaktualny komunikat „+20 Pracy/turę przez 3 tury” (`main.ts:16683`) wobec danych 50 drewna w 1 turze.

ZMIANY/COMMIT: a3c459a23ac7e5f358f6b782fd43406aaf17feb2 (kod i testy) na `claude-wip/d3-wycinka`; ten raport w osobnym commicie.
BLOKADY: brak techniczna; do akceptacji wiersz poza allowlistą (punkt 1 na górze).
RUNDY: 2/10
NASTĘPNY KROK: Evaluator.
DEPLOY/PUSH: NIE WYKONANO
