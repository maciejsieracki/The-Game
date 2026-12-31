STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SCENA-CUDA-RUINA-20261230
GOAL: Ruina każdego cudu wygląda na mapie portu jak w webie i pilnuje tego stała scena.

## ZMIANY/COMMIT

Commit `24ec95c3a703b43697bd0b918a21fcc48100b0f3` (gałąź `claude-wip/d1-scena-cuda-ruina`, na `bc5c5f842`). Kod renderera (`src/`) bez zmian, bo różnic portu nie znalazłem.

- `rust-port/renderer/tests/gpu_web_compare/ruins.rs` (nowy): sceny `wonder_ruins` (7 cudów), `wonder_ruins_b` (6), `wonder_ruins_c` (6).
- `rust-port/renderer/tests/wonder_ruin_sets/mod.rs` (nowy): lista cudów scen, wspólna dla scen i testu danych.
- `rust-port/renderer/tests/wonders_web_parity.rs`: test `ruins_are_bit_identical_to_web`.
- `rust-port/renderer/tests/fixtures/wonder_ruins/` (nowe): `gen.ts`, `build.mjs`, `ruins.json` (z weba pinu 07d2fbd72), README.
- `rust-port/renderer/tools/web_compare/`: `entry.ts` (`sc.ruins`), `engine_inputs` (żądanie `wonders`), `run.sh` (3 sceny na końcu listy ROI), README.
- `rust-port/renderer/tests/gpu_web_compare.rs` i `.github/workflows/rust-renderer.yml`: 3 sceny dopisane na końcu list, liczby 71 → 74 i opis.

## NAJPIERW: (a) jak web robi ruinę i to samo w porcie

Web, pin 07d2fbd72:

- Stan: `wonderIsRuin` = epoka właściciela > `absolut` cudu (`main.ts:4199-4203`). `placedWonderSnapshot` (`:4205-4210`) daje `ruin` do `wonderRenderer.sync` z `civColorFn` (`:4316`).
- Model: zmienia się tylko kolor. `grey` (`render/wonderModels.ts:17-26`) liczy na każdym kanale `0.45*c + 0.55*średnia`. Przechodzi przez nie `m()` (`:28-30`) dla 20 materiałów (`:430-451`) i dla baneru właściciela (`:420-425`, `:481`).
- Geometria, skala, pozycja i flagi cienia się nie zmieniają.
- Zmiana stanu zmienia `visualKey`, więc model budowany jest od nowa (`wonderRenderer.ts:82`).

Port robi to samo:

- `grey` / `mat`: `src/models/wonders/builders.rs:133`, `:146`.
- `build_wonder_model`: `:968`.
- Ścieżka okna gry: `view::WonderInputs::sync` (`src/view/cities.rs:465`), potem `WonderRenderer::sync`, potem `WonderBatchCache` z kluczem zawierającym `visual_key` (`src/gpu/object_cache.rs:104`).

Szarzenie jest jedno dla wszystkich cudów. Materiały per cud (`wonderModels.ts:454-472`), każdy dodatkowo z banerem:

| cud | materiały | cud | materiały |
|---|---|---|---|
| piramidy | sand, gold | ziggurat | mud, stone |
| wielka_stela | stone, gold | mundo_perdido | stone, gold |
| wiszace_ogrody | brick, leaf, water | terakotowa_armia | clay, earth |
| wyrocznia | stone, gold | koloseum | stone, sand, dark |
| roquepertuse | earth, wood, thatch, stone | dur_sharrukin | wall, mud |
| stupa_sanchi | white, gold | brama_narodow | stone, gold |
| petra | rock, cave | palac_weiyang | red, roof, gold |
| hamonga | stone | yerkapi | earth, stone |
| kolos | bronze, stone, water, gold | posag_peruna | wood, iron |
| osada_aschaffenburg | earth, wood, thatch, stone, water | | |

## NAJPIERW: (b) co dziś daje czerwień

Nic. Przed zmianą:

- `wonders_web_parity` (fixtures z `edb8fb56`; `wonderModels.ts` i `wonderRenderer.ts` są identyczne z pinem) obejmował `ruin=true` i był zielony.
- Scena miała tylko jedną ruinę (`koloseum` w `wonders_d`) i nie miała negatywu „cud cały”.
- Nowy test z pinu (33 488 liczb, 0 różnic) i nowe sceny są zielone na niezmienionym rendererze.

## TESTY

### Sceny ruin (kryterium 1)

`run.sh` na 3 scenach: medium rc 0, high rc 0, progi bez zmian.

| scena | medium MAE / BAD% / SSIM | high |
|---|---|---|
| wonder_ruins | 0.13 / 0.02 / 0.9864 | 0.23 / 0.00 / 0.9909 |
| wonder_ruins_b | 0.15 / 0.01 / 0.9847 | 0.18 / 0.00 / 0.9928 |
| wonder_ruins_c | 0.15 / 0.02 / 0.9849 | 0.20 / 0.00 / 0.9924 |

- Stan ruiny liczy silnik (`wonder_views_with_era`): właściciele w epoce 3, potem 7, na tym samym rendererze. Cache partii musi się przebudować (asercja w scenie).
- Web liczy `ruin` i kolory własnymi modułami z tego samego żądania.
- Klatki weba i portu obejrzałem obok siebie w obu jakościach: ruiny wyglądają tak samo, a „cud cały” jest widocznie inny.

