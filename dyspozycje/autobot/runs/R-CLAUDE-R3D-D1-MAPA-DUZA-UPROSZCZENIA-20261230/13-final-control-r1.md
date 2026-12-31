# FINAL CONTROL, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-MAPA-DUZA-UPROSZCZENIA-20261230
GOAL: port upraszcza dekor i rzeki przy tych samych progach liczby heksów co web i pilnuje tego stała kontrola.
ZMIANY/COMMIT: stan końcowy 38a9f1496cc544438993d245bd8e03b59681eb8b (claude-wip/d1-mapa-duza); merge-base z bazą fd154cdf94709e44943e5c128c716c1953499457 = baza. 13 plików, wszystkie z allowlisty; `src/**` i `gra/` bez zmian. FC nie commitował i nie zmieniał kodu (mutacje tylko w tymczasowych worktree, usuniętych).
BLOKADY: brak.
RUNDY: 1/10.
NASTĘPNY KROK: integracja przez orkiestratora (uwaga o konfliktach niżej).
DEPLOY/PUSH: NIE WYKONANO

## Orzeczenia per zarzut

1. **ODDAL** (zarzut był zasadny na 966145de9; naprawa wykonana i potwierdzona, nic więcej do zrobienia).
   - Na testach z 966145de9 mutacja paczki 128 na 32 daje `large_map_simplify` rc 0. Na 38a9f149 daje rc 101 (`high_32000 rivers`).
   - `vectors.json` wygenerowałem od nowa z weba (`build-web.sh` + `gen.mjs`): plik identyczny bajtowo z repo, sha256 `10cce399...2a5b` jak w README.
   - 6 scen, medium i high: `rust.png`, `map.json`, `scene.json` identyczne z 966145de9 (36/36).
   - Domysł o przyczynie 6/6 czerwonych przy Medium (dotyczy trójkątów) sprawdziłem na mapach o wymiarach scen (38x79, 127x63, 248x129) z rzekami medium. Ze ścieżkami z fixture rzeki różnią się od weba. Po podstawieniu ścieżek weba (`trimMediumRenderPathAtMain`, `mediumRiverRenderPath`; różne 2, 0 i 1 ścieżka) port zgadza się z webem bit w bit. To artefakt fixture, nie różnica renderera. Silnik robi to samo przycięcie (`engine/src/domain/map_view.rs:262-263`). Kolejności rysowania osobno nie badałem.
