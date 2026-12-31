STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-RUST-MODELE-KAMIEN-20261230
GOAL: modele epoki kamienia w rust-port/renderer wyglądają 1:1 jak nowe modele web z a3e12ef35.

Evaluator, runda 2. Oceniany commit `8134769a08ee4b3d607f361e5958f3acd2d8f9c2`, baza `68d4d78ca`.
Port modeli spełnia kryteria końca. Bramki powtórzyłem i są zielone. Zostają trzy drobne wady
(jedna luka w testach i dwie drobne), do naprawy przez Obronę przed Final Control.

## Zakres diffu

`68d4d78ca..8134769a0`: 101 plików. Wszystko mieści się w allowliście z dopisków:
`rust-port/renderer/**`, `.github/scripts/web-pins.tsv` (jeden wiersz), `.github/workflows/rust-renderer.yml`
(tylko komentarz), katalog runu, `src-tauri/src/gpu3d/runtime.rs` (jedna asercja i komentarz).
`gra/**` bez zmian.

## Kryteria końca

| kryterium | wynik |
|---|---|
| 11 jednostek przeportowane | TAK. `unit_catalog.json`: względem bazy zmieniło się dokładnie 11 wierszy, tych 11 jednostek. |
| dane bez ręcznie przepisanych liczb | TAK. `units_kamien.json` wygenerowałem z czystego `a3e12ef35`: bajt w bajt (sha256 `c3615aef…`). `unit_catalog.json` wygenerowałem przez `build-web.sh`: bajt w bajt. |
| pozostałe jednostki bez zmian | TAK. 66 wierszy równych bazie. Od czystego `a3e12ef35` różni się tylko Falanga (zmiana innego commita, poza tematem). |
| `unit_catalog_replaced.json` | TAK. 11 wierszy równych buildowi `STONE_PIN=` i bazie. |
| negatyw "stary model" (obraz) | TAK. `STONE_PIN=`, sceny `unit_set_a c d e`: 22 ROI FAIL w medium i 22 w high (model i właściciel 11 jednostek). |
| czułość testu danych | TAK. Mutacja M1 (jeden bit koloru włosów w `zulu_taran.rs`): `unit_catalog` i `units_kamien_web_parity` czerwone. |
| kolory gracza | TAK. Test danych porównuje dwóch właścicieli, ROI `#owner` przechodzą. |
| zrzuty web/Rust | TAK. 22 pliki. Obejrzałem 11 (po jednym na jednostkę), różnic w modelach nie widzę. |

Nie regenerowałem samodzielnie `unit_core.json`, `battle3d/*.json` ani `repin3d/a4,a5.json`.
Sprawdziłem je tylko przez testy, które przechodzą.

## TESTY (własny worktree, `8134769a0`)

| bramka | wynik |
|---|---|
| renderer `cargo test` | 858 / 0 / 2 |
| renderer `--features gpu`, serial, `REQUIRE_GPU=1` | 1003 / 0 / 3 |
| renderer clippy 1.100.1 (bez i z gpu), `fmt --check` | czyste |
| `cargo +1.88 check --all-targets` (renderer bez i z gpu, client) | OK |
| `rust-port/client` clippy | czyste (testów clienta nie powtarzałem, temat nie zmienia clienta) |
| `run.sh all` medium | 71/71, 1109 ROI, 0 FAIL |
| `run.sh all` high | 71/71, 1139 ROI, 0 FAIL |
| `src-tauri --features gpu3d` (opt-level 1, serial) | 381 / 0 / 11 |
| `src-tauri` clippy (domyślne i gpu3d), `fmt --check` | czyste |
| `check-web-compare-high.mjs`, `web-compare-pin.test.mjs` (3/3), `web-pins.test.sh`, `check-web-pins-ci.test.mjs` (9/9), `git diff --check` | OK |
| `bramki-przed-push.mjs` (po `npm ci`) | 17 zielonych, 0 czerwonych, actionlint niesprawdzony (kod 2) |

Uwaga o środowisku: pierwszy przebieg testów i clippy `src-tauri` zabił OOM-killer (pamięć dzielona
z innymi sesjami). Powtórka przeszła w całości.

Liczby zgadzają się z raportem Operatora, także medium `Taran#owner` SSIM 0.9015 (próg 0.9)
i najgorsze ROI high z README (0.940 / 0.976 / MAE 1.26).

## Zmiana metody porównania `unit_set_*` (odwrócona rasteryzacja): akceptuję

