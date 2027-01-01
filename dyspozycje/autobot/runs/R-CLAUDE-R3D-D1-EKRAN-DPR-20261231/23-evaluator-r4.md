# EVALUATOR R-CLAUDE-R3D-D1-EKRAN-DPR-20261231, runda 4

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-EKRAN-DPR-20261231 (D1 RENDERER, poz. 63 EKRAN-SKALOWANIE-DPR)
GOAL: przy skalowaniu ekranu 1,25, 1,5 i 2 obraz portu ma te same rozmiary linii, etykiet i ikon co web i pilnuje tego stała kontrola.

## Werdykt

Wszystkie pięć kryteriów końca jest spełnionych na `4c4c42d421c53445c6ee139eda52e1ff1675227d`, zmierzone od nowa we własnym worktree. Liczby z raportu Operatora (runda 4) zgadzają się z moimi. Została jedna drobna wada: nieprawdziwe zdanie w komentarzu `entry.ts`, powstałe po scaleniu wip. Nie zmienia żadnej klatki ani wyniku bramki.

## ZMIANY/COMMIT

- Oceniany commit: `4c4c42d421` (scalenie `354a59e7b0` z wip `8a8d6d0ba0` i poprawka lintu w `hidpi.rs`). Baza z dispatchu `311ac2a5c` jest przodkiem.
- `git diff --name-only 8a8d6d0ba0 4c4c42d421`: 17 plików (`rust-renderer.yml`, `tests/gpu_web_compare.rs`, `tests/gpu_web_compare/hidpi.rs`, `tools/web_compare/{README.md,entry.ts,render-web.mjs,run.sh}` i 10 plików runu). Poza allowlistą: nic. `renderer/src`, `src-tauri`, `gra/`, `compare.mjs` (progi) bez zmian.
- Cały diff tematu przeczytany. `git show --remerge-diff 354a59e7b0` (yml, `gpu_web_compare.rs`): rozwiązanie zachowuje obie strony. `SCENES`, `ROI_SCENES` i lista high to lista bazy plus 3 `hidpi_*` na końcu; 107 scen.
- Nie poprawiałem kodu i nie commitowałem.

## Kryteria końca (pomiar własny)

| Kryterium | Pomiar | Wynik |
|---|---|---|
| K1. Sceny przy 1,25 / 1,5 / 2, medium i high rc 0, progi bez zmian, ROI na linię, etykietę, ikonę | `run.sh all` medium i high: rc 0, 107/107. Po 17/17 ROI PASS. Klatki web i Rust (nagłówki PNG): 800x500, 960x600, 1280x800. Obejrzałem `web.png` i `rust.png`: `hidpi_half` medium i `hidpi_double` high, układ, plakietki, linie i ikony się pokrywają | spełnione |
| K2. Test danych celu renderowania i płócien, także z limitem `pixelRatioMax` | Log stron: płótna 218x60/205x60, 261x72/246x72, 348x96/328x96; "90 buffer sizes and 18 badge tables equal" w każdej scenie, medium i high. Mutacje produkcyjnego kodu czerwone (niżej) | spełnione |
| K3. Negatywy czerwone | `canvas`, `frame`, `no-lines` x 3 sceny x medium i high: `run.sh` rc 1. Ręczne `compare.mjs` z dobrą klatką weba: rc 1 we wszystkich 18 przypadkach | spełnione |
| K4. Różnice w rendererze naprawione z pomiarem; różnice okna opisane z miejscem | Sceny przechodzą przy niezmienionym `renderer/src`, więc w mierzonym zakresie nie ma czego naprawiać. README "Difference in the window": sprawdziłem `scene.rs:415`, `:656`, `:1651`, `mod.rs:944`, `runtime.rs:285-306`, `stat_chips.rs:137`, `keys.rs:181`, wszystkie wskazują opisany kod. `git grep` w `gra/src` na pinie nie pokazuje innych zależności od skali niż wymienione w r1 (brak CSS2D, Points, LineMaterial, `sizeAttenuation`) | spełnione |
| K5. Skala 1 bajtowo jak baza; czas CI podany | Baza `8a8d6d0ba0` w osobnym worktree i targecie, `cmp` dla 104 scen: `rust.png`, `web.png`, `map.json`, `scene.json` 104/104 identyczne w medium i high; `rust_lit`/`rust_dark` 3/3 i 19/19. Czas lokalny (baza i HEAD równolegle): medium 1546 s wobec 1577 s (+31 s), high 1259 s wobec 1285 s (+26 s); README podaje około +27 s i +35 s. Na runnerze CI niezmierzone | spełnione |

### Sceny `hidpi_*`

| Scena | medium MAE / SSIM, najgorsze ROI | high MAE / SSIM, najgorsze ROI |
|---|---|---|
| quarter (1,25) | 0,16 / 0,9930, 0,9336 `line:12#1` | 0,51 / 0,9901, 0,9337 `line:7#0` |
| half (1,5) | 0,18 / 0,9906, 0,9634 `stack:101` | 0,44 / 0,9912, 0,9329 `line:7#0` |
| double (2) | 0,14 / 0,9937, 0,9082 `line:7#0` | 0,36 / 0,9917, 0,9372 `line:7#0` |

Liczby w komentarzu `rust-renderer.yml` są aktualne. Referencja: SwiftShader (medium), llvmpipe z 4 próbkami (high).