2. **ODDAL** (naprawione). Nagłówek `tests/fixtures/large_maps/mod.rs` mówi teraz, co test sprawdza, i zgadza się z kodem i pomiarami.
3. **ODDAL** (naprawione w granicach tego, co da się zaobserwować).
   - `land_river_options_are_the_web_ones`: mutacje 0.10 na 0.065, 0.065 na 0.05, decymacja `None` i paczka 32 dają rc 101.
   - `scene_build_fast=false` i dedup `R*0.02` dają rc 0. Są to mutacje bez skutku w geometrii: własny przegląd wszystkich ścieżek 2-8 sąsiednich heksów (1 996 314 przypadków z wariantami wody) dał minimum 0.25981 R dla wstęgi i 0.06000 R dla ujścia, przy progach najwyżej 0.10 R i 0.045 R. Braki są zapisane jawnie w `large_maps/README.md` („What no check sees").
4. **ODDAL** (naprawione). Nowe zdanie w `tools/web_compare/README.md` jest prawdziwe, zmierzone na scenach w medium:

| mutacja | test danych | sceny (medium) |
|---|---|---|
| 3000 na 3001 | rc 101 | rc 0 (6 scen) |
| 32000 na 31999 | rc 101 | rc 0 (6 scen) |
| paczka 32 | rc 101 | rc 0 (6 scen) |
| 3000 na 2999 | rc 101 | rc 1: lite_medium_at |
| 8000 na 7999 | rc 101 | rc 1: lite_large_at |
| 8000 na 8001 | rc 101 | rc 1: lite_large_above |
| 32000 na 32001 | rc 101 | rc 1: river_fast_at (riverMeshes web 5, rust 8) |
| robloxLite wyłączone | rc 101 | rc 1: lite_medium_above, lite_large_above, river_fast_below, river_fast_at |
| szybki tor wyłączony | rc 101 | rc 1: river_fast_at |

## Kryteria końca (stan 38a9f149)

Dispatch ma jeden commit (4e857703); dopisków rund z dodatkowymi kryteriami nie ma.

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: każdy próg ma dowód po obu stronach (scena medium i high albo test danych), wybór uzasadniony czasem | `cargo test --test large_map_simplify`: 3/3, pary 3000/3001, 8000/8001, 31999/32000, czas testów 0.9 s. `run.sh` 6 scen (3000/3002, 8000/8001, 31992/32000): medium rc 0 w 75 s, high rc 0 w 112 s (obciążenie 10-13 na 4 rdzeniach) | spełnione |
| K2: co najmniej jeden próg ze sceną po obu stronach, rc 0, progi bez zmian | wszystkie trzy progi mają pary scen, rc 0 w medium i high; `src/**` i `compare.mjs` bez zmian w diffie | spełnione |
| K3: negatywy czerwone (próg o 1, uproszczenie wyłączone) | przesunięcie o 1 w obie strony dla 3 progów: 6/6 rc 101; robloxLite off, szybki tor off, paczka 32, decymacja None: rc 101 (tabela wyżej). Dedup i `scene_build_fast` rc 0: brak skutku w geometrii, więc nie ma czego wykryć zachowaniem | spełnione |
| K4: różnice portu naprawione (przed i po), różnice poza allowlistą opisane | 6 map danych: port = web bit w bit (wektory potwierdzone regeneracją); 3 mapy o wymiarach scen z rzekami medium i ścieżkami weba: bit w bit. Różnic renderera nie ma, więc pomiar „przed i po" nie ma przedmiotu. Ograniczenie fixture `render_paths` opisane w `large_maps/README.md` | spełnione |
| K5: dotychczasowe sceny medium i high identyczne z bazą, czas CI podany | 61 scen x medium/high x (`rust.png`, `map.json`, `scene.json`), baza fd154cdf9 wobec 38a9f149: 366/366 identyczne (`cmp`). `run.sh all`: 67 scen medium rc 0 (758 s), high rc 0 (768 s). Czas 6 nowych scen podany w komentarzu kroku CI (60 s / 61 s lokalnie) | spełnione (czas tylko lokalny) |

**Nie da się zmierzyć:** czas nowych scen na runnerze CI, bo wymaga push, który jest zabroniony. Komentarz w `rust-renderer.yml` mówi to wprost.

## Liczby rysowanych obiektów (scene.json) i klatki

| scena | heksy | warstwy wybrzeża | chmury (meshe) | meshe rzek |
|---|---|---|---|---|
| lite_medium_at / above | 3000 / 3002 | 5 / 3 | 180 / 70 | 8 / 8 |
| lite_large_at / above | 8000 / 8001 | 5 / 3 | 180 / 70 | 8 / 8 |
| river_fast_below / at | 31992 / 32000 | 3 / 3 | 70 / 70 | 8 / 5 |

Obejrzałem klatki web i Rust sześciu scen (medium): zgodne; na `_at` progów 3000 i 8000 widać pełne wybrzeże z językami delty, na `_above` ich nie ma; para `river_fast_*` nie różni się wzrokowo sposobem scalenia rzek (łapie go `simplify`).

## TESTY (bramki)

- `cargo test --locked --all-targets`: 857 passed, 0 failed, 2 ignored.
- To samo z `--features gpu --test-threads=1`: 1001 passed, 0 failed, 3 ignored, 0 SKIPPED.
- clippy 1.100.1 `-D warnings` (bez cech i gpu), fmt `--check`, `cargo +1.88 check --all-targets --features gpu`, `actionlint`, `git diff --check`: rc 0.
- `node tools/check-web-compare-high.mjs`: rc 0 (67/67).
- `node tools/bramki-przed-push.mjs`: 14 zielonych, 0 czerwonych; wynik NIEPEŁNY, bo `frontend-v2-szybkie` i `frontend-v2-newgame-rust-path` nie sprawdzone (brak `node_modules`; temat nie zmienia frontendu). Bramek długich i tylko CI narzędzie nie uruchamia.
- `src-tauri` i `rust-port/client`: nie uruchamiane, `src` bez zmian.

## Uwagi (nie wymagają kolejnej rundy)

- `rust-port/renderer/tests/fixtures/session_map/mod.rs:124`: zdanie „Only `main` rivers are used by the fixtures" jest po tym temacie nieaktualne (`large_maps` używa medium i tributary/short). Można poprawić przy integracji.
- Gałąź wip poszła dalej (aa0c21526). `git merge-tree` pokazuje konflikty w `rust-renderer.yml`, `gpu_web_compare.rs` i `run.sh` (w tym na listach scen). Przy integracji trzeba scalić listy, poprawić liczbę scen w nazwie kroku CI, uruchomić `check-web-compare-high.mjs` i sześć nowych scen.
- Rozmiaru paczki lądowej sceny nie sprawdzają (tylko test danych); jest to zapisane w README.