- Bez odwrócenia w high padają dokładnie te ROI z raportu: 5 `#owner` (Taran 0.8116,
  Zulu 0.8756, Rydwan 0.8909, Wojownik 0.8978, Estólica 0.9151).
- Piksele płaskie różnią się od web prawie tak samo mało w obu wariantach (MAE 0.01-0.04).
  Różnica siedzi na krawędziach (MAE 0.4-0.5 z odwróceniem, 2.2-2.5 bez), średnia ze znakiem
  się nie zmienia. To zgadza się z układem próbek MSAA, a nie z błędem geometrii lub cieniowania.
- Progi bez zmian, negatyw nadal czerwony.
- Do wiadomości Final Control i właściciela: okno gry nie odwraca obrazu, więc w high krawędzie
  w oknie nie są piksel w piksel takie jak w web. Sceny `unit_set_*` mierzą model, nie układ próbek.

Asercja `150..=600` w `src-tauri` jest zgodna z dopiskiem rundy 2. Zmiany w istniejących testach
(`units_kamien`, `units_braz`, `unit_core`, `view_unit_owners`) nie gubią żadnej jednostki:
usunięte przypadki są sprawdzane w `units_kamien`, a `records[].sigPl/sigEn` nadal w
`unit_core_model_rule.rs`.

## Ustalenia do naprawy

1. Nowe zachowanie renderera nie ma testu na drodze okna ani dla przycinania scalonych siatek.
   - `rust-port/renderer/src/gpu/draw.rs:2182` (`render_batches_persistent_target`, droga okna
     `src-tauri`): po zastąpieniu `colour_indices` przez `b.indices` testy renderera z gpu i test
     `large_map_draw_list_is_cached_and_frames_match` nadal przechodzą.
   - `rust-port/renderer/src/gpu/part_lod.rs:106` (przycięcie do prefiksu części): po usunięciu
     `truncate` `cargo test --features gpu` daje 1003 / 0.
   - Dla porównania: droga `draw.rs:1617` jest pilnowana przez sceny `unit_set_*` (po usunięciu
     padają 6 ROI w medium i 4 w high), choć żaden test `cargo` jej nie łapie.
   - Poprawka: test gpu, w którym partia z `figure_lod` (daleka wersja wyraźnie inna) narysowana
     przez `render_batches_persistent_target` daje ten sam obraz co `render_batches_with`, z bliska
     i z daleka; test `unit_batches_lod` na scalonej siatce, sprawdzający długość `indices` równą
     `ends[keep-1]` dla pośredniego progu.
2. `rust-port/renderer/tests/fixtures/units_kamien/gen.ts:5`: nagłówek podaje node `v22.22.0`,
   a referencja i README `v22.24.0`. Poprawić nagłówek (dane bez zmian).
3. `rust-port/renderer/tools/web_compare/build-web.sh:31`: `PIN=a3e12ef35 STONE_PIN=` na świeżym
   katalogu kończy się kodem 2 z komunikatem "has the overlay; use a fresh work dir", bo sam pin
   zawiera `kamien-roblox-g1.ts`. Poprawka: warunek ma działać tylko, gdy `$PIN` nie ma tego pliku
   (`git cat-file -e "$PIN:gra/src/render/kamien-roblox-g1.ts"`).

## Uwagi bez obowiązku naprawy

- `part_lod.rs:106` przycina `indices` także dla przebiegu cienia, a web w cieniu rysuje całość
  (`onBeforeRender` nie działa w przebiegu cienia). Dotyczy części poniżej 3 px, a okno nie używa
  dziś `unit_batches_lod`, więc efekt jest pomijalny.
- Integracja: próbny `git merge-tree` z lokalnym `origin/rust-port-wip/civ3-claude-20261220`
  (`8634842ed`, bez fetch) daje 5 konfliktów: `rust-renderer.yml`, `gpu/rivers.rs`,
  `tests/gpu_web_compare.rs`, `tools/web_compare/README.md`, `run.sh`. Po scaleniu powtórzyć bramki.

Po bramkach usunąłem swój worktree, `.target` i katalogi bundli. Mutacje cofnięte przed usunięciem.
Kodu nie zmieniałem, nic nie commitowałem (ten raport jest niezacommitowany).

ZMIANY/COMMIT: brak zmian w kodzie; ten raport.
BLOKADY: brak.
RUNDY: 2/10
NASTĘPNY KROK: Obrona naprawia ustalenia 1-3, potem Final Control.
DEPLOY/PUSH: NIE WYKONANO
