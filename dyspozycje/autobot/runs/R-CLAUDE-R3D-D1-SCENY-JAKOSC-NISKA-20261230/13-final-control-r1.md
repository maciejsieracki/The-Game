# FINAL CONTROL r1: R-CLAUDE-R3D-D1-SCENY-JAKOSC-NISKA-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SCENY-JAKOSC-NISKA-20261230
GOAL: reprezentatywne sceny mapy w jakości low wyglądają w porcie jak w webie i pilnuje tego stała kontrola.
RUNDY: 1/10

## ZMIANY/COMMIT

- Stan oceniony: `2882bd3678216e3861cb6a2d48e68cf60d36f77a`. Merge-base z bazą `91c8e5ac489e48d5f99ebbeaef3ee4b87573635e` to sama baza.
- Commity nad bazą: `b2b1e4e44` (dispatch), `2882bd367` (porównanie w low).
- Pliki (6, wszystkie na allowliście): `.github/workflows/rust-renderer.yml`, `rust-port/renderer/tests/gpu_web_compare.rs`, `rust-port/renderer/tools/web_compare/{README.md, entry.ts, run.sh}`, `00-dispatch.md`.
- `src/**` renderera, `gra/`, engine, view-model, client: bez zmian.
- `git diff --check`: rc 0. `git merge-tree` z lokalnym i zdalnym `rust-port-wip/civ3-claude-20261220`: rc 0 (bez konfliktów).
- Kodu nie poprawiałem i nie commitowałem. Ten plik jest jedynym zapisem w worktree tematu.

## ZARZUTY

Brak zarzutów, więc nie ma czego orzekać (NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA: 0 pozycji).

## KRYTERIA KOŃCA (pomiar własny na 2882bd367, świeży worktree)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1. Reprezentatywne sceny (teren, obiekty, miasta, jednostki, mgła, rzeki) przechodzą `run.sh` w low, rc 0, progi bez zmian, uruchamiane w CI | `WEB_COMPARE_SCENES="terrain large rivers fog fog_edge fog_objects cities units improvements resources villages coast shore clouds map_forest relief_objects" WEB_COMPARE_QUALITY=low run.sh`: rc 0, 16/16 `RESULT ... PASS`, referencja SwiftShader, samples=0, w porcie `quality=Low msaa samples=1`. `compare.mjs` nie ma zmian w diffie. Krok "Web compare at quality low" jest w `rust-renderer.yml` z tą samą listą 16 scen i `if: success() \|\| failure()`; actionlint rc 0 | spełnione (sam przebieg w GitHub Actions nie był obserwowany, patrz "Niezmierzone") |
| K2. Test danych albo ROI dowodzi, że low jest low po obu stronach (cienie, wygładzanie, modele) | Log strony web dla każdej z 16 scen: `robloxLite:true, antialias:false, shadowsEnabled:false, shadowLights 0, clouds 14, coastLite > 0, coastFull 0`; `checkLowQuality` porównuje to z klatką Rust. `cargo test --features gpu`: `quality_low_of_the_scene_map_is_low ... ok` (lite wybrzeże, 14 chmur, pixel ratio 1, bez cieni i MSAA) | spełnione |
| K3. Negatywy czerwone: uproszczenie pominięte albo obraz medium zamiast low | `WEB_COMPARE_LOW=<x>` na `terrain`, 5/5 rc 1: `medium` (chmury 14 vs 36, wybrzeże lite 148 vs 0, full 0 vs 339), `full-coast` (lite 148 vs 0), `full-clouds` (14 vs 36), `shadows` (web false, Rust true), `msaa` (antialias web false, Rust true; samples=4) | spełnione |
| K4. Różnice portu naprawione w rendererze z pomiarem przed i po; różnice poza allowlistą opisane z miejscem | Różnic obrazu nie znalazłem, `src/**` bez zmian. Poza 16 scenami z CI puściłem w low pozostałe 50 scen mapy (wszystkie oprócz `battle_*` i `clouds_medium`, która ma własny preset): rc 0, 50/50 PASS. Tabela web low vs medium w README sprawdzona z pinem (`mapRenderStyle.ts:114-160`, `scene.ts:1608-1681, 2532-2754, 3075`, `robloxCity.ts:278`); pominięcie: uwaga 1 | spełnione (nie było czego naprawiać) |
| K5. Dotychczasowe sceny medium i high: klatki identyczne bajtowo z bazą | Binaria `gpu_web_compare` z testem bazy i ze stanu końcowego, 71 scen x medium i high: 142/142 `rust.png` i `map.json` identyczne. `scene.json` różni się tylko w `clouds_low` (dodany klucz `lowQuality`, w obu jakościach), klatka identyczna. `clouds_low clouds_medium coast terrain` w medium i high z webem: rc 0. `web.png` z `entry.ts` bazy i ze stanu końcowego (`terrain`, `cities`, te same wejścia z przebiegu low): identyczne | spełnione |
| Reguła przeciw samooszukiwaniu: jakość naprawdę przełączona, klatki obejrzane | Obejrzałem web / Rust / diff w low dla `terrain`, `shore`, `large`: zgodne. Klatka Rust low vs medium (piksele z różnicą > 8 z 256000): terrain 56278, fog 54185, rivers 16859, shore 12954, units 7160, improvements 7160, cities 6657, coast 5777, map_forest 108, large 0 (mapa 168x120, powyżej progu 8000 heksów, więc lite w każdej jakości). Web low vs Rust medium: `terrain` frame FAIL; `rivers`, `cities`, `units` PASS, czyli w scenach z bliska czerwień daje test danych, co README mówi wprost | spełnione |

