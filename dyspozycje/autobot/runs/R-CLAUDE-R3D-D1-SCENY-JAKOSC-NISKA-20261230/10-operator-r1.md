# RAPORT OPERATORA r1 — R-CLAUDE-R3D-D1-SCENY-JAKOSC-NISKA-20261230

STATUS: PASS-WITH-NOTES

DOMAIN: GAME

TEMAT: R-CLAUDE-R3D-D1-SCENY-JAKOSC-NISKA-20261230 (D1 RENDERER, poz. 58)

GOAL: reprezentatywne sceny mapy w jakości low wyglądają w porcie jak w webie i pilnuje tego stała kontrola.

## ZMIANY/COMMIT

Commit `2882bd3678216e3861cb6a2d48e68cf60d36f77a` (gałąź `claude-wip/d1-sceny-jakosc-niska`, na `b2b1e4e44`; baza tematu `91c8e5ac4`). 5 plików, wszystkie z allowlisty:

- `rust-port/renderer/tests/gpu_web_compare.rs`: `WEB_COMPARE_QUALITY=low` rysuje teraz low + low (`run_quality`), ustawienia z `QualityEffects` portu, blok `scene.json` `lowQuality`, negatywy `WEB_COMPARE_LOW`, test danych `quality_low_of_the_scene_map_is_low`.
- `rust-port/renderer/tools/web_compare/entry.ts`: `checkLowQuality`.
- `.github/workflows/rust-renderer.yml`: krok "Web compare at quality low (lite coast and clouds, 16 scenes)".
- `rust-port/renderer/tools/web_compare/run.sh` (komentarz) i `README.md` (sekcja "Quality low").

`rust-port/renderer/src/**`: bez zmian. Nie znalazłem różnicy portu wobec weba w low, więc nie było czego naprawiać w rendererze (kryterium 4).

## (a) Różnice low wobec medium w webie (pin 07d2fbd72)

Gra wiąże jeden suwak w oba tiery: `bundledMapQualityPreset`, `map/newGameMapDefaults.ts:175-179`.

| web (plik:linia) | medium | low | port | widoczne na mapie 24 x 16 |
|---|---|---|---|---|
| `shadowsEnabled`, `render/mapRenderStyle.ts:129-160`, `scene.ts:1646, 1679` | off | off | ma (`core/map_style.rs:249`) | brak różnicy |
| `antialias`, `scene.ts:1625` | off | off | ma (`gpu/quality.rs:113`) | brak różnicy |
| `pixelRatioMax`, `scene.ts:1630, 3243` | 2 | 1 | ma (`gpu/quality.rs:120`, okno `src-tauri/src/gpu3d/runtime.rs:227, 1168`) | tylko przy DPR > 1 (harness ma DPR 1) |
| `shadowMapSize`, `scene.ts:1681` | 1024 | 512 | ma | nieużywane bez cieni |
| `fogFarMul`, `scene.ts:1665` | 0,9 | 0,72 | ma | nieużywane (mgła roblox je zastępuje, `scene.ts:3074`) |
| `robloxLite`, `mapRenderStyle.ts:119-126` | off (on powyżej 3000 heksów) | on | ma (`terrain/mod.rs:216, 495`) | tak |
| - wybrzeże, `scene.ts:2532-2754` (paski 0,028 zamiast 0,038, bez krawędzi wody, cieńszy piasek) | pełne | lite | ma (`terrain/mod.rs:589-616`, `terrain/coast.rs`) | tak |
| - chmury, `render/robloxCity.ts:278` | 36 | 14 | ma (`models/misc/sky.rs:28`, `gpu/quality.rs:174`) | tak |
| - las, góry, wzgórza | instancje bez `lite` | to samo | to samo | brak różnicy |
| - `skipForestCollapse`, `scene.ts:2801` | wydajność | wydajność | nie dotyczy | brak różnicy wizualnej |
| `setImprovementDetailQuality`, `scene.ts:1608` | zapis | zapis | brak odpowiednika (`models/improvements/roblox.rs:6`) | brak, żaden builder tego nie czyta |

"Uproszczone modele" w low to więc wyłącznie wybrzeże i chmury; cienie i wygładzanie są wyłączone i w medium, i w low.

## (b) Stan przed zmianami (migawka HEAD w osobnym worktree)

1. `WEB_COMPARE_QUALITY=low`, `all`: 71/71 w progach, rc 0. To był pozór: web miał `renderQuality: low` i `mapDetailQuality: high` (36 chmur, pełne wybrzeże), Rust rysował `quality=Medium`.
2. Web naprawdę low (render + detail low) wobec klatki Rust z medium (to, co dałby port, gdyby nie przełączył jakości). Maskowane MAE / BAD% / SSIM:

