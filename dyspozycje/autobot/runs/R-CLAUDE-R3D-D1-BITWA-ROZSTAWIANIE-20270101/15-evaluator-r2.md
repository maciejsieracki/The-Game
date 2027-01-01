# Evaluator r2: R-CLAUDE-R3D-D1-BITWA-ROZSTAWIANIE-20270101 (D1 poz. 70), po scaleniach

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-BITWA-ROZSTAWIANIE-20270101
GOAL: faza rozstawiania wygląda w porcie jak w webie i pilnuje tego stała kontrola.
Oceniany commit: `d5fe0f99f8b4da374f6085848cb94d0d542979b3`, baza dispatchu `57f90fa57`, pin web `07d2fbd72`.

## Werdykt

Kryteria końca 1-5 potwierdziłem własnym pomiarem w świeżym worktree. Scalenia nie zepsuły ani scen rozstawiania, ani scen obu rodziców. Jedno drobne ustalenie dotyczy dokumentacji (numer linii weba w README). Kodu nie poprawiałem.

## Zakres diffu

- `57f90fa57..d5fe0f99f8` zawiera też treść wip (`500b84059c`) i D1-69 (`1b23de88aa`) z dwóch scaleń, więc zakres tematu mierzyłem wobec rodziców.
- Zmiany tematu poza raportami (`git diff 1b23de88aa d5fe0f99f8`): 11 plików, wszystkie w allowliście (`rust-renderer.yml`, `renderer/src/{gpu.rs,gpu/battle.rs,gpu/objects.rs}`, `renderer/tests/**`, `renderer/tools/web_compare/**`). `list_cache.rs`, `compare.mjs`, progi, `gra/`, engine, client i `src-tauri` bez zmian.
- Ręczne rozwiązania konfliktów przeczytałem przez `git show --remerge-diff` (`22eecf9487`, `3373a3e23d`): obie strony zachowane, listy scen dopisane na końcu. Scalenie `DeployQueries` z `Lookups` dodaje filtr strony w `player_unit` także dla scen rozkazów; ich klatki są bajtowo bez zmian.
- Elementy weba (`_buildDeployZone`, `_appendDeployCellOutline`, `_refreshDeployGhosts`, `_refreshDeployGhostsAt`) porównałem z pinem: zgodne.

## Kryteria końca

| nr | kryterium | mój wynik |
|---|---|---|
| 1 | sceny z ROI, `run.sh` medium i high, rc 0 | `WEB_COMPARE_SCENES=all`: medium rc 0, 129/129 PASS; high rc 0, 129/129 PASS. ROI w scenach deploy: 30 / 36 / 36 / 41 / 36, czerwonych 0 |
| 1 | każdy ROI czerwienieje po usunięciu części | 50 usunięć w medium i 50 w high (każda część w każdej z 5 scen): każdy ROI usuniętej części FAIL |
| 2 | dane: położenie, kolor, kolejność | porównanie strony w każdym przebiegu przeszło; `battle3d_deploy_lines` 3/3 |
| 3 | negatywy czerwone | obraz: `zone-shift`, `edge-swap`, `ghost-colour`, `ghost-shift`, `dash-solid`, razem z usunięciami 71/71 rc 1 w medium i 71/71 w high. Dane (`WEB_COMPARE_BATTLE_DATA=1`, medium): 8/8 czerwonych, na porównaniu obiektów (kolor, zamiana krawędzi, kreski) albo kolejności rysowania (położenie, brak obrysu, kotwicy, pierścieni) |
| 4 | pomiar przed i po | stary `src` (z `1b23de88aa`) z nowymi scenami: `battle_deploy` PASS i klatka identyczna z nową; 4 sceny z duchami: cała klatka PASS, 16/16 ROI krawędzi FAIL, SSIM medium 0,636-0,879, high 0,644-0,887. Po zmianie PASS |
| 5 | dotychczasowe klatki identyczne z bazą | `cmp rust.png` wobec `1b23de88aa`: medium 124/124, high 124/124; 5 scen deploy wobec `412c0f4860`: 5/5 i 5/5. `scene.json` różni się tylko w `battle_siege` (`battle.opts.deployPlayerSide: "atk"`, znane z FC r1) |

