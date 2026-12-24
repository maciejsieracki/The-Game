# Operator, runda 1/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-WZGORZE-TABLICZKA-20261224 (poz. 37, 46, 38)
GOAL: Wzgórza z tarasami oraz tabliczki jednostek wyglądają w porcie tak jak w webie, a sceny web_compare podają obu stronom ten sam stan mapy.

## Wynik w skrócie

- Poz. 37 i 46 to jeden błąd, w wejściu testu. Port był zgodny z webem i `src/terrain` nie został zmieniony.
- Poz. 38 to błąd portu: tabliczka była rysowana bez światła sceny. Poprawione w `src/gpu/plates.rs`.
- Doszły dwie sceny na końcu listy, `terraces` i `unit_plates` (razem 56), oraz stała kontrola liczby trójkątów terenu w każdej scenie.

## Stan PRZED

### (a) Garb na heksie z tarasami (web, pin 07d2fbd72)

- Generacja: `buildScene` nie stawia garbu, gdy `improvementKeysForHex(hex)` zawiera `tarasy` (`gra/src/render/scene.ts:2469-2470`).
- Budowa w trakcie gry: `syncImprovementDecorForHex` woła `hideDecorAtHex` (`gra/src/main.ts:16883-16886`).
- W obu przypadkach `spawnImprovementMesh` rysuje tarasy razem z ich własnym wzgórzem, wariant W0 albo W3 (`main.ts:17085-17090`).
- Port robi to samo: `src/terrain/mod.rs:574`, `src/view/decor_hide.rs`, `src/improvements/sync/build.rs` (`build_improvement_group`).
- Błąd: `game_map_json` w `tests/gpu_web_compare.rs` zapisywał pole `terasy`, którego nie ma nigdzie w `gra/src`, a nie zapisywał warstwy `tarasy` w `ulepszenia`. Web rysował więc garb tam, gdzie port słusznie go nie miał.

### (b) Poz. 37

To ten sam przypadek. Mapa bazowa ma tarasy na 3,2, 5,3 i 2,7; heks 5,3 to bryła przy lewej krawędzi `general_ring_far`.

| scena | web PRZED | web PO | port PRZED i PO |
|---|---|---|---|
| bazowa (`terrain`), `general_ring_far` | 22 822 | 22 498 | 22 498 |
| `large` (567 heksów z tarasami) | 1 056 826 | 999 342 | 999 342 |

Różnice PRZED: 324 i 57 484, zgodne z dispatchem.

### (c) Tabliczka

W webie każda część (tło, paski, kreska, ramka mocy, cyfry) to `makeFlatMaterial` (`gra/src/render/unitStatPlate.ts:379-393`): czarny `MeshStandardMaterial` z kolorem w `emissive`, więc światła dodają odblask czarnego dielektryka. Port używał `Shading::Unlit` dla wszystkiego poza medalionem i odznakami.

sRGB w jednym pikselu każdej części, scena `unit_plates`, medium:

| część | web | port PRZED | port PO |
|---|---|---|---|
| tło, puste koryto | 18,22,18 | 7,11,9 | 18,22,19 |
| tło ramki mocy | 17,27,30 | 5,15,22 | 17,27,31 |
| pasek ruchu | 98,169,233 | 96,168,232 | 98,169,233 |
| pasek HP, czerwony | 213,77,63 | 212,75,60 | 213,77,63 |
| złota kreska | 213,176,92 | 212,175,90 | 213,176,92 |

Największa różnica kanału spadła z 12 do 1, tak samo w high.

## ZMIANY/COMMIT

Commit `9bf0d472d3c3aa6d6669e08c303bec82f40c2470`, gałąź lokalna `claude-wip/d1-wzgorze-tabliczka`. Wszystkie pliki z allowlisty:

- `src/gpu/plates.rs`: każda część tabliczki ma `Shading::EmissiveMap`.
- `tests/gpu_web_compare.rs`: tarasy idą do weba jako warstwa `tarasy`; `terrainTriangles` w `scene.json`; ROI bez tarasów spoza kadru sceny.
- `tests/gpu_web_compare/models.rs`: sceny `terraces` i `unit_plates`; usunięte wyłączanie tarasów po obu stronach w czterech scenach z D1-4+33+34+35.
- `tests/gpu_sprites.rs`: test liczbowy światła na tabliczce.
- `tools/web_compare/entry.ts`: tarasy z ich wzgórzem i `hideDecorAtHex` jak w `main.ts`; kontrola trójkątów.
- `tools/web_compare/run.sh`, `README.md`, `.github/workflows/rust-renderer.yml`: listy, liczby i opisy.

