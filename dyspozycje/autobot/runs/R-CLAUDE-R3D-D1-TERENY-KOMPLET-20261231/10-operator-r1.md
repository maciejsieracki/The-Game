STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-TERENY-KOMPLET-20261231
GOAL: Każdy rodzaj terenu ma w porcie ROI barwy i wysokości zgodne z webem.

# Operator, runda 1

Pin web: 07d2fbd72f758705f8e1d59cc4968027ffbafe75. Start: a110e4a22 (fde9d47a6 + dispatch), drzewo czyste.

## Tabela PRZED (rodzaj terenu, barwa i wysokość web, stan sprawdzania)

Styl gry to `roblox`. Pliki: `gra/src/render/mapRenderStyle.ts` (mRS), `gra/src/render/scene.ts`.
Barwa pryzmu to `material.color` (mRS:516-525) razy barwa instancji (`scene.ts:2319-2335`: odcienie
łąki i równiny `:207-208`, blend i jitter `:485`, `:210`; płytkie morze bez blendu). Wysokość to
`terrainVisualForStyle` (mRS:230), które nadpisuje `yOffset` z `ROBLOX_TERRAIN_VIS` (mRS:216-226)
szczytem z `TERRAIN_SURFACE_Y` (mRS:189-197).

| rodzaj | barwa (mRS) | szczyt | wysokość pryzmu | co go sprawdzało przed tematem |
|---|---|---|---|---|
| laka | 0x94bf78 :520 | 0.46 :192 | 0.38 :220 | cała klatka `terrain`; jako podłoże obiektów w innych scenach |
| rownina | 0xb0ca7e :521 | 0.46 :193 | 0.40 :221 | jak wyżej |
| pustynia | 0xe0c88e :522 | 0.46 :194 | 0.42 :223 | jak wyżej; ROI oaz i wydm, nie terenu |
| wzgorza | 0x7ea872 :523 | 0.64 :195 | 0.42 :224 | jak wyżej; ROI obiektów na wzgórzu |
| gory | 0x9da8b4 :524 | 0.78 :196 | 0.46 :225 | jak wyżej; ROI obiektów na górze |
| plytkie_morze | 0x82c8e0 :519 | 0.18 (rysowany; `scene.ts:2265`, tabela :191 mówi 0.22) | 0.30 :219 | ROI `shore@` i warstw brzegu; bez ROI wysokości |
| morze | 0x5594ad :517 | 0.18 :190 | 0.30 :217 | cała klatka; sąsiad w ROI `shore@` |
| polarny | 0xeef2f8 :525 | 0.46 :197 | 0.36 :226 | tylko cała klatka; nazwy `Polarny` nie było w teście porównania |

Braki: żaden rodzaj terenu nie miał pary ROI barwy i ROI wysokości. Dodatkowo ląd przy płytkim
morzu opada o 0.045 (`scene.ts:2256-2260`); port robi to samo.

## Zmiany

ZMIANY/COMMIT: 57fddb7004fb4c790b014d71ef012ab586a95ae9 (gałąź claude-wip/d1-tereny), 6 plików:

- `rust-port/renderer/tests/gpu_web_compare/terrain_kinds.rs` (nowy): sceny `terrain_flat`
  (laka, rownina, pustynia, polarny, każdy sam w morzu), `terrain_relief` (wzgorza, gory w morzu),
  `terrain_water` (plytkie_morze, morze w pierścieniu lądu polarnego); ROI `color@<rodzaj>` i
  `height@<rodzaj>`; negatywy; dwa testy kompletności bez GPU.
- `tests/gpu_web_compare.rs`: podpięcie modułu, sceny na końcu `SCENES`.
- `tools/web_compare/entry.ts`: `checkTerrainKinds` (rodzaje z ROI = `TerenBazowy` weba; szczyt i
  barwa pryzmu każdego heksa testowego równe webowi, tolerancja 1e-5).
- `tools/web_compare/run.sh`: nazwy na końcu `ROI_SCENES`, opis zmiennych. `README.md`: sekcja
  "Terrain kinds".
- `.github/workflows/rust-renderer.yml`: trzy sceny na końcu listy kroku high.

`src/` bez zmian, progi bez zmian.

## Kryteria końca

1. ROI wszystkich 8 rodzajów: `run.sh` medium i high dla 90 scen, rc 0. 16 ROI terenu PASS w obu
   jakościach. Najwyższe MAE ROI: medium 0.22 (`height@plytkie_morze`), high 1.78 (`height@polarny`);
   próg 8. Ramki kamery i trójkąty terenu zgodne.
