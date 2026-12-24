STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-PODSWIETLENIE-ZASIEGU-HIGH-20261224
GOAL: Dyski zasięgu ruchu i ataku mają w web_compare dowód zgodności z webem na poziomie ROI w medium i high, a pierścień zaznaczenia i trasa rysują się w kolejności three.

## Najważniejsze

1. **Mapa webowa nie rysuje dysku celu ataku.** Kryterium 1 i negatyw „brak dysków ataku” zakładają coś, czego w pinie nie ma. Zamiast wymyślać dysk, zmierzyłem to, czym web naprawdę oznacza cel ataku: pomarańczowy torus na końcu trasy do heksu wroga.
2. **Na wzgórzu tego torusa w webie nie widać wcale (0 px).** Zakrywa go relief wzgórza. Cel ataku jest więc udowodniony pikselami tylko na płaskim.
3. Dyski ruchu: PASS w obu jakościach na 5 heksach płaskich i 4 wzgórzach. Jeden z dysków na wzgórzu (reach@16,9) jest tak zasłonięty, że jego ROI nie wykrywa braku dysku.
4. Poz. 39 naprawiona u źródła. Wszystkie 92 klatki istniejących scen (46 × 2 jakości) są identyczne bajtowo z bazą.

Do rozstrzygnięcia przez orkiestratora: czy punkt 1 zamyka kryteria 1 i 2 w brzmieniu „znacznik celu ataku”. Dodanie dysku, którego web nie ma, byłoby decyzją produktową; nie zrobiłem tego.

## Stan PRZED

**(a) Web i port**

| element | web (pin 07d2fbd72) | port na bazie |
|---|---|---|
| dysk ruchu | `render/units.ts:6524-6556`: `CylinderGeometry` 0,88 R × 0,015 R, 6 boków; `MeshBasicMaterial` 0x66ccff, krycie 0,35, `depthWrite` false, `renderOrder` 0; wysokość `terrainTopY` + 0,005 R tak samo na płaskim i na wzgórzu | zgodny: `map_units/overlays.rs`, `gpu/objects.rs` `unit_overlay_batches` |
| cel ataku na mapie | brak dysku. `computeReachable` pomija zajęte heksy (`units/setup.ts:940`); rozkaz ataku to trasa do heksu wroga (`main.ts:31146-31210`) z torusem `DEST_COLOR` 0xff8c00, krycie 0,9 (`units.ts:6656-6664`) | zgodny (trasa) |
| czerwone dyski celów | tylko `battle/manualBattle.ts:979-988`; klasy `ManualBattle` nic w pinie nie importuje | brak, słusznie |

**(b) ROI sceny `selection`** (MAE / BAD% / SSIM), PASS, bez zmian po pracy:

| ROI | medium | high |
|---|---|---|
| selection | 0,43 / 0,14 / 0,9949 | 1,43 / 0,00 / 0,9852 |
| highlight | 0,26 / 0,22 / 0,9921 | 0,84 / 0,02 / 0,9853 |
| route | 0,31 / 0,18 / 0,9908 | 1,07 / 0,02 / 0,9821 |

ROI `highlight` to jeden prostokąt na 7 dysków, wszystkie na płaskim, z pierścieniem i trasą w środku. Dlatego powstała nowa scena.

**(c) `checkDrawOrder` dla pary pierścień/trasa.** W samej scenie `selection` 0 błędnych par: tam zaokrąglenie wypadało akurat dobrze. Z poprzednią precyzją (mutacja `sort_point` → `None`):
- `move_range`: 1 błędna para, trasa (z 6,302361555314) przed pierścieniem (z 6,302361552019);
- `rivers` z `WEB_COMPARE_RIVER_OVERLAY=1` i trasą: 4 błędne pary. Na bazie trasa była z tej diagnostyki wyłączona jako wyjątek.

## ZMIANY/COMMIT

Commit `1ff0b8e1e663b8d611812f3264a96c7b9b2b32c3`, gałąź lokalna `claude-wip/d1-zasieg-high-2`, 23 pliki, wszystkie z allowlisty. `src-tauri` bez zmian.

