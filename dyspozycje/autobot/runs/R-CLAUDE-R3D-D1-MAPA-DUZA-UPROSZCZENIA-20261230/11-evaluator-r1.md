STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-MAPA-DUZA-UPROSZCZENIA-20261230
GOAL: Port upraszcza dekor i rzeki przy tych samych progach liczby heksów co web i pilnuje tego stała kontrola.
RUNDY: 1/10
Oceniany commit: 966145de9f8eb4c750857ba46c9b4a7d79bf29c6 (baza fd154cdf94709e44943e5c128c716c1953499457), własne worktree (po ocenie usunięte).

## Wynik w skrócie

Progi 3000, 8000 i 32000 są pilnowane, a liczby, metryki i wektory z raportu Operatora się potwierdzają.
Uproszczenia rzek wewnątrz szybkiego toru (paczki 128, decymacja, dedup ujść) nie są jednak pilnowane: po ich wyłączeniu test danych i sceny zostają zielone.
Przyczyna dla paczek: dopisane w danych testu rzeki boczne w ogóle się nie rysują.

## Potwierdzone samodzielnie

- Zakres diffu (13 plików) mieści się w allowliście; `rust-port/renderer/src`, `src-tauri`, `client` bez zmian; przeczytany cały diff. `git diff --check` rc 0.
- Tabela uproszczeń zgodna z webem (`mapRenderStyle.ts:50-86, 113-127`, `scene.ts`). W stylu roblox lasy, góry i wzgórza są instancjonowane niezależnie od `robloxLite` (`scene.ts:2351-2493`).
- `vectors.json` wygenerowane przeze mnie od nowa z `buildScene` pinu jest identyczne bajtowo (sha256 2854ab62...e07).
- `large_map_simplify`: 2/2 zielone, liczby obiektów jak w tabeli (b) Operatora.
- Negatywy progów w teście danych: 8000 na 8001 i 7999, 3000 na 3001 i 2999, 32000 na 32001 i 31999, `robloxLite` wyłączone: wszystkie czerwone.
- Negatywy scen (medium): `robloxLite` wyłączone (4 sceny czerwone), 8000 na 8001 (`lite_large_above`), szybki tor przesunięty (`river_fast_at`, `riverMeshes web 5 rust 8`): czerwone.
- `run.sh all`: medium rc 0 (707 s), high rc 0 (791 s), po 67 scen (maszyna obciążona innymi zadaniami).
- 6 nowych scen: MAE/SSIM/ROI jak w raporcie; klatki web obok Rust obejrzane w medium i high (lite usuwa trójkątne krawędzie morskie po obu stronach).
- Kryterium 5: 61 dotychczasowych scen, `rust.png` identyczne bajtowo z bazą: medium 61/61, high 61/61.
- `cargo test --all-targets`: 856/0; z `--features gpu`: 1000/0, 0 SKIPPED. Clippy 1.100.1 (oba) z `-D warnings`, `fmt --check`, `cargo +1.88 check`: zielone.
- `actionlint` rc 0, `check-web-compare-high.mjs` 67/67, `i18n` kod-en 0 trafień (2 ostrzeżenia), `rust-testy-po-lint` 0 naruszeń, `cargo-locked`, `msrv-spojnosc`, `rust-lint-coverage` zielone.
- Nie uruchamiałem: src-tauri i client (bez zmian w kodzie), `bramki-przed-push.mjs` w całości (tylko `--plan` i wybrane bramki), CI, aplikacji.

## Ustalenia do naprawy