2. Kompletność: po usunięciu polarnego z układu sceny (mutacja cofnięta kopią pliku) oba testy
   `terrain_kinds::*` są czerwone, `run.sh` kończy z rc 101. `drop:polarny` i `drop:gory` w
   przeglądarce: "kinds without a colour and a height ROI".
3. Negatywy (tylko klatka Rust, `WEB_COMPARE_TERRAIN_ROI_ONLY=1`, medium i high). Cała klatka
   PASSuje każdy z nich, czerwone są tylko ROI zepsutego heksa:

| negatyw | zakres | czerwone ROI |
|---|---|---|
| `color:<r>=<inny>` | 9 par, w tym polarny=gory i polarny=laka | `color@r` i `height@r`; przy wzgorza tylko `color@` |
| `swap:<r>=<inny>` (zamiana terenu) | 9 par, wszystkie 8 rodzajów | `color@r` i `height@r` |
| `height:<r>=±0.04` | 8 rodzajów, obie strony | `height@r` (wzgorza, gory częściowo też `color@`) |
| `height:<r>=±0.02` | 8 rodzajów | jak wyżej; wyjątek: pustynia w high przechodzi |
| `height:polarny=-0.01` bez `ROI_ONLY` | dokładne porównanie | błąd strony web "top: web 0.46, Rust 0.45" |
| `color:morze=plytkie_morze` bez `ROI_ONLY` | dokładne porównanie | błąd strony web "colour" |

4. Różnic w rendererze nie znaleziono: dokładne porównanie 8 pryzmów zgadza się z webem (1e-5),
   klatki scen terenu w medium MASKED MAE 0.02. Pomiar przed równa się pomiar po.
5. 87 dotychczasowych scen medium i 87 high: `rust.png` identyczne bajtowo z bazą (0 różnic).

Klatki obejrzane (web, rust, diff): trzy sceny w medium i high oraz negatywy swap polarny=gory i
height polarny -0.04.

## Samooszukiwanie: co sprawdzono

- Pierwsza wersja `height@` (nad tylnym wierzchołkiem) dawała fałszywą czerwień na rownina
  (SSIM 0.70 od 2 pikseli krawędzi). ROI przeniesione na tylną lewą krawędź, rozmiar 24x16.
- Pierwsza wersja miała łąkę w tylnym rzędzie (ciemny odcień): w high `height:laka=±0.04`
  przechodziło. Po zamianie miejsc z równiną łapie ±0.02.
- ROI nie leżą w nakładaniu dwóch pryzmów o różnym terenie na tej samej wysokości: barwa wewnątrz
  ściany, wysokość na krawędzi z różnicą wysokości (ląd/morze, woda/pierścień lądu).
- Test sprawdza też, że żadna chmura nie zasłania ROI.

## Uwagi

- ROI nie widzi błędu ±0.01 wysokości ani (w high) ±0.02 na pustyni; łapie to tylko dokładne
  porównanie w `entry.ts`. Drobnych różnic barwy (kilka poziomów) przez ROI nie mierzono; dokładne
  porównanie ma tolerancję 1e-5.
- Dokładne porównanie obejmuje pryzmy, nie bryły wzgórz i gór ani warstwy brzegu.
- CI ma inną Mesę: zapas mierzony tylko lokalnie (Mesa 25.2.8). Najniższe SSIM ROI terenu:
  high 0.967, medium 0.981, próg 0.9.

## Bramki

TESTY:
- renderer `cargo test` bez cech: 866 passed, 0 failed, 2 ignored.
- renderer `cargo test --features gpu -- --test-threads=1`: 1017 passed, 0 failed, 3 ignored, 0 SKIPPED.
- `cargo +1.100.1 clippy --all-targets -D warnings` (bez cech i gpu): czysto; `cargo fmt --check`: OK.
- `cargo +1.88 check --all-targets` (bez cech i gpu): OK.
- `run.sh all` medium i high (osobne CARGO_TARGET_DIR): rc 0, 90/90 PASS.
- `actionlint rust-renderer.yml`: rc 0; `check-web-compare-high.mjs`: rc 0 (90 w SCENES, 90 w high).
- `bramki-przed-push.mjs` (szybkie): wszystkie uruchomione zielone, w tym i18n-kod-en; `actionlint`
  w bramce "NIE SPRAWDZONO" (brak shellcheck), więc WYNIK: NIEPELNY; `--plan` wykonany.
- `git diff --check`: OK.
- Pominięte: src-tauri gpu3d i rust-port/client (`src/` bez zmian); quality low dla nowych scen
  (dispatch wymaga medium i high); CI.

BLOKADY: brak.
RUNDY: 1/10.
NASTĘPNY KROK: Evaluator.
DEPLOY/PUSH: NIE WYKONANO.