Progi i kamery istniejących scen bez zmian.

## KRYTERIA KOŃCA

**1. Przyczyna i liczba trójkątów: spełnione.** Liczba trójkątów jest równa we wszystkich 56 scenach w obu jakościach. Cofnięcie warunku w `terrain/mod.rs:574` daje błąd w `terrain`, `large`, `general_ring_far` i `terraces`.

**2. Dowód obrazowy tarasów: spełnione, z jedną luką.** Scena `terraces`: tarasy w mapie od początku (15,9 i 17,9), tarasy zbudowane po scenie (16,8), gołe wzgórza (16,9 i 15,8). Wartości to MAE / SSIM, medium i high:

| ROI | wynik | garb zostaje pod tarasami | brak obiektu |
|---|---|---|---|
| terraces@15,9 | 0.12 / 0.9957; 0.93 / 0.9835 | FAIL 0.6728; 0.6926 | FAIL 0.4836; 0.4929 |
| terraces@16,8 | 0.14 / 0.9952; 1.15 / 0.9797 | FAIL 0.6801; 0.7009 | FAIL 0.5095; 0.5242 |
| terraces@17,9 | 0.13 / 0.9941; 1.08 / 0.9797 | **przechodzi** | FAIL 0.5148; 0.5223 |
| hill@16,9 | 0.09 / 0.9951; 0.66 / 0.9840 | nie dotyczy | FAIL 0.5111; 0.5220 |
| hill@15,8 | 0.11 / 0.9960; 0.76 / 0.9889 | nie dotyczy | FAIL 0.6271; 0.6420 |

Luka: pod 17,9 wzgórze W0 jest większe i całkowicie zasłania garb. Sprawdziłem też 17,8 (również W0) z tym samym wynikiem. Garb pochodzący z mapy łapie tam liczba trójkątów.

**3. Tabliczka: spełnione.** ROI `power@` obejmuje ramkę i tło pola mocy, `trough@` połowę tabliczki z pustym paskiem, `plate@` całą tabliczkę. MAE medium (PRZED = `WEB_COMPARE_UNLIT_PLATES=1`):

| ROI | PRZED | PO |
|---|---|---|
| power@12,11 | 9.05 FAIL | 0.01 |
| power@13,11 | 9.32 FAIL | 0.29 |
| trough@13,11 | 8.69 FAIL | 0.38 |
| trough@13,10 | 7.98 | 0.88 |
| plate@ (4 sztuki) | 4.82-7.47 | 0.32-0.51 |

W high nieoświetlona tabliczka nie przechodzi w 4 ROI (oba `power@`, oba `trough@`). ROI `plate@` same tego nie łapią, bo jasne paski rozcieńczają różnicę.
Test `every_part_carries_the_light_of_the_scene` liczy światło ze wzoru three (0 → 13 poziomów). Po przywróceniu starego `plates.rs` czerwienieje on i `hp_bar_colour_and_length_on_gpu`.

**4. Zmienione klatki: spełnione, wyjątki niżej.** Zmieniło się 25 z 54 starych scen w każdej jakości; 29 pozostałych jest identycznych bajtowo (web i port). W kolumnie „co” podana jest strona, której klatka się zmieniła. MAE i SSIM z maską:

| scena | co | medium MAE | medium SSIM | high MAE | high SSIM |
|---|---|---|---|---|---|
| terrain, clouds | web | 0.2809 → 0.2095 | 0.99422 → 0.99547 | 0.7799 → 0.7116 | 0.98625 → 0.98756 |
| clouds_low | web | 0.2056 → 0.1341 | 0.99538 → 0.99662 | 0.1234 → 0.0515 | 0.99780 → 0.99906 |
| clouds_medium | web | 0.2809 → 0.2095 | 0.99422 → 0.99547 | 0.1370 → 0.0650 | 0.99801 → 0.99927 |
| fog | web | 0.2561 → 0.1844 | 0.99539 → 0.99664 | 0.6380 → 0.5694 | 0.98979 → 0.99110 |
| fog_edge | web | 0.2995 → 0.0687 | 0.99170 → 0.99609 | 0.5402 → 0.3127 | 0.98863 → 0.99287 |
| large | web | 0.7959 → 0.4204 | 0.98151 → 0.99143 | 2.2445 → 1.9270 | 0.96336 → 0.97396 |
| city_okolica | web | 0.2905 → 0.2067 | 0.98985 → 0.99145 | 0.7477 → 0.6643 | 0.98472 → 0.98622 |
| worker_fields | web | 0.1448 → 0.1272 | 0.99083 → 0.99128 | 0.5601 → 0.5420 | 0.98756 → 0.98800 |
| trade_routes | web | 0.2306 → 0.1159 | 0.99064 → 0.99283 | 0.6435 → 0.5276 | 0.98795 → 0.99000 |
| general_ring_far | oba | 0.2002 → 0.1509 | 0.99257 → 0.99345 | 0.7184 → 0.6690 | 0.98706 → 0.98791 |
| herd_oasis | oba | 0.1245 → 0.1245 | 0.98965 → 0.98965 | 0.4385 → 0.4392 | 0.98489 → 0.98488 |
| general_ring | port | 0.2021 → 0.1928 | 0.99180 → 0.99192 | 0.7307 → 0.7213 | 0.98651 → 0.98665 |
| token_signs | port | 0.3899 → 0.3139 | 0.99235 → 0.99252 | 0.7761 → 0.7024 | 0.98848 → 0.98860 |
| galley | port | 0.1440 → 0.1310 | 0.99348 → 0.99347 | 0.4475 → 0.4284 | 0.99257 → 0.99268 |
| labels_max | port | 0.0095 → 0.0095 | 0.99970 → 0.99970 | 0.0176 → 0.0176 | 0.99975 → 0.99975 |
| labels_min_icons | port | 1.3233 → 1.1348 | 0.97934 → 0.97959 | 1.3885 → 1.1753 | 0.97962 → 0.97985 |
| labels_min_unit | port | 0.3114 → 0.0806 | 0.99450 → 0.99474 | 0.4036 → 0.1415 | 0.99622 → 0.99644 |
| siege | port | 0.2873 → 0.2735 | 0.98852 → 0.98854 | 0.5013 → 0.4873 | 0.99057 → 0.99058 |
| unit_march | port | 0.1506 → 0.1411 | 0.99046 → 0.99058 | 0.6779 → 0.6687 | 0.98699 → 0.98712 |
| unit_moved | port | 0.2560 → 0.2475 | 0.99289 → 0.99298 | 0.5810 → 0.5732 | 0.98856 → 0.98865 |
| units | port | 0.1379 → 0.1324 | 0.99267 → 0.99271 | 0.6294 → 0.6235 | 0.98711 → 0.98717 |
| units_era | port | 0.1382 → 0.1326 | 0.99259 → 0.99263 | 0.6277 → 0.6218 | 0.98715 → 0.98720 |
| units_era_b | port | 0.1376 → 0.1324 | 0.99267 → 0.99270 | 0.6226 → 0.6178 | 0.98730 → 0.98736 |
| units_era_c | port | 0.1366 → 0.1310 | 0.99284 → 0.99288 | 0.6240 → 0.6182 | 0.98736 → 0.98742 |

Nowe sceny: `terraces` 0.05 / 0.9970 i 0.40 / 0.9916, `unit_plates` 0.28 / 0.9894 i 0.52 / 0.9899 (medium i high).

Klatki, które nie są bliżej weba:
- `herd_oasis` w high: u góry kadru (wiersze 0-3) po obu stronach pojawiły się tarasy, przedtem wyłączone. ROI bez pogorszenia.
- `labels_max` w medium: MAE równe do 4 miejsc, zmiana poniżej tej dokładności na minus.
- `galley` w medium: SSIM klatki niższy o 0.00001, MAE niższe.

Każdy ROI, który stracił na SSIM albo MAE:

| jakość | ROI | MAE | SSIM |
|---|---|---|---|
| medium | galley unit@8,14 | 0.4904 → 0.4443 | 0.98635 → 0.98613 |
| medium | galley unit@10,14 | 0.5124 → 0.4594 | 0.98104 → 0.98101 |
| medium | galley hull@8,14 | 2.2351 → 2.0434 | 0.93838 → 0.93724 |
| medium | galley hull@10,14 | 1.2439 → 1.1160 | 0.97089 → 0.97038 |
| medium | general_ring_far commander:311 | 1.9873 → 1.6294 | 0.98249 → 0.98235 |
| medium | general_ring_far commander:314 | 1.7858 → 1.4025 | 0.99361 → 0.99276 |
| medium | labels_max plate:104 | **0.3503 → 0.3750** | 0.99298 → 0.99241 |
| medium | labels_min_icons stack:101 | 3.3410 → 3.3409 | 0.93490 → 0.93489 |
| medium | token_signs general:305#15 | 0.7989 → 0.7557 | 0.99804 → 0.99802 |
| high | general_ring_far commander:311 | 4.0706 → 3.7246 | 0.94309 → 0.94303 |
| high | general_ring_far commander:314 | 3.7867 → 3.4317 | 0.95084 → 0.95068 |
| high | general_ring_far general:311#13 | 2.1288 → 2.0548 | 0.98606 → 0.98601 |
| high | general_ring_far general:311#14 | 3.2878 → 3.2199 | 0.97260 → 0.97255 |
| high | labels_max plate:104 | **1.6419 → 1.6471** | 0.98317 → 0.98152 |
| high | units unit@15,7 | 1.2625 → 1.1842 | 0.97507 → 0.97481 |

MAE wzrosło tylko w plate:104 z `labels_max`. Tabliczka ma tam ok. 3 x 1 px: w medium trzy piksele są teraz jaśniejsze od weba o 2-4 poziomy, a przedtem różniły się o 1. Prawdopodobna przyczyna to próbkowanie mipmapy przy tym rozmiarze; nie sprawdzałem jej osobno.

**5. Okno i bitwa: spełnione w testach, koszt bez mierzalnego wzrostu.** `src-tauri` gpu3d `--lib`: 261 zdanych, 0 niezdanych, 7 pominiętych (ignored). Koszt dla 200 jednostek (800 partii tabliczek, build release, po 3 przebiegi, maszyna obciążona innymi tematami): budowa listy PRZED 14.3-16.7 ms, PO 12.6-19.1 ms; klatka na lavapipe PRZED 2293-2838 ms, PO 2195-3080 ms. Zakresy się pokrywają. Liczba partii bez zmian. Na fizycznym GPU nie mierzyłem.

**6. README, yml, liczby scen: spełnione.** 56 scen, wiersze zmienionych scen według pomiaru, nowa sekcja „Terraces and stat plates”.

## TESTY

- Renderer: fmt, clippy bez cech i z gpu, `cargo +1.88 check --features gpu`: rc 0.
- `cargo test` bez cech: 847 zdanych, 0 niezdanych, 2 pominięte. Z gpu (`--test-threads=1`): 989 zdanych, 0 niezdanych, 3 pominięte, bez `SKIPPED`.
- `run.sh all` medium i high na końcowym kodzie: rc 0, 56 scen, `webOnly` 0, `wrong` 0; klatki identyczne z pomiarem PO.
- Negatywy nowych scen: tabele wyżej. Wybrane stare (`roads`, `herd_oasis`, `relief_objects`, `hills`, `fog_objects`) nadal dają rc 1 w obu jakościach. Pozostałych starych negatywów nie powtarzałem.
- `check-reference.sh`: OK.
- `src-tauri` gpu3d: clippy `--all-targets` rc 0, testy jak w p. 5 (powtórzone, bo pierwszy przebieg nakładał się na mutację `terrain/mod.rs`).
- `rust-port/client`: 293 zdane, 0 niezdanych.
- `bramki-przed-push.mjs --base e13290137`: 6 szybkich bramek zielonych; długich i tylko-CI skrypt nie uruchamia.
- `git diff --check`: czysto.

Pomiar PRZED wykonałem na osobnym klonie commita a0ee4fa90, w katalogu roboczym tematu, już usuniętym.

## UWAGI

1. Cyfry mocy nie mają ROI. Web prosi o `"Segoe UI"`, które w tym kontenerze zamienia się na Inter, a port używa Liberation Sans (decyzja właściciela D-TXT-1 = A). To różnica czcionki, nie światła.
2. `hideDecorAtHex` dla ulepszeń innych niż tarasy (np. farma na wzgórzu) nadal nie jest wołane po żadnej stronie w scenach z obiektami mapy. Należy to do D1-45.
3. Tabele starych negatywów w README nie były mierzone ponownie; ich wartości dla scen z tabliczką mogą się różnić na dalszych miejscach.
4. D1-51 (kolory jednostek) zmieni barwę ramki mocy w `unit_plates`; po scaleniu tę scenę trzeba zmierzyć ponownie.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