**Poz. 39, `src/gpu/**`, `src/scene/export.rs`**
- `MeshBatch::sort_point: Option<[f64; 3]>`: punkt sortowania pojedynczej siatki liczony z `matrixWorld` w f64, jak w three. `sort_center` też jest w f64.
- Renderer sortuje macierzą f64 (`sort_view_proj`). `draw_order` przyjmuje f32 lub f64, więc wywołania w `src-tauri` kompilują się bez zmian.
- Kod, który podmienia `matrices` (`battle.rs`, `decor.rs`), zeruje `sort_point`.
- Część tych linii pochodzi z `zasieg-czesc.patch`. Pominąłem z niej scenę `ranges` i partie zasięgu kultury i religii (dubel istniejącej sceny).

**Scena `move_range`** (47., na końcu list `SCENES`, `ROI_SCENES`, high w yml)
- Pierścień na 15,10; dyski na 5 heksach płaskich i 4 wzgórzach; trasy ataku do 17,10 (płaski) i 17,8 (wzgórze).
- Web rysuje swoim `UnitRenderer` z pinu. Druga trasa wymaga drugiego `UnitRenderer`, bo gra pokazuje jedną naraz; po obu stronach jest tak samo.
- ROI z rzutu geometrii dysków i torusów.
- Negatywy: `WEB_COMPARE_DROP_LABEL=highlight`, `=target`, `WEB_COMPARE_WRONG_COLOR=1`.

README, komentarze `run.sh` i yml, liczba scen (47) zaktualizowane. Diagnostyka `RIVER_OVERLAY` znów rysuje trasę.

## Wynik `move_range`

Klatka (masked): medium 0,18 / 0,09 / 0,9921, high 0,48 / 0,05 / 0,9906. „px weba” = piksele klatki weba, które zmienia sam dysk lub torus (ta sama strona bez niego), medium / high. SSIM referencji i negatywu „brak” podane jako medium / high.

| ROI | px weba | referencja SSIM | brak: SSIM | brak | zamiana kolorów: MAE | zamiana |
|---|---|---|---|---|---|---|
| reach@14,10 | 6572 / 6722 | 0,9849 / 0,9919 | 0,7326 / 0,7492 | FAIL | 34,07 / 33,93 | FAIL |
| reach@16,10 | 6227 / 6368 | 0,9905 / 0,9919 | 0,8159 / 0,8283 | FAIL | 29,82 / 29,97 | FAIL |
| reach@13,11 | 8838 / 8983 | 0,9898 / 0,9954 | 0,8644 / 0,8697 | FAIL | 30,29 / 30,08 | FAIL |
| reach@14,11 | 9147 / 9298 | 0,9926 / 0,9937 | 0,7695 / 0,7738 | FAIL | 34,00 / 33,81 | FAIL |
| reach@15,11 | 9082 / 9264 | 0,9927 / 0,9944 | 0,8522 / 0,8508 | FAIL | 33,98 / 33,88 | FAIL |
| reach@15,8 (wzgórze) | 1276 / 1405 | 0,9945 / 0,9794 | 0,7550 / 0,7497 | FAIL | 11,61 / 12,08 | FAIL |
| reach@16,8 (wzgórze) | 798 / 964 | 0,9904 / 0,9803 | 0,8663 / 0,8663 | FAIL | 7,53 / 8,12 | FAIL (BAD% 13,57 / 12,57) |
| reach@15,9 (wzgórze) | 1004 / 1234 | 0,9907 / 0,9781 | 0,8573 / 0,8524 | FAIL | 7,25 / 7,78 | FAIL (BAD% 13,03 / 12,31) |
| reach@16,9 (wzgórze) | 581 / 741 | 0,9931 / 0,9806 | 0,9403 / 0,9313 | **przechodzi** | 4,26 / 4,96 | **przechodzi** |
| target@17,10 | 184 / 211 | 1,0000 / 0,9925 | 0,6141 / 0,6214 | FAIL | 25,55 / 25,68 | FAIL |
| target@17,8 (wzgórze) | **0 / 0** | 0,9939 / 0,9638 | 0,9939 / 0,9638 | **przechodzi** | 0,08 / 1,72 | **przechodzi** |

