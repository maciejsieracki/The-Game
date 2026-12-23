# FINAL CONTROL, runda 2

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-ETYKIETY-SKALA-ZOOM-20261223
GOAL: Etykiety i plakietki na mapie 3D przy minimalnym i maksymalnym zoomie wyglądają w porcie jak w webie: rozmiar, położenie, widoczność i przezroczystość.
ZMIANY/COMMIT: oceniono 89d446bbc5635f551df42a203b1a0c91c36a196f; baza i merge-base de31cf52d5dd76351ec540a0a787d092a29e8fed; 12 plików, +2105/-26. Final Control niczego w kodzie nie zmienił i nie commitował.

Wszystkie kryteria końca są spełnione. Uwagi nie wymagają poprawki przed integracją.

## Zarzuty
Brak zarzutów i odpowiedzi, więc nie ma czego orzekać (NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA: 0 / 0 / 0).

## Kryteria końca
Pomiar w świeżym worktree na 89d446bb. Pin web: 07d2fbd72.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1. Reguły weba z liniami pinu i odpowiednikami w porcie; każda zgodna albo naprawiona | `git show 07d2fbd72:gra/src/render/...` porównane z `rust-port/renderer/src`; tabela „Reguły" niżej, odtworzona niezależnie. 12 z 12 zgodnych | spełnione |
| K2. Test liczbowy skali i widoczności: minimum, maksimum, progi LOD tuż poniżej i powyżej; czerwony po mutacji | `cargo test --features gpu --test label_zoom_web`: 8/8. 7 mutacji reguł, każda daje rc=101 (lista niżej) | spełnione |
| K3a. Sceny z kamerą przy min i max, ROI etykiet, PASS w medium, progi bez zmian | `WEB_COMPARE_SCENES=all WEB_COMPARE_OUT=medium run.sh`: rc=0, 33/33 scen. 6 scen `labels_*`, 26 ROI. `compare.mjs` i `render-web.mjs` nie są w diffie | spełnione |
| K3b. W high wynik zmierzony i zapisany; na liście CI high tylko to, co przechodzi | To samo z `WEB_COMPARE_QUALITY=high`: rc=1, poza progiem tylko `animals` i `labels_max`. 5 dopisanych scen przechodzi, `labels_max` nie ma na liście, a jej wynik jest w README i workflow | spełnione |
| K4. Brak plakietki i błędna skala plakietki czerwienią bramkę obrazu | `WEB_COMPARE_DROP_OBJECT=1`, `WEB_COMPARE_DROP_LABEL=plate:`, `WEB_COMPARE_LABEL_SCALE=0.8` i `1.25`: każde rc=1. Czerwieni ROI obrazu, w żadnym logu nie ma „web render failed" | spełnione (uwaga 2) |
| K5. Dotychczasowe sceny bez regresji | `rust.png` 27 scen z bazy de31cf52 i z 89d446bb, `cmp`: 27/27 identycznych bajtowo w medium i 27/27 w high | spełnione |
| Reguła przeciw samooszukiwaniu: odległość kamery w obu silnikach, etykieta w kadrze | `scene.json` i log strony web: min 2,6666666666666665, max 320 po obu stronach; `checkLabels` wymaga równości. Największa różnica ramki etykiety 0,0006 px przy tolerancji 0,02. Kadry obejrzane: etykiety widoczne w obu | spełnione |
| Runda 2: scalenie niczego nie zgubiło | Porównanie diffów obu stron przed scaleniem i po nim. Różnią się tylko jednoliniowe listy `SCENES` i `ROI_SCENES` (suma obu stron w kolejności wip, potem `labels_*`) oraz położenie jednej pustej linii README. `fog_edge`, `clouds_low`, `clouds_medium` są obecne i przechodzą | spełnione |
| Runda 2: pełne bramki od nowa | Sekcja TESTY | spełnione |
| Zakres = allowlista | `git diff --name-only de31cf52 89d446bb` odfiltrowane allowlistą: 0 plików poza nią, 0 w `src/view/` | spełnione |

Kryteria, których nie dało się zmierzyć: brak.

## Reguły (K1)

| Reguła | Web (pin) | Port | Wynik |
|---|---|---|---|
| Granice zoomu 8/3 i max(320, rozpiętość mapy x 1,2), krok 0,12 | `main.ts:2193-2199`, `camera.ts` `_zoom` | `camera` (`for_world_map`, `clamp_dist`) | zgodne |
| Progi LOD plakietki miasta 5,5 i 11, ostre `<`; tekstura x3 / x2 / x1, sufit 4 | `zoomLod.ts` `cityBadgeLodLevelForDist`, `cityMapStatChip.ts:183` | `core/zoom_lod.rs:195-197`, `badge_canvas_scale` | zgodne |
| Stała wysokość plakietki miasta 0,52 | `cityMapStatChip.ts:1121` | `stat_chip.rs:116` | zgodne |
| Plakietka jednostki: stałe wymiary, bez zależności od zoomu | `unitStatPlate.ts:92-164` | `stat_plate.rs:22-52` | zgodne |
| Drabina zoomu 0,2 / 0,4 / 0,6 / 0,8, flagi i mnożnik rozdzielczości | `zoomLod.ts` `resolveZoomLodLevel`, `zoomLodFlags`, `effectivePixelRatio` | `core/zoom_lod.rs` | zgodne |
| Rzeźba i brzeg ukryte bez `styledDecor` | `scene.ts:3364-3396` | `retain_terrain_at_zoom` | zgodne; wydzielona funkcja |
| Części modeli poniżej 3 px ukryte, etykiety pomijane | `smallPartLod.ts` | `gpu/part_lod.rs` | naprawione (nowe); liczba ukrytych części równa webowi w 7 odległościach |
| Obwódka wodza co najmniej 4 px | `units.ts:5787`, `generalHexRing.ts:24-31` | `general_ring.rs:335` | zgodne |
| Znacznik stosu: 0,38, pozycja (0,28; 0,55; 0,15), kolejność 10 | `units.ts:6289-6303`, `:6470-6492` | `gpu/label_sprites.rs`, `consts.rs:141` | naprawione (nowe rysowanie) |
| Czaszka i moneta: 0,85 / 0,58, krycie 0,30 / 0,46 | `units.ts:277-314` | `gpu/label_sprites.rs`, `SufferingIcon` | naprawione (nowe rysowanie) |
| Ikona pracownika 0,72, krycie 0,9, kolejność 18; etykiety plonów | `workerFieldOverlay.ts:12-14`, `:111-127`; `cityOkolicaOverlay.ts` | `gpu/label_sprites.rs` | naprawione (nowe rysowanie) |
| Ikona buntu 0,9, wysokość 1,35 | `cities.ts:827-828` | `cities/revolt/sprite.rs` | zgodne |