| scena | klatka | ROI poniżej progu | wynik |
|---|---|---|---|
| terrain | 20,75 / 21,08 / 0,7847 | - | FAIL |
| fog | 33,60 / 20,17 / 0,7497 | - | FAIL |
| clouds | 20,75 / 21,08 / 0,7847 | chmury (najgorsze SSIM 0,1794) | FAIL |
| coast | 2,10 / 2,26 / 0,9633 | waterPool@22,2 0,3890 i 2 inne | FAIL |
| shore | 4,65 / 4,95 / 0,9248 | waterTongue@11,14 0,4310 i 5 innych | FAIL |
| relief_objects | 7,22 / 7,70 / 0,9194 | - | PASS |
| rivers | 6,25 / 6,60 / 0,9230 | - | PASS |
| cities | 2,43 / 2,60 / 0,9482 | - | PASS |
| units | 2,57 / 2,77 / 0,9363 | - | PASS |
| improvements / resources / villages | 2,38-2,54 / SSIM 0,937-0,948 | - | PASS |
| fog_edge / fog_objects | 1,23-1,61 / SSIM 0,947-0,955 | - | PASS |
| large / map_forest | 0,16-0,42 / SSIM 0,988-0,991 | - | PASS |

Wniosek: w zbliżeniach progi pikselowe nie odróżniają medium od low, dlatego potrzebny jest dowód danych.

## TESTY — po zmianach

### Low, lista z CI (16 scen), rc 0, progi bez zmian

| scena | MAE / BAD% / SSIM | najgorsze ROI (SSIM) |
|---|---|---|
| terrain | 0,13 / 0,10 / 0,9966 | - |
| large | 0,42 / 0,46 / 0,9914 | - |
| rivers | 0,15 / 0,20 / 0,9893 | river@16,5 0,9778 |
| fog | 0,10 / 0,05 / 0,9979 | - |
| fog_edge | 0,07 / 0,07 / 0,9963 | edge_visible_explored 0,9753 |
| fog_objects | 0,11 / 0,10 / 0,9937 | fog_object@7,4 0,9796 |
| cities | 0,17 / 0,18 / 0,9920 | city@12,5 0,9910 |
| units | 0,14 / 0,17 / 0,9929 | unit@15,7 0,9674 |
| improvements | 0,11 / 0,14 / 0,9939 | improvement@10,8 0,9829 |
| resources | 0,12 / 0,16 / 0,9920 | resource@10,8 0,9928 |
| villages | 0,13 / 0,17 / 0,9919 | village@12,5 0,9870 |
| coast | 0,12 / 0,14 / 0,9926 | waterPool@22,4 0,9557 |
| shore | 0,10 / 0,08 / 0,9964 | shore@9,14 0,9946 |
| clouds | 0,13 / 0,10 / 0,9966 | cloud@2#0 0,9783 |
| map_forest | 0,13 / 0,15 / 0,9895 | bydlo@18,5 0,9566 |
| relief_objects | 0,22 / 0,18 / 0,9924 | wonder@15,13 0,9743 |

Dodatkowo `all` w low: 71/71, rc 0 (66 scen rysowanych w Low, `clouds_medium` we własnym medium, 4 `battle_*` jak zawsze z MSAA, bo bitwa nie czyta ustawienia jakości).

### Kryterium 2: low jest low po obu stronach

- Web (log strony, `lowQuality`): preset z `resolveRenderPreset` `{robloxLite: true, antialias: false, pixelRatioMax: 1, shadowsEnabled: false, shadowMapSize: 512, fogFarMul: 0,72}` równy presetowi portu; w grafie sceny 0 świateł rzucających cień, `antialias: false`, 14 chmur, 148 instancji wybrzeża lite i 0 pełnych (large: 3945 / 0; rivers: 194 / 0; map_forest: 158 / 0).
- Rust: `WEB COMPARE quality=Low msaa samples=1`, te same liczby z narysowanych partii (`scene.json` `lowQuality.drawn`).
- Test danych bez adaptera: `quality_low_of_the_scene_map_is_low` (low lite, 14 wobec 36 chmur, 0 pasków krawędzi, pixel ratio 1 wobec 2, mniej trójkątów).
- Obejrzane klatki (terrain, coast, shore; układ: Rust medium | web low | Rust low): medium ma 36 chmur i poszarpane paski wody, obie strony low mają 14 chmur bez pasków i wyglądają tak samo.

### Kryterium 3: negatywy (tylko klatka Rust), wszystkie czerwone (rc 1)