### Negatywy, ROI FAIL z 17 (ręczne porównanie)

| Negatyw | medium | high |
|---|---|---|
| `canvas` | 2 (`name@7`, `name@12`) w każdej scenie | 2 w każdej scenie |
| `frame` | 16 | 14, 14, 15 |
| `no-lines` | 4 (`line:*`) | 4 |

Próg całej klatki przechodzi we wszystkich negatywach, łapią je ROI i porównanie rozmiarów.

### Mutacje własne kodu produkcyjnego (`hidpi_half`, medium; każda cofnięta z kopii)

| Mutacja | Wynik |
|---|---|
| `badge_pixel_ratio` zawsze 1 (`raster/atlas/scale.rs`) | rc 1, `badge 7 web 261x72 rust 174x48` |
| `zoom_pixel_ratio` bez `pixel_ratio_max` (`gpu/quality.rs`) | rc 1, `buffer dpr 1 low level 1 web 544x340 rust 640x400` |
| `effective_pixel_ratio` przycina dpr do 1 (`core/zoom_lod.rs`) | rc 101, asercja marginesu krawędzi tabliczki (`hidpi.rs:471`) |

## Ustalenie do poprawy

1. `rust-port/renderer/tools/web_compare/entry.ts:861-862`: komentarz `holdLineWidth` mówi "at pixel ratio 1 (every other scene) three.js asks for 1 itself". To nieprawda po scaleniu wip: sceny `zoom_*` mają `devicePixelRatio` 2 (`tests/gpu_web_compare/zoom.rs:70` `DPR = 2.0`, `:475` `"dpr": DPR`), a na bliższych poziomach rysują przy pixel ratio powyżej 1 (README od linii 2718: bufor 1920x1200, 1632x1020, 1248x780 przy oknie 960x600). Skutku w klatkach nie ma: sonda na `zoom_one_near` w high nie odnotowała żadnego wywołania `gl.lineWidth` (scena nie rysuje linii; pozostałych `zoom_*` nie sondowałem, używają tej samej mapy). Oczekiwana poprawka, sam komentarz: np. "Held at 1 in the `hidpi_*` scenes only: at pixel ratio 1 three.js asks for 1 itself, and the `zoom_*` scenes (`dpr` 2) draw no lines."

## Uwagi bez poprawki w tym temacie

1. Okno `src-tauri` nadal maluje płótna plakietek miast w skali 1 (rozmyte nazwy przy 1,25, 1,5 i 2). To poza allowlistą, opisane w README. Potrzebny osobny temat.
2. Wip przesunął się: `origin/rust-port-wip/civ3-claude-20261220` to teraz `14f628afb0` (w trakcie pomiaru był `f8f416132c`, 145 commitów po `8a8d6d0ba0`). Dla `f8f416132c`: `git merge-tree` z `4c4c42d421` bez konfliktów, `rust-port/renderer` i `rust-renderer.yml` bez zmian po stronie wip. Po scaleniu odwołanie README `gpu3d/mod.rs:944` wskaże `:972`, a `runtime.rs:285-306` przesunie się na `:288`.
3. `shellcheck-sledzone` (SC2337, `.github/scripts/apt-install.sh:33`) jest czerwony także na samej bazie `8a8d6d0ba0`; plik poza allowlistą.

## TESTY

| Bramka | Wynik |
|---|---|
| renderer `cargo test --locked`, `--test-threads=1` | rc 0, 871 passed, 0 failed, 2 ignored |
| renderer `cargo test --features gpu`, `REQUIRE_GPU=1` | rc 0, 1023 passed, 0 failed, 3 ignored, 0 SKIPPED |
| clippy 1.100.1 `-D warnings`, bez cech i `gpu` | rc 0 |
| `cargo fmt --check` (stable i 1.100.1) | rc 0 |
| `cargo +1.88 check --all-targets`, bez cech i `gpu` | rc 0 |
| `run.sh all` medium i high | rc 0, 107/107 (baza 104/104) |
| `actionlint` (wszystkie workflow) | rc 0 |
| `check-web-compare-high.mjs` i jego test | rc 0, 107/107, 0 wyjątków |
| `check-new-code-en.mjs --base 8a8d6d0ba0` | 0 trafień |
| `git diff --check 8a8d6d0ba0 HEAD` | rc 0 |
| strażniki node z planu bramek (pin, cargo-locked, msrv, lint coverage, ignorowane, testy po lincie, test-sh) i `clean-test-binaries.test.sh` | rc 0 |
| `shellcheck-sledzone` (0.12.0) | czerwony, tak samo na bazie |

Nie uruchamiałem: `src-tauri --features gpu3d` i `rust-port/client` (temat nie zmienia `src`; dispatch wymaga ich po zmianie `src`), bramek długich `--pelne`, natywnej aplikacji.

BLOKADY: brak.
RUNDY: 4/10.
NASTĘPNY KROK: Obrona: ustalenie 1 (sam komentarz; wystarczą lekkie bramki i `run.sh` dla `hidpi_*`), potem Final Control i integracja przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO.

Sprzątanie: własne worktree (ocena i baza) oraz katalogi budowania i `wt-dpr/.target` usunięte. Logi zostały w `/tmp/claude-0/s/218333677448/scratchpad/eval-dpr-r4-logs/`.
