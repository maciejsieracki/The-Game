STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-RUST-MODELE-KAMIEN-20261230
GOAL: modele epoki kamienia w rust-port/renderer wyglądają 1:1 jak nowe modele web z a3e12ef35.

Port jest zrobiony i zweryfikowany. Blokuje jedna czerwona bramka poza allowlistą:
test `src-tauri` `gpu3d::runtime::tests::large_map_draw_list_is_cached_and_frames_match`
(380 passed, 1 failed, 11 ignored). Szczegóły i poprawka w sekcji BLOKADY.

## ZMIANY/COMMIT

Gałąź `claude-wip/d1-modele-kamien`, baza `cac3a5f54` (dispatch) na `68d4d78ca`.
- `5569a34d336bc60dd66482add2553aaeb2a085f2` port, referencje, zrzuty;
- `1d1fd73f62d3cffc29585df2a6fb62feb16e5762` komentarze po angielsku (bramka i18n-kod-en);
- commity raportu (ten plik).

Allowlista: `rust-port/renderer/**`, `.github/scripts/web-pins.tsv` (jeden wiersz pinu),
`.github/workflows/rust-renderer.yml` (tylko komentarz o pinie), run tematu. `gra/` nietknięte.

### (a) Tabela 11 jednostek (web `a3e12ef35`, `gra/src/render/`)

| jednostka | funkcja web | kto ją woła (`units.ts`) | port | meshe stare -> nowe | trójkąty nowe |
|---|---|---|---|---|---|
| Wojownik | `buildWojownikOpus5` `kamien-bazowe-opus5.ts:1045` | `buildNamedUnit:1611`, domyślna `:4773` | `units_kamien/bazowe.rs` | 87 -> 2 | 38818 |
| Oszczepnik | `buildOszczepnikOpus5` `:1049` | `buildCategoryModel:3953` | `bazowe.rs` | 71 -> 2 | 25872 |
| Łucznik | `buildLucznikOpus5` `:1053` | `:3941` | `bazowe.rs` | 84 -> 2 | 28382 |
| Zwiadowca | `buildZwiadowcaOpus5` `:1057` | `:4695` | `bazowe.rs` | 81 -> 2 | 33527 |
| Rydwan (woły) | `buildRydwanWolyBrazOpus5` `braz-rydwan-woly-opus5.ts:358` | `:1621` | `units_braz/rydwan_woly.rs` | 108 -> 4 | 30042 |
| Oszczepnik Zulu | `buildZuluJavelineerOpus5` `kamien-zulu-taran-opus5.ts:127` | `:1573` przez `buildZuluJavelineer:2171` | `units_kamien/zulu_taran.rs` | 86 -> 13 | 31998 |
| Wojownik z maczugą | `buildMaceWarriorOpus5` `kamien-inka-opus5.ts:194` | `:1691` przez `buildMaceWarrior:1790` | `units_kamien/inka.rs` | 100 -> 19 | 31456 |
| Oszczepnik (Estólica) | `buildInkaJavelineerOpus5` `:418` | `:1587` przez `buildInkaJavelineer:2492` | `inka.rs` | 85 -> 17 | 29652 |
| Łucznik egipski | `buildEgyptianArcherOpus5` `kamien-lucznicy-opus5.ts:342` | `:1579` przez `buildEgyptianArcher:2408` | `units_kamien/lucznicy.rs` | 86 -> 3 | 28964 |
| Łucznik sumeryjski | `buildSumerianArcherOpus5` `:483` | `:1576` przez `buildSumerianArcher:2193` | `lucznicy.rs` | 95 -> 3 | 24604 |
| Taran | `buildBatteringRamOpus5` `kamien-zulu-taran-opus5.ts:358` | `:1657`, `obleznicza` `:4766` | `zulu_taran.rs` | 85 -> 13 | 28906 |

Po stronie portu buildery wołają `unit_core::registry::build_base` (mapa i bitwa).
Liczba meshy spada, bo web scala części; liczby wierzchołków i trójkątów są równe webowi
(nic nie uproszczono). Trójkąty G1 liczone razem z wersją daleką, jak w buforze web.

