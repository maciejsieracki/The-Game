STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-ZOOM-POZIOMY-SCENA-20261230
GOAL: Poziomy oddalenia przełączają się w porcie w tych samych miejscach co w webie, z tym samym obrazem, i pilnuje tego stała kontrola.
RUNDY: 1/10

## Werdykt

Praca Operatora zgadza się z pomiarem. Kryteria 1-5 są spełnione dla ścieżki renderera. Zostaje jedna drobna wada do naprawy (pusta linia w dispatchu, czerwona bramka `git diff --check`). GOAL dla okna natywnego nie jest jeszcze spełniony: różnica leży poza allowlistą i wymaga osobnego tematu.

## Ustalenia do naprawy

1. `dyspozycje/autobot/runs/R-CLAUDE-R3D-D1-ZOOM-POZIOMY-SCENA-20261230/00-dispatch.md:51`: pusta linia na końcu pliku (commit dispatchu `ed0674c24`). `git diff --check 7fe290dc0 f89634311` daje rc 2, a `node tools/bramki-przed-push.mjs` kończy się `WYNIK: CZERWONA` (jedyna czerwona: `git-diff-check`). Poprawka: usunąć końcową pustą linię osobnym commitem; po niej `git diff --check 7fe290dc0` ma dać rc 0.

## Uwagi (nie dla Obrony)

- Okno natywne rysuje bryły i brzeg na każdym poziomie. Potwierdziłem z kodu: `src-tauri/src/gpu3d/scene.rs:1359-1370` (`world_batches` bierze `terrain.batches(scene)` bez flag zoomu), `set_zoom_flags` (`:1149-1152`) ustawia tylko cienie i pixel ratio, `TerrainBatchCache::batches` (`rust-port/renderer/src/gpu/list_cache.rs:110-130`) nie ma bramki zoomu, a `:924-925` wybiera heksy z bryłami zawsze (`terrain_pick_scene(true)`). Liczby "44 rysowane" Operatora nie mierzyłem. Orkiestrator: potrzebny temat z `src-tauri` na allowliście.
- Próg 4 (rzeki): obraz go nie pilnuje, pilnuje go tylko kontrola danych (`keep-rivers` czerwony na danych). Opisane w README i w raporcie Operatora.
- Czas CI nie jest zmierzony (brak pushu), jest tylko szacunek +3-4 min. Zapis w runach D5 podaje dla joba `web-compare` ok. 12 min przy limicie 45 min, więc zapas wygląda na wystarczający.

## Zakres diffu

Baza `7fe290dc0` -> `f89634311`: 9 plików (workflow, dispatch, `tests/gpu_web_compare.rs`, `tests/gpu_web_compare/zoom.rs`, `tests/zoom_lod_switch.rs`, `tools/web_compare/{README.md,entry.ts,render-web.mjs,run.sh}`). Wszystko na allowliście. Bez zmian w `src`, `src-tauri`, `gra/`, engine, view-model, client. Progi porównania bez zmian. Sceny dopisane na końcu list. Cały diff przeczytany.

Web (pin `07d2fbd72`) sprawdzony przez `git show`: progi i flagi w `zoomLod.ts` oraz `scene.ts:3241-3525` zgadzają się z tabelą Operatora. `riversVisibleAtLod` z `riverLod.ts` nie jest importowane do `scene.ts`. Nakładki `styledOverlays` w stylu `roblox` to wydmy i oazy.

## TESTY (własny świeży worktree na `f89634311`)

- Kryterium 1: 8 scen `zoom_*`, medium i high: rc 0, wszystkie PASS. Najgorszy ROI SSIM: medium 0,9435 (`river`, `zoom_four_far`), high 0,9485 (`hills`, `zoom_two_near`). Największe MAE klatki: 0,13 / 0,60. ROI cieni (high) `one_near` web/Rust 1199/1216 i 970/971, `one_far` 0/0.
- Liczby po obu stronach (high), zgodne web = Rust: próg 1: rzucające 1380 -> 0, cel 1920x1200 -> 1632x1020; próg 2: bryły 280 -> 0, brzeg 648 -> 0, las 140 -> 0, wydmy i oazy 75 -> 0; próg 3: cel 1248x780 -> 960x600; próg 4: rzeki 8 -> 0, cel 960x600 -> 720x450.
- Klatki medium web i Rust obejrzane: na poziomie 2 znikają dekory, web i Rust wyglądają tak samo.
- Kryterium 2: `zoom_lod_switch` zielony (2/2); kontrola danych w `entry.ts` przechodzi we wszystkich scenach.
- Kryterium 3: negatywy `late`, `early`, `off`, `keep-decor`, `keep-shadows` (high), `keep-rivers`: 6/6 czerwone (po jednej scenie na tryb). Własne mutacje `src` na kopii, przeciw `zoom_lod_switch`: próg 0,40 -> 0,41; `<` -> `<=` przy 0,60 (jeden ulp); mnożnik L2 0,65 -> 0,66; `styled_decor` włączony na L2; cienie na L1; rzeki na L4; `retain_terrain_at_zoom` wyłączony: 7/7 czerwone.
- Kryterium 4: w rendererze offscreen różnic nie znalazłem; różnica okna opisana z miejscem (wyżej).
- Kryterium 5: 66 dotychczasowych scen, baza kontra commit, medium i high: `rust.png`, `web.png`, `scene.json`, `map.json` identyczne bajtowo (66/66 w każdej jakości), `rust_lit/dark` też (3 medium, 11 high). Wszystkie przebiegi rc 0.
- `cargo test` z `gpu`, `--test-threads=1`: 1001 passed, 0 failed, 3 ignored, 0 linii SKIPPED. Bez cech: 854 passed, 0 failed, 2 ignored.
- `cargo +1.100.1 clippy -D warnings` (oba warianty) i `fmt --check`: rc 0. `cargo +1.88.0 check --features gpu`: rc 0.
- `check-web-compare-high`: 74 / 74 / 0, rc 0. `i18n-kod-en` i pozostałe uruchomione szybkie bramki zielone, poza `git-diff-check` (ustalenie 1).
- Nie sprawdzone: `actionlint` (brak narzędzia; YAML parsuje się), bramki `frontend-v2` (brak `node_modules`), `src-tauri` i `rust-port/client` (`src` renderera bez zmian), natywna aplikacja (zakaz).

## ZMIANY/COMMIT

Evaluator nic nie zmienił w kodzie i nie commitował. Oceniany commit: `f89634311f6d17d195530663edceb3316a9e5841`. Jedyny nowy plik: ten raport (niezacommitowany).

## BLOKADY

Brak blokad tematu.

## NASTĘPNY KROK

Obrona: ustalenie 1. Potem Final Control. Orkiestrator: temat na okno `src-tauri`.

DEPLOY/PUSH: NIE WYKONANO