- Każdy z trzech negatywów kończy scenę rc=1 w obu jakościach.
- Zapas referencji do progu SSIM 0,90: co najmniej 0,0849 (medium), 0,0638 (high, target@17,8), dla dysków w high 0,0781.
- Najwęższe wykrycie: zamiana kolorów na reach@15,9 w high, BAD% 12,31 przy progu 12.
- target@17,8 sprawdza tylko, że port też chowa torus. Z wyłączonym testem głębi torusa daje FAIL (SSIM 0,7508 / 0,7188).
- Torus na wzgórzu: 0 px także w osobnej klatce weba z celem na każdym z 12 wzgórz (wiersze 8, 9, 12, 13). To zachowanie weba, nie wada portu.
- Różnic ponad próg nie było.

## Skutek poz. 39

| klatka | zmienione px | bliżej weba / dalej / równo | suma różnic do weba przed → po |
|---|---|---|---|
| `move_range` medium | 60 | 60 / 0 / 0 | 6491 → 51 |
| `move_range` high | 74 | 72 / 2 / 0 | 6463 → 411 |
| `rivers` + nakładka medium | 30 | 20 / 3 / 7 | 1919 → 22 |
| `rivers` + nakładka high | 41 | 28 / 13 / 0 | 1979 → 257 |

- Istniejące sceny: 0 zmienionych klatek Rust i 0 zmienionych klatek weba w 46 scenach, medium i high.
- `checkDrawOrder`: `wrong` 0 i `webOnly` 0 we wszystkich 47 scenach w obu jakościach. Diagnostyka z trasą: 257 par, 0 błędnych, bez wyjątku.
- Test `ring_and_route_draw_in_the_web_order_on_flat_land` porównuje klucze z wartościami weba (1e-12) i czerwienieje po powrocie do f32 (sprawdzone mutacją). Bez poprawki pada też scena `move_range` w CI.
- Czas (release, 2000 dysków + trasa, minimum / mediana z 400 prób, maszyna obciążona innymi tematami): składanie listy 7,36 / 7,79 ms → 7,33 / 7,95 ms; sortowanie 118 / 132 µs → 93 / 101 µs. Bez zauważalnego wzrostu.

## TESTY

| bramka | wynik |
|---|---|
| `cargo fmt --check` | rc 0 |
| `clippy -D warnings` bez cech / `gpu` | rc 0 / rc 0 |
| `cargo test` bez cech | 840 passed, 0 failed, 2 ignored |
| `cargo test --features gpu`, `--test-threads=1` | 975 passed, 0 failed, 3 ignored, 0 SKIPPED |
| `run.sh` all medium / all high | rc 0 / rc 0, 47 z 47 PASS |
| negatywy `move_range` (3 × 2 jakości) | rc 1 w każdym |
| `check-reference.sh` | OK |
| `actionlint` | rc 0 |
| `git diff --check` | rc 0 |
| `src-tauri`: `cargo test --locked --features gpu3d --lib` | 201 passed, 0 failed, 4 ignored |

Baza przed zmianami: `run.sh` all medium i high rc 0, 46 z 46.

## Uwagi

- Pierwsze przejście bramek wykryło błąd kompilacji testów wewnątrz `draw.rs` (typ macierzy w `InstanceSphereCache::draw_order`). Po poprawce sygnatury powtórzyłem clippy, testy i `src-tauri`. Pełny `run.sh` all pochodzi sprzed tej poprawki; na końcowym źródle powtórzyłem tylko `move_range` (klatki identyczne bajtowo w obu jakościach) i `rivers` z nakładką.
- `rivers` z `RIVER_OVERLAY=1` w medium ma nadal FAIL river@8,10 (SSIM 0,8962). To znana, opisana w README różnica SwiftShadera; diagnostyka nie jest w CI.
- W `move_range` jeden obiekt jest `ambiguous`: pierwsza trasa i jej kropka mają ten sam punkt sortowania, więc ich wzajemna kolejność nie jest sprawdzana.
- Integracja z D1-40+30 i D1-3+6: każdy nowy literał `MeshBatch` potrzebuje pola `sort_point` (`None`, gdy punkt ma być liczony z `matrices`). Liczbę scen (47) trzeba uzgodnić, jeśli tamten temat też dodaje sceny.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