| `WEB_COMPARE_LOW` | sceny | komunikat | same piksele (ta sama klatka Rust wobec web low) |
|---|---|---|---|
| `medium` | terrain rivers cities units coast shore clouds fog | chmury 14 wobec 36, lite 148 wobec 0 | FAIL: terrain, coast, shore, clouds, fog; PASS: rivers, cities, units |
| `full-coast` | terrain coast shore clouds | lite 148 wobec 0, pełne 0 wobec 339 | FAIL: coast (3 ROI), shore (6), clouds (2); PASS: terrain |
| `full-clouds` | terrain coast shore clouds | chmury 14 wobec 36 | FAIL: terrain, clouds; PASS: coast, shore |
| `shadows` | terrain cities | cienie false wobec true | PASS (piksele tego nie łapią) |
| `msaa` | terrain cities | antialias false wobec true | PASS (piksele tego nie łapią) |

Mutacje (cofnięte kopią pliku; `git status` po nich pokazuje tylko 5 plików tematu):
- `pixel_ratio_max: 2.0` w low (`src/core/map_style.rs`): test danych FAIL; strona web: `preset.pixelRatioMax: web 1, Rust 2`.
- wybrzeże w pełnej geometrii (`src/terrain/mod.rs`): test danych FAIL; strona web: `lite coast instances: web 148, Rust 0`.
- `run_quality("low")` zwraca medium: test danych FAIL `(Medium, High)` wobec `(Low, Low)`.
- brak `opts` w `scene.json`: web FAIL `mapDetailQuality: web undefined ... clouds: web 36, Rust 14`.

### Kryterium 5: medium i high identyczne bajtowo z bazą

`all` w medium i high przed i po (kod końcowy), rc 0: medium 219 plików (`rust.png`, `web.png`, `map.json`), high 235 plików (także `rust_lit.png`, `rust_dark.png`), 0 różnic. `scene.json` różni się tylko dla `clouds_low` (doszedł blok `lowQuality`).

Po drodze: pierwszy przebieg high po zmianie padł na `large` (mój helper presetu brał wymiary 24 x 16 dla większej mapy, asercja cieni). Naprawione przed commitem, high i medium powtórzone w całości.

### Bramki

| bramka | wynik |
|---|---|
| `cargo +1.100.1 fmt --check` | rc 0 |
| `cargo +1.100.1 clippy --locked --all-targets -- -D warnings` (bez cech i `gpu`) | rc 0 / rc 0 |
| `cargo test --locked --all-targets -- --test-threads=1` | 858 passed, 0 failed, 2 ignored |
| to samo `--features gpu` | 1003 passed, 0 failed, 3 ignored, 0 linii SKIPPED |
| `cargo +1.88 check --locked --all-targets --features gpu` | rc 0 |
| `actionlint` na workflow | rc 0 |
| `node tools/check-web-compare-high.mjs` | rc 0 (71/71) |
| testy narzędzi `node --test` (high, po-lint, lokalnie, pin, podsumowanie, reference) | 118 pass, 0 fail |
| `node tools/bramki-przed-push.mjs` (szybkie) | czerwone: brak; wynik NIEPEŁNY (patrz niżej) |
| `i18n/check-new-code-en.mjs --base 91c8e5ac4` | 0 trafień |
| `git diff --check` | czysto |

Nie sprawdzono w skrypcie bramek: `actionlint` (nie ma go na PATH i brak `shellcheck`; sam `actionlint` uruchomiony osobno, rc 0), `frontend-v2-szybkie` i `frontend-v2-newgame-rust-path` (brak `node_modules`; temat nie dotyka frontendu). Bramek `src-tauri` i `client` nie uruchamiałem, bo `src` się nie zmienił.

## Uwagi (poza allowlistą albo ograniczenia)

1. `tools/web-compare-podsumowanie.mjs` (linie 36-37) zna tylko `medium` i `high`, a krok baseline w workflow zapisuje tylko te dwa. Wyniki low są w artefaktach i logu kroku, ale nie w tabeli podsumowania ani w trendzie. Skrypt jest poza allowlistą.
2. `pixelRatioMax` 1 w low nie ma porównania zrzutowego (harness ma DPR 1); pilnuje go porównanie presetu web/port i istniejące testy okna w `src-tauri`. DPR to osobny temat.
3. Cienie i MSAA włączone omyłkowo w low łapie tylko kontrola danych, nie progi pikselowe.
4. Kontrola danych low działa na scenach uruchamianych przez `entry.ts`; `battle_*` nie czyta jakości i jest poza listą low.
5. Rust w harnessie dla medium i high nadal rysuje `mapDetailQuality: high` (domyślne `normalizeMapRenderOptions`, `mapRenderStyle.ts:107`), a nie paczkę gry. Na mapie poniżej 3000 heksów nie ma to skutku wizualnego; nie zmieniałem tego ze względu na kryterium 5.

BLOKADY: brak.

RUNDY: 1/10.

NASTĘPNY KROK: Evaluator.

DEPLOY/PUSH: NIE WYKONANO.