### Co dodano
- Warsztaty 1:1: `roblox_g1.rs` (G1), `avatar_g2.rs` (G2), `ksztalty_g3.rs` (G3),
  `merge.rs` (`mergeUnitStaticParts`), `three.rs`, `geom::lathe_geometry`. Usunięto `units_kamien/geo.rs`.
- Daleki LOD figurek G1 (poniżej 105 px; przebieg cienia rysuje pełną wersję), LOD scalonych
  siatek w `gpu/part_lod.rs`, `Geometry::web_mesh` (bufory w układzie web).

### (b) Opisy i zrzuty web
Przeczytano `opisy-jednostek.md` i obejrzano zrzuty z `R-WEB-GRAFIKA-KAMIEN-20261230-G1`
przy `a3e12ef35` (kolory gracza, Wojownik przed/po, widok gry). Katalog obejmuje tylko
cztery jednostki G1.

Zrzuty obok siebie (web | Rust) dla każdej z 11 jednostek, medium i high:
`zrzuty/<jednostka>-<jakość>.png`. Zrobione w ramce 1280x800 z tymczasowym układem 2x2
i bliższą kamerą (mutacja testu cofnięta kopią plików), przed zmianą orientacji opisaną
niżej. W tym układzie wszystkie ROI przeszły (model i kolor gracza).

## Referencje

Web = stary pin + pliki modeli `a3e12ef35`. Te 8 plików jest identycznych w `07d2fbd72`
i w rodzicu `a3e12ef35`, więc nakładka to dokładnie zmiana `gra/src` z tego commita.
- `unit_catalog.json`: zmieniło się dokładnie 11 wierszy, równych czystemu `a3e12ef35`;
  pozostałe 66 bajtowo bez zmian. Stare 11 wierszy w `unit_catalog_replaced.json`.
- `units_kamien.json`: nowa referencja z czystego `a3e12ef35`, 50 przypadków (11 builderów
  x 2 kolory, nazwy PL i EN, 6 kategorii), deterministyczna.
- `unit_core.json`, `battle3d/{units,dynamics,picking}.json`, `repin3d/{a4,a5}.json`:
  te same generatory i piny + nakładka. Bez nakładki odtwarzają stare pliki bajt w bajt
  (w `battle3d` i `repin3d` różni się tylko napis wersji node: v22.22.0 -> v22.24.0).
- `units_braz.json` bez zmian; 5 przypadków rydwanu oznaczonych jako zastąpione i sprawdzanych
  w `units_kamien`.

Zmiany w istniejących testach (do oceny):
- `units_kamien_web_parity`: usunięto porównanie `perTokenGeos` (księgowość GPU web),
  `geometry.type` i duplikat kontroli sygnatur `unit_core`;
- `view_unit_owners`: biały materiał `vertexColors` nie jest liczony jako kolor właściciela
  (kolor domyślny barbarzyńców to też biały);
- `battle3d_*`, `repin3d_common`: hash geometrii z bufora w układzie web;
- `unit_core_web_parity`: 68 -> 62 przypadków (6 kategorii przeniesionych do `units_kamien`).

## Zmiana metody porównania (do oceny Evaluatora)

Sceny `unit_set_*` po stronie Rust są teraz rasteryzowane z pionową orientacją GL
(`unit_sets::render`: odbity wiersz y projekcji, zamieniona strona przednia, obraz
odwrócony z powrotem; `draw.rs` rozpoznaje odbitą kamerę). Progi bez zmian.

Powód: bez tego w high 5 ROI `#owner` było ponad progiem:

| ROI | SSIM / MAE przed | po (diagnostyka) |
|---|---|---|
| Taran | 0.8116 / 5.78 | 1.0000 / 0.00 |
| Oszczepnik Zulu | 0.8756 / 10.34 | 1.0000 / 0.00 |
| Rydwan (woły) | 0.8909 / 5.79 | 0.9981 / 0.10 |
| Wojownik | 0.8978 / 6.77 | 0.9993 / 0.08 |
| Oszczepnik (Estólica) | 0.9151 / 8.29 | 1.0000 / 0.03 |