### Test danych (kryterium 2)

`ruins_are_bit_identical_to_web`: 19 cudów stojących, potem 19 ruin, bit w bit z webem pinu. Obejmuje kolejność w scenie, klucze, pozycję, skalę, geometrię, macierze świata, flagi cienia i wszystkie właściwości materiałów. Liczby pochodzą z fixture wygenerowanej kodem weba.

### ROI i negatywy (kryterium 3)

Stan po Obronie r1 (zarzut 1, `12-obrona-r1.md`); pierwotne ROI (41, `accent:` tylko dla 3 cudów) nie wykrywały niezszarzonego korpusu 14 cudów.

ROI: `ruin:<id>`, `banner:<id>` dla każdego cudu i `accent:<id>` dla każdego poza hamonga. Razem 56, wszystkie zielone w poprawnym przebiegu w obu jakościach.

| negatyw (`all`) | czerwone ROI (medium i high) | cudy bez czerwonego ROI |
|---|---|---|
| brak ruiny (`WEB_COMPARE_DROP_LABEL`) | 56/56 | 0 |
| cud cały (`WEB_COMPARE_KEEP_INTACT`) | 34/56 (`accent:` 18, `banner:` 16) | 0 |
| korpus niezszarzony, baner szary (`WEB_COMPARE_KEEP_BODY`) | 20/56 (`accent:` 18, `banner:` 2) | hamonga (sam `stone`; pilnuje go test danych) |
| inny model (`WEB_COMPARE_SWAP_LABEL=all=next`) | 56/56 | 0 |

Sprawdziłem też mutacje portu (cofnięte przez kopię pliku):

- Wyłączone szarzenie: test danych czerwony (1862 różnice), sceny ruin czerwone (19 ROI).
- Cache partii bez `visual_key`: scena pada na asercji przebudowy (1 zamiast 2).

### Kryterium 4

Różnic portu nie ma, więc nie ma pomiaru „po poprawce”.

### Dotychczasowe sceny (kryterium 5)

- `run.sh all`: medium rc 0 (74 sceny, 600 s), high rc 0 (74 sceny, 780 s), 0 pominięć.
- 71 klatek Rust identycznych bajtowo z bazą `91c8e5ac4`: 71/71 medium i 71/71 high.

### Bramki

| bramka | wynik |
|---|---|
| `cargo test` bez cech | 859 zaliczonych, 0 błędów, 2 pominięte |
| `cargo test --features gpu --test-threads=1` | 1003 / 0 / 3 |
| clippy 1.100.1 `-D warnings` (obie konfiguracje, także engine_inputs) | rc 0 |
| `cargo fmt --check` | rc 0 |
| `cargo +1.88 check` (renderer, engine_inputs) | rc 0 |
| actionlint z shellcheck, `check-web-compare-high.mjs` (74/74), `git diff --check` | rc 0 |
| `bramki-przed-push.mjs --base 91c8e5ac4` | wszystkie uruchomione zielone, w tym i18n-kod-en; rc 2 przez 3 bramki niesprawdzone |

Niesprawdzone w skrypcie bramek:

- `actionlint` (brak shellcheck w PATH skryptu); uruchomiłem go osobno z shellcheck, rc 0.
- `frontend-v2-szybkie` i `frontend-v2-newgame-rust-path` (brak `node_modules`). Frontendu nie ruszałem; bramki wybrała sama zmiana workflow.

Długich bramek z planu (client, src-tauri) nie uruchamiałem, bo `src/`, `client` i `src-tauri` się nie zmieniły.

## UWAGI DLA EVALUATORA

1. ROI całego modelu `ruin:` zostaje zielone dla cudu całego i dla korpusu niezszarzonego, bo szary kamień prawie się nie zmienia. Korpus ocenia `accent:`.
2. Najwęższe marginesy `accent:` (próg MAE 8, medium / high): yerkapi 8.67 / 8.65, koloseum 8.81 / 9.91, ziggurat 9.25 / 9.02, dur_sharrukin 9.50 / 9.20. Referencje są programowe i deterministyczne, ale zapas jest mały.
3. ROI dobierałem po pomiarach, bez ruszania progów. Przy kamerze 0.45 trzy poprawne ROI baneru były czerwone w medium (SSIM 0.74–0.90, jedno okno SSIM), dlatego kamera to 0.35 i inne ułożenie heksów.
4. W dzisiejszych danych gry ruina jest nieosiągalna w webie i w porcie: `tech.json` kończy się na epoce 3, a `absolut` = 6. Sceny ustawiają epokę jawnie. Silnik portu nie awansuje też epoki między turami (`engine/src/domain/turn_war_epoch.rs`, znana luka, poza allowlistą).
5. Poza zakresem: `src/session_map/objects.rs:223` daje cudom domyślne `OWNER_COLORS` zamiast `civColorFn`. Okno gry idzie przez `view::frame` i kolory cywilizacji; w `src-tauri` i `client` nie znalazłem użycia `SessionObjects`. Nie zmieniałem.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
