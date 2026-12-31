STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SCENA-MIASTO-BUNT-20261230
GOAL: Znak buntu nad miastem wygląda na mapie portu jak w webie (położenie, zoom, zasłanianie) i pilnuje tego stała scena.

## Werdykt

Wszystkie kryteria końca potwierdziłem własnym pomiarem na commicie `c0f34350aeb79dd0eea9a0e365f26899cd78dd18`, w świeżym worktree. Kod do poprawy: nie znalazłem. Uwagi niżej nie wymagają Obrony.

## Zakres diffu (baza `91c8e5ac4`)

13 plików, wszystkie w allowliście: `rust-renderer.yml` (tylko lista high i opis), dyspozytorski `00-dispatch.md`, `src/cities/revolt/mod.rs`, testy z fixtures, `gpu_web_compare.rs` z modułem `revolt.rs`, `tools/web_compare/**`. `src/gpu`, `gra/`, `engine`, `view-model`, `client` i `src/view/cities.rs` bez zmian. Sceny dopisane na końcu `SCENES`, listy high i `ROI_SCENES`. Progi bez zmian.

Porównanie z webem pinu: `_revoltTexture` `cities.ts:791`, `_syncRevolt` `:815`, `depthTest: false` `:824`, pozycja `:828`, skala grupy 1.38 `:143`, `getRevolt = bunt || revoltWarning` `main.ts:2967-2970`. Port zgodny.

## Kryteria końca (pomiar własny)

1. Sceny. `revolt` (dystans 11.88) i `revolt_far` (24): trzy miasta z buntem, dwa bez, jedno na wzgórzu, płomień częściowo pod tabliczką. `run.sh all` medium i high: rc 0, 73 sceny w progach.

| scena | medium MAE / SSIM / najgorszy ROI | high |
|---|---|---|
| `revolt` | 0.268 / 0.9915 / 0.9866 | 0.588 / 0.9908 / 0.9913 |
| `revolt_far` | 0.212 / 0.9944 / 0.9879 | 0.550 / 0.9913 / 0.9873 |

Klatki web i Rust obu scen (medium) obejrzałem: płomienie w tych samych miejscach, pasma granic leżą na płomieniu po obu stronach, miasta bez buntu puste.

2. Test danych. `cities_revolt_web.rs` zielony w bramkach. Po zdjęciu poprawki z `revolt/mod.rs` (tymczasowo): 3 przechodzą, `revolt_sprite_draw_state_matches_the_web` czerwony (`effective depthWrite`, port true, web false). `gen_sprite.mjs --check` rc 0, więc wartości oczekiwane pochodzą z uruchomionego weba pinu.

3. Negatywy (ROI czerwone z 10, `revolt` / `revolt_far`, medium i high te same liczby; rc 1 w każdym):

| negatyw | ROI | najniższy SSIM |
|---|---|---|
| `none` (znak zdjęty) | 3 / 3 | 0.29-0.32 |
| `DROP_OBJECT=1` | 1 / 1 | 0.32-0.43 |
| `wrong-city` | 5 / 5 | 0.28-0.29 |
| `shift` | 3 / 3 | 0.41-0.50 |
| `scale` | 3 / 3 | 0.54-0.58 |
| `on-top` | 5 / 5 | 0.26-0.55 |
| `depth-write` | 3 / 2 | 0.80-0.84 |

Cała klatka przechodzi we wszystkich negatywach, czerwienią się tylko ROI.

Twierdzenie o teście głębi sprawdziłem dodatkowym, tymczasowym trybem `depth-test` (`flame.depth_test = true`): `rust.png` bajtowo identyczne z klatką poprawną w obu scenach i obu jakościach. Taki negatyw w tych scenach nie istnieje; „złe zasłanianie” pokrywają `on-top` i `depth-write`, a `depthTest: false` trzyma test danych. Plik przywróciłem.

4. Poprawka renderera. `material.depth_write &= material.depth_test` w `city_overlay_scene`. To jedyna ścieżka rysowania znaku, używa jej też okno (`src-tauri/src/gpu3d/scene.rs` `city_alert_batches`). Stan sprzed poprawki (`depth-write`) czerwony na końcowych ROI: 3 i 2 ROI, SSIM 0.80-0.84; po poprawce najgorszy ROI 0.987.

5. Dotychczasowe klatki. Własne klatki bazy `91c8e5ac4` kontra HEAD: medium 71 porównanych / 0 różnych, high 71 / 0.

## TESTY (rc 0 w każdej)

- renderer: `fmt --check`; `clippy -D warnings` bez cech i z `gpu`; `cargo test` 861/0; `cargo test --features gpu --test-threads=1` 1006/0, bez SKIPPED; `cargo +1.88 check --features gpu`.
- `engine_inputs`: fmt, clippy.
- `rust-port/client cargo test` 293/0.
- `src-tauri --features gpu3d`: clippy, `test --lib` 364/0 (11 ignored).
- `check-web-compare-high.mjs` 73/73, `actionlint`, `git diff --check`.
- `check-new-code-en.mjs` (baza `91c8e5ac4`): 0 trafień, 7 ostrzeżeń nieblokujących („MIAST” z ID tematu, „Miasto{}” w danych sceny).
- testy i skrypty node z planu bramek dla web_compare, lint, msrv i cargo-locked: zielone.
- Nie uruchamiałem: bramek frontend-v2 (diff tematu nie zmienia frontendu ani `gra/`), `--pelne`, natywnej aplikacji.

## Uwagi (nie wymagają Obrony)

1. Raport Operatora podaje `rust-port/client cargo test` 224/0. Faktycznie jest 293/0, także w jego własnym logu (`tmp-bunt/gates/client-test.log`). Różnica 69 odpowiada `siege_battle_client`. Wynik bramki zielony.
2. Tabela „przed i po” w raporcie Operatora pochodzi z pierwszej, niezacommitowanej wersji ROI. Pomiar na końcowych ROI jest w kryterium 4 wyżej.
3. `WEB_COMPARE_REVOLT` opisany w `tools/web_compare/README.md` i module sceny, brak go w nagłówku `run.sh`.
4. Liczby „najwyższy z 16 modeli cudów 1.25” z README nie odtwarzałem; wniosek, który z niej wynika (test głębi nie zmienia pikseli), potwierdziłem pomiarem.
5. Poza tematem, niezmierzone: `src/cities/overlay/mod.rs:139-140` (tabliczka miasta) ma `depth_test: false` i zapis głębi, ta sama klasa różnicy. Plik mieści się w `src/cities/**`, ale nie dotyczy znaku buntu. Kandydat na osobny temat.

BLOKADY: brak
ZMIANY/COMMIT: brak (Evaluator nie poprawia kodu; dodany tylko ten raport, niezacommitowany). Własne worktree usunięte, `.target` usunięty.
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