Piksele płaskie różniły się średnio o 0.04/255, krawędzie o 5.33; średnia ze znakiem bliska 0.
GL rasteryzuje od dołu, wgpu od góry, a wzorzec MSAA 4x nie jest symetryczny względem odbicia.
W medium nie ma MSAA, więc wynik się nie zmienia. Sama gra (okno) nie jest tym dotknięta.
Test negatywny nadal jest czerwony (niżej).

## TESTY

PRZED (`cac3a5f54`): `cargo test` 858 passed / 0 failed / 2 ignored;
`--features gpu --test-threads=1` 1002 / 0 / 3.

PO:
- `cargo test`: 858 / 0 / 2;
- `cargo test --features gpu -- --test-threads=1`: 1003 / 0 / 3;
- `cargo +1.100.1 clippy --all-targets -D warnings` (z gpu i bez), `fmt --check`: czyste;
- `cargo +1.88 check --locked --all-targets`: renderer (z gpu i bez) i client OK;
- `tools/web_compare/run.sh all`: medium 71/71 PASS, high 71/71 PASS, 0 FAIL;
- `rust-port/client`: clippy OK, testy 36 / 0;
- `src-tauri` `--features gpu3d` (opt-level 1, REQUIRE_GPU=1, serial): 380 / **1** / 11;
- `node tools/check-web-compare-high.mjs` OK; `web-compare-pin.test.mjs` 3/3; `git diff --check` czyste;
- `node tools/bramki-przed-push.mjs`: patrz sekcja niżej.

Negatywne "stary model zamiast nowego":
- dane: `the_old_model_instead_of_the_new_one_is_a_difference` czerwone porównanie dla każdej z 11;
- obraz: `STONE_PIN=` (web ze starymi modelami), sceny `unit_set_a c d e`: w medium i w high
  padają dokładnie 22 ROI (model i kolor gracza tych 11 jednostek), pozostałe przechodzą.

Kolory gracza: test danych porównuje materiały dla dwóch właścicieli, a ROI `#owner`
przechodzą w medium i high.

Uwaga: medium `Taran#owner` ma SSIM 0.9015 przy progu 0.9 (deterministyczne, mały margines).

## Bramki przed pushem

Końcowy przebieg na `9acf0818f` (baza domyślna): 17 zielonych, 0 czerwonych, `actionlint`
NIE SPRAWDZONO (brak narzędzi), więc wynik skryptu to „NIEPEŁNY” (kod 2). Wcześniejszy przebieg
na `5569a34d3` pokazał czerwone `i18n-kod-en` (13 trafień w komentarzach), poprawione
w `1d1fd73f6`. Bramki długie i tylko CI nie były uruchamiane przez ten skrypt.

## BLOKADY

`src-tauri/src/gpu3d/runtime.rs`, test `large_map_draw_list_is_cached_and_frames_match`:
asercja `(400..=600).contains(&batches)` dostaje teraz **211 partii**. Na `68d4d78ca` test
przechodzi (sprawdzone na czystej kopii). Przyczyna: web scalił modele (np. Wojownik 87 -> 2
meshe), port robi to samo. CI `tauri-gpu3d` uruchamia się na `rust-port/renderer/**`, więc
byłby czerwony.

`src-tauri` jest poza allowlistą, więc go nie zmieniłem. Potrzebna jedna linia:

```rust
(150..=600).contains(&batches) && draws <= batches,
```

Sprawdziłem tę zmianę tymczasowo (cofnięta kopią pliku): cały test przechodzi.

RUNDY: 1/10
NASTĘPNY KROK: orkiestrator rozszerza allowlistę o ten jeden test (albo zleca poprawkę osobno),
potem Evaluator; do oceny także zmiana metody porównania w `unit_set_*`.
DEPLOY/PUSH: NIE WYKONANO
