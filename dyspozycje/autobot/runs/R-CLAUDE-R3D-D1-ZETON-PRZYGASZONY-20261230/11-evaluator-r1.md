STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-ZETON-PRZYGASZONY-20261230
GOAL: Jednostka czekająca na odsłonięcie wygląda w porcie jak w webie (żeton 0,45, tabliczka czytelna) i pilnuje tego stała kontrola.
ZMIANY/COMMIT: oceniany `fff6a40776b5897e46bf25afaf1976e59942da75`, baza `b5cfc5787d236b3e0b3173fa010386f1f8e65aff`. Evaluator nie zmieniał kodu i nie commitował.
RUNDY: 1/10

## Werdykt

Wszystkie cztery kryteria końca potwierdzone własnym pomiarem. Nie ma wad do naprawy przez Obronę.

Uwaga do GOAL: w działającej grze żeton nadal nie będzie przygaszony, bo `rust-port/engine/src/domain/render_frame.rs:659` ustawia `dimmed: false` (luka zadeklarowana w `:322-327`). Silnik jest poza allowlistą, a dispatch kazał w takim przypadku zrobić część rendererową i opisać brak. Potrzebny osobny temat silnika.

## Zakres diffu

8 plików, 3 commity (dispatch `bad0853fe`, `11786d347`, `fff6a4077`). Wszystkie w allowliście: `.github/workflows/rust-renderer.yml`, `00-dispatch.md`, `rust-port/renderer/tests/{gpu_units,gpu_web_compare,map_units_tokens}.rs`, `tools/web_compare/{README.md,entry.ts,run.sh}`. Przeczytałem cały diff (poza plikiem dispatchu, który przeczytałem przez `git show`). `rust-port/renderer/src`, `gra/`, engine, view-model i client bez zmian. Scena i wpisy na listach dopisane na końcu. Progi bez zmian.

## Web (pin 07d2fbd72) wobec raportu Operatora

Potwierdzone: `units.ts:474` i `:6060-6086` (próg `min(baza, 0,45)`, tylko `tokenMaterials`), `:6115-6177`, łódź w `mats` (`:5708-5723`), `main.ts:4518-4520`, `:39869-39871`, `:14553`, `:15009-15012`, `:43776`, `:13988`. Port: `token.rs` `apply_deferred_dim`, `consts.rs:133-134`, DTO `view-model/src/units.rs:44-45`.

## Kryteria końca (świeży worktree na fff6a4077 i osobny na bazie)

1. Scena `deferred_token`: `run.sh all` medium i high rc 0, po 75 scen. MAE / SSIM kadru po maskowaniu: medium 0,113 / 0,9956, high 0,343 / 0,9930. Wszystkie 8 ROI przechodzi, najniższe: medium 0,9830 `plate@604`, high 0,9789 `model@601`. Zgodne z raportem i README.
2. Testy stanu: `map_units_tokens` 19/19. Własne mutacje w kopii, każda czerwona: brak straży idempotencji, mnożnik zamiast progu, przeciek na inne żetony, brak przywrócenia `transparent`, brak przygaszenia po przebudowie, przygaszenie tylko części materiałów, próg 0,3. Mutacja `list_cache.rs` (cache ignoruje zmianę drzewa): test `unit_batch_cache_follows_the_deferred_dim` czerwony.
3. Negatywy (rc 1, cały kadr przechodzi, czerwone tylko ROI):

| SSIM | medium | high |
|---|---|---|
| NO_DIM `model@602/603/604` | 0,8330 / 0,8269 / 0,8285 | 0,8323 / 0,8435 / 0,8374 |
| DIM_PLATE `plate@602/603/604` | 0,7377 / 0,6589 / 0,6338 | 0,7345 / 0,6545 / 0,6355 |
| DROP_OBJECT `model@601`, `plate@601` | 0,4082 / 0,2457 | 0,4337 / 0,2737 |

4. Identyczność bajtowa 74 dotychczasowych scen z bazą: medium 170 plików PNG, high 214 (bez `diff.png`), 0 różnic.

Klatki obejrzane (web, Rust, NO_DIM, DIM_PLATE): web i Rust wyglądają tak samo, figurki i łódź przygaszone, tabliczki pełne; negatywy widać gołym okiem.

## Bramki

- `cargo test --locked --all-targets`: 858 passed, 0 failed, 2 ignored.
- `cargo test --features gpu` (`--test-threads=1`, `REQUIRE_GPU=1`): 1006 passed, 0 failed, 3 ignored (1005 z raportu Operatora plus test cache).
- clippy 1.100.1 `-D warnings` (oba warianty), `cargo +1.88 check` (oba), `fmt --check`: rc 0.
- `actionlint rust-renderer.yml` rc 0 (binarka ze scratchpadu); `check-web-compare-high.mjs` rc 0 (75/75); `git diff --check` czysty; `check-new-code-en.mjs` na zakresie baza..fff6a4077: 0 trafień.
- `bramki-przed-push.mjs` (szybkie): 13 zielonych, 0 czerwonych, WYNIK „NIEPEŁNY” (brak shellcheck dla actionlint, brak `node_modules` frontend-v2; diff nie dotyka frontendu).
- Nie uruchamiane: `src-tauri --features gpu3d` i `rust-port/client` (dispatch wymaga ich po zmianie `src`, a `src` bez zmian), `check-reference.sh`, natywna aplikacja.

## Obserwacje nieblokujące (bez wymaganej poprawki)

- Mutacja „żeton utworzony w tej klatce nie jest przygaszany” (`map_units/mod.rs:368`, `dimmed && rebuild.is_some()`) przechodzi cały `cargo test --features gpu`. Łapie ją scena `deferred_token` (`gpu_web_compare.rs:6022`, „unit:602#1 transparent”), która działa w kroku medium CI, więc stała kontrola istnieje. To główny przypadek z gry (nowo wyprodukowana jednostka); przy okazji można dodać `deferred_dim()` po pierwszym `sync` w `deferred_dim_survives_a_rebuild_without_a_stale_base`.
- W webie odroczona jednostka rodzi się na heksie miasta (`main.ts`, `q: city.q, r: city.r`), a scena nie ma miasta. Żetonu przygaszonego na mieście (skala i `renderOrder` 55) nie zmierzyłem w obrazie. Kryteria tego nie wymagają; warto sprawdzić w temacie silnika, gdy przygaszenie zacznie być widoczne w grze.
- Nagłówek `run.sh` nie wymienia `WEB_COMPARE_NO_DIM` ani `WEB_COMPARE_DIM_PLATE` (opisane w README i w nagłówku testu).

## Sprzątanie

Oba moje worktree, katalog roboczy i `wt-zeton/.target` usunięte.

BLOKADY: brak dla zakresu tematu. Poza allowlistą: źródło `dimmed` w silniku.
NASTĘPNY KROK: Final Control; orkiestrator zakłada temat silnika na `dimmedUnitIds` w `render_frame.rs`.
DEPLOY/PUSH: NIE WYKONANO