1. `rust-port/renderer/tests/fixtures/large_maps/mod.rs:64-68`: 40 rzek bocznych ma rodzaj `Tributary` / `Short`, a domyślny etap rzek to 2 (tylko `main` i `medium`: `src/rivers/mod.rs:65, 178-182`; web `scene.ts:1516-1531`). Nie rysują się po żadnej stronie.
   - Skutek: paczki lądowe szybkiego toru (128 zamiast 32, web `scene.ts:2907`, port `src/rivers/mod.rs:263`) nie są sprawdzane. Zmiana 128 na 32 daje test danych 2/2 zielone oraz `river_fast_below` i `river_fast_at` rc 0. Zmiana meshy 8 na 5 pochodzi wyłącznie z łączenia ujść.
   - Poprawka (sprawdzona): test danych dostaje rzeki boczne `Medium` (ponad 32 w paczce), `vectors.json` wygenerowane od nowa przez `gen.mjs`, nowy sha256 w README. Po tym wynik bazowy jest zielony, a mutacja 128 na 32 czerwona (`high_32000 rivers`). Dopisać ten negatyw do raportu.
   - Uwaga: nie przenosić `Medium` do wspólnej mapy scen bez dalszej pracy. Próba dała 6/6 scen czerwonych: kolejność rysowania (4 sceny) oraz trójkąty rzek web/Rust 4494/4504 (`lite_medium_above`) i 5918/5924 (`river_fast_below`). Prawdopodobna przyczyna różnicy (nieudowodniona): `fixture::render_paths` (`tests/fixtures/session_map/mod.rs:120-141`) naśladuje tylko trasy `main`, a web dla `medium` używa `trimMediumRenderPathAtMain` i `mediumRiverRenderPath` (`scene.ts:1312-1318`; silnik `engine/src/domain/map_view.rs:262-263`). Sceny mogą zostać przy obecnej mapie. Jeśli Obrona je zmieni, musi tę różnicę wyjaśnić.
2. `rust-port/renderer/tests/fixtures/large_maps/mod.rs:9-11` (i komentarz `:18`): zdanie, że rzeki boczne są po to, by decymacja szybkiego toru miała co usuwać, jest nieprawdziwe. Te rzeki się nie rysują, a raport Operatora sam mówi, że decymacja nic nie usuwa. Poprawić komentarz tak, by opisywał to, co test naprawdę sprawdza.
3. Decymacja `R*0.10` / `R*0.065` i podłączenie `scene_build_fast` nie mają żadnej kontroli przy progu (`src/rivers/mod.rs:264`, `src/session_map/rivers.rs:73`). Dotyczy to też dedup ujść `R*0.045` / `R*0.032` (`src/rivers/mod.rs:282-283`).
   - Zielone po mutacji: test danych (decymacja wyłączona, 0.10 na 0.065, dedup na 0.02, `scene_build_fast: false`), sceny `river_fast_*` (decymacja i dedup wyłączone), cały `cargo test` bez GPU (trzy mutacje: 0.10 na 0.065, dedup, `scene_build_fast: false`).
   - To nie spełnia kryterium 3 („uproszczenie wyłączone") dla tych uproszczeń.
   - Poprawka bez zmian w `src`: w `large_map_simplify.rs` asercja wartości `civ_renderer::rivers::scene_land_river_opts(HEX_R, true, true / false)` względem webu `scene.ts:2905-2912` (paczka 128, `R*0.10` / `R*0.065`; typ `rivers::land::LandRiverOpts` jest publiczny).
   - Dedup ujść i `scene_build_fast` w potoku sesji: albo znaleźć dane, na których zmieniają geometrię, albo zapisać w README i raporcie jawnie, że na geometrii heksów są nieobserwowalne i nie są pilnowane.
4. `rust-port/renderer/tools/web_compare/README.md:2008-2010`: zdanie, że przy każdej mutacji scena po przesuniętej stronie progu też czerwienieje, jest nieprawdziwe. Sprawdzone: 3000 na 3001 (`lite_medium_at` / `_above`) i 32000 na 31999 (`river_fast_below` / `_at`) dają rc 0. Operator sam to pokazał w swojej tabeli. Napisać, że te dwa przypadki łapie tylko test danych.

## Uwagi bez wpływu na werdykt

- Różnica kolejności rysowania nieprzezroczystych meshy (`src/gpu/draw.rs`, `draw_order_by`) jest poza tematem; osobny temat do decyzji orkiestratora.
- Czas CI: podany lokalny (około 2 min za 6 scen), na runnerze niezmierzony.

ZMIANY/COMMIT: brak (Evaluator nie zmienia kodu i nie commituje); tylko ten raport. Mutacje robione wyłącznie w usuniętych worktree.
TESTY: jak w sekcji „Potwierdzone samodzielnie" i w ustaleniach.
BLOKADY: brak.
NASTĘPNY KROK: Obrona (ustalenia 1-4), potem ponowna ocena.
DEPLOY/PUSH: NIE WYKONANO