### Niezmierzone

- Faktyczny przebieg nowego kroku w GitHub Actions i jego wpływ na limit 45 min joba: bez pusha nie ma przebiegu (push poza zakresem). Zmierzone są: treść kroku, actionlint, strażniki `rust-testy-po-lint` i `web-compare-high`, lokalne wykonanie tej samej komendy `run.sh`.
- Pełne `run.sh all` medium i high z webem: nie powtarzałem całości. Zastępczo: identyczność bajtowa klatek portu 142/142 oraz to, że nowy kod web działa tylko przy `renderQuality: 'low'` (w medium i high wyłącznie `clouds_low`, sprawdzona).

## TESTY (rust-port/renderer, jeśli nie zaznaczono inaczej)

- `cargo +1.100.1 fmt --check`: rc 0.
- `cargo +1.100.1 clippy --locked --all-targets -- -D warnings` bez cech i z `gpu`: rc 0 / rc 0.
- `cargo test --locked`: 858 passed, 0 failed, 2 ignored.
- `cargo test --locked --features gpu -- --test-threads=1`: 1003 passed, 0 failed, 3 ignored, bez SKIPPED.
- `cargo +1.88 check --locked --all-targets --features gpu`: rc 0.
- `node tools/check-web-compare-high.mjs`: rc 0 (71 scen).
- `node tools/bramki-przed-push.mjs --base 91c8e5ac4` (po `npm ci` w frontend-v2): czerwonych brak; rc 2 wyłącznie dlatego, że skrypt nie widzi `actionlint` na PATH. `actionlint` uruchomiony osobno: rc 0. Bramki długie i "tylko CI" nie były uruchamiane przez skrypt.
- `i18n` kod-en (`check-new-code-en.mjs --mode error --base 91c8e5ac4`): 0 trafień.
- `src-tauri` i `rust-port/client`: pominięte, bo `src/**` renderera bez zmian.

## UWAGI (żadna nie wymaga poprawki przed integracją)

1. Tabela low vs medium w README nie ma `skipForestCollapse = robloxLite && overlayTotal > 2000` (`scene.ts:2801`). To skrót czasu budowy sceny (scalanie meshy nakładek), w stylu roblox lasy są instancjonowane, więc obrazu nie zmienia.
2. Krok low nie wchodzi do Step Summary ani do bazy trendu ("every scene of medium and high"). Zrzuty i metryki trafiają do artefaktu przez glob `web_compare/*/*/`.
3. Negatywy `WEB_COMPARE_LOW` są ręczne, nie w CI. Kryterium tego nie wymaga.
4. `lowQuality.preset` po stronie Rust pochodzi z jakości żądanej, nie z narysowanej; `pixelRatioMax` i `shadowMapSize` są więc sprawdzane jako tabela presetów, nie na klatce. Przy DPR 1 i bez cieni nie mają wpływu na obraz.

BLOKADY: brak.
NASTĘPNY KROK: integracja przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