## Pomiary obrazu
Format: MAE / BAD% / SSIM najgorszego ROI. Progi: 8 / 12 / 0,90.

| Scena | medium | high |
|---|---|---|
| labels_min_city | 1,14 / 0,00 / 0,9954 | 1,15 / 0,00 / 0,9953 |
| labels_min_unit | 2,36 / 0,00 / 0,9978 | 2,71 / 0,89 / 0,9961 |
| labels_max | 0,58 / 1,17 / 0,9643 | 1,59 / 0,00 / **0,8953** (plate:101, poza progiem) |
| labels_min_icons | 3,34 / 2,44 / 0,9349 | 3,42 / 2,43 / 0,9344 |
| labels_min_fields | 1,18 / 1,26 / 0,9856 | 1,18 / 1,26 / 0,9856 |
| labels_max_icons | 0,47 / 1,13 / 0,9599 | 0,87 / 0,00 / 0,9610 |

Mutacje, wszystkie czerwone: próg 5,5 na 5,6; próg 11 na 10,9; próg drabiny 0,80 na 0,81; wysokość plakietki miasta 0,52 na 0,50; szerokość paska plakietki 0,55 na 0,50; znacznik stosu 0,38 na 0,40; próg części 3 px na 4 px.

Negatywy (SSIM ROI w medium):

| Zaburzenie | Minimum zoomu | Maksimum zoomu |
|---|---|---|
| Brak plakietki miasta (badge:7) | 0,2635, wykryte | 0,3266, wykryte |
| Brak plakietki jednostki | 0,2868, wykryte | 101: 0,8780 i 104: 0,7893 wykryte; 102 i 103 nie |
| Skala 0,8 | miasto 0,5806, jednostka 0,3415, wykryte | 3 z 3 plakietek miast wykryte; plakietki jednostek 0 z 4 |
| Skala 1,25 | miasto 0,6218, jednostka 0,4787, wykryte | 3 z 3 plakietek miast wykryte; plakietki jednostek 1 z 4 |

Pominięcie `stack:`, `gold:`, `worker:`, `yield:` czerwieni scenę przy minimum i maksimum, `starving:` tylko przy minimum. Pominięcie pierwszej etykiety każdego rodzaju w high czerwieni 6 z 6 scen.

TESTY:
- `cargo fmt --all -- --check`: rc=0
- `cargo clippy --locked --all-targets -- -D warnings`: rc=0; z `--features gpu`: rc=0
- `cargo test --locked --all-targets`: 822 zaliczone, 0 błędów, 1 ignorowany
- `cargo test --locked --all-targets --features gpu -- --test-threads=1`: 941 zaliczonych, 0 błędów, 2 ignorowane, brak linii SKIPPED (adapter llvmpipe)
- `run.sh all` medium: rc=0; high: rc=1 (`animals`, `labels_max`)
- actionlint `rust-renderer.yml`: rc=0; `git diff --check`: rc=0
- MSRV 1.87 nie uruchomiono: dispatch nie ma tej bramki, sprawdzi ją CI.

## Uwagi (bez poprawki przed integracją)
1. BRAMKI dispatchu mówią, że w high nie przechodzi wyłącznie `animals`, a nie przechodzi też nowa scena `labels_max`. Przyjęto K3, które dla nowych scen wprost dopuszcza zmierzony wynik poza progiem i brak na liście CI. Powód potwierdzony pomiarem: przy web na llvmpipe (`WEB_COMPARE_ANGLE=gl-egl`) scena przechodzi (plate:101 0,9401), a web SwiftShader wobec web llvmpipe daje tam 0,9365 bez udziału Rusta. Próg minimalnie przekracza więc plakietka 3,2 x 1,1 px.
2. Przy maksymalnym zoomie obraz nie wykrywa pewnie złej skali plakietki jednostki ani braku czaszki. README podaje to jawnie. Rozmiar pilnują tam porównanie ramek z webem (0,02 px) i `tests/label_zoom_web.rs`; w minimum zoomu wykrywa je sam obraz.
3. Czaszka głodu jest w porcie widocznie cieńsza niż w webie, a cyfry `×N` mają inny krój. To różnica czcionek zastępczych, nie skali ani położenia; README ją opisuje, ROI przechodzi (0,9529).
4. Nowe rysowanie etykiet i LOD części nie są jeszcze podłączone w `src-tauri`. Gracz zobaczy je dopiero po osobnym temacie; dispatch rundy 2 wyłącza to z zakresu.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: integracja przez orkiestratora
DEPLOY/PUSH: NIE WYKONANO

Worktree kontrolne, katalog `.target` i pliki robocze usunięte.