Cała klatka w scenach deploy (MAE / BAD% / SSIM): medium 0,41-0,50 / 0,07 / 0,995; high 0,13-0,17 / 0,06-0,07 / 0,996-0,997. Najmniejsze SSIM ROI rozstawiania: medium 0,911 (`outline@4/edge0`, drag) i 0,918 (`zone-line-red`), high 0,951.

Klatki web i Rust `battle_deploy_drag` i `_hover` obejrzałem: pierścienie, dyski, kotwica, obrys ciągły i przerywany w tych samych miejscach i kolorach.

## TESTY

- renderer `cargo test`: 878 passed, 0 failed, 2 ignored; `--features gpu --test-threads=1`: 1036 passed, 0 failed, 3 ignored.
- `cargo +1.100.1 fmt --check`, clippy `--all-targets -D warnings` (bez i z `gpu`), `cargo +1.88 check --all-targets` (bez i z `gpu`): rc 0.
- `src-tauri --features gpu3d`: clippy rc 0; `test --lib`: 486 passed, 0 failed, 14 ignored.
- `rust-port/client cargo test`: 305 passed, 0 failed.
- `check-web-compare-high` rc 0 (129/129); `check-new-code-en --mode error --base 500b84059c`: 0 trafień, 3 ostrzeżenia; `git diff --check 500b84059c HEAD` czysty.
- `bramki-przed-push.mjs` (szybkie): wszystko zielone poza `clean-test-binaries-testy` (77 ok, 8 FAIL) przy moim `TMPDIR` w scratchpadzie. Ten sam test bez `TMPDIR`: 85 ok, 0 FAIL, a `tools/` jest takie samo jak w wip `500b84059c`. `actionlint` i `shellcheck-sledzone` (skrypt ich nie sprawdził) uruchomione osobno z shellcheck 0.9.0: rc 0.
- Próbne scalenie z aktualnym wip `5c0363d051` (`git merge-tree`): bez konfliktów, 129 scen w `SCENES` i w kroku high. Bramek na wyniku scalenia nie uruchamiałem.

Uwagi do metody: `run.sh all` i klatki baz budowane zwykłym debugiem. Negatywy obrazu liczyłem binarką testu z `opt-level=2` (klatki bajtowo równe debugowym w `drag` i `hover`, medium i high) i `compare.mjs` wobec czystej klatki weba. Pierwszy przebieg negatywów zatrzymał limit czasu zadania w tle; powtórzyłem go, wyniki powyżej są kompletne.

## Ustalenia

1. `rust-port/renderer/tools/web_compare/README.md:3149` (drobne, tylko dokumentacja): `_refreshDeployGhostsAt` podane jako `:16847`, w pinie `07d2fbd72` definicja jest w `battleScene.ts:16846`. Final Control r1 to odnotował, w rundzie 2 zostało bez zmian. Poprawka: wpisać `:16846`; kodu i scen nie ruszać.

## Obserwacje (bez żądania poprawki)

- `zone-shift` czerwieni tylko 3 ROI linii: przesunięcie o 1 kafel nie zmienia wypełnień w miejscach ich ROI. Położenie płaszczyzn pilnuje porównanie danych.
- Okno gry nadal nie uruchamia fazy rozstawiania (`open_siege` w `src-tauri`, brak wyboru jednostek). Poza allowlistą; potrzebuje osobnej pozycji w rejestrze, inaczej gracz nie zobaczy efektu.
- Ramki i numery grup to poz. 71.
- D1-69, scalone do tej gałęzi, jest już na wip.

## ZMIANY/COMMIT

Brak zmian w kodzie i brak commitów. Jedyny nowy plik to ten raport (niezacommitowany). Moje worktree oceny i baz, katalog roboczy i `.target` usunięte.

## BLOKADY
Brak.

## RUNDY
2/10.

## NASTĘPNY KROK
Obrona: poprawka numeru linii w README (ustalenie 1), potem Final Control.

## DEPLOY/PUSH: NIE WYKONANO
