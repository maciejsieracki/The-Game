STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-EKRAN-DPR-20261231 (D1 RENDERER, poz. 63 EKRAN-SKALOWANIE-DPR)
GOAL: przy skalowaniu ekranu 1,25, 1,5 i 2 obraz portu ma te same rozmiary linii, etykiet i ikon co web i pilnuje tego stała kontrola.

# Operator, runda 4 (scalenie wip z partią 3)

## Wynik w skrócie

`origin/rust-port-wip/civ3-claude-20261220` @ `8a8d6d0ba0` (zawiera `e42bc9cf78`) jest scalony z `3ec04ea527`. Cztery konflikty rozwiązane z zachowaniem obu stron. `run.sh all` medium i high ma rc 0 (107/107, baza 104/104). Klatki wszystkich 104 scen bazy są identyczne bajtowo z bazą. Progi bez zmian.

Po scaleniu `clippy` 1.100.1 padał na `hidpi.rs` (`chunks_exact_to_as_chunks`, 2 miejsca). Poprawione w osobnym commicie. Jedyna czerwona bramka to `shellcheck-sledzone`, tak samo czerwona na samej bazie.

## ZMIANY/COMMIT

- `354a59e7b0bf66b9fa556ac632f000e93c3af5cd`: scalenie `8a8d6d0ba0` (rodzice `3ec04ea527`, `8a8d6d0ba0`).
- `4c4c42d421c53445c6ee139eda52e1ff1675227d` (końcowy): `tests/gpu_web_compare/hidpi.rs`, `chunks_exact(3)` i `chunks_exact(2)` na `as_chunks`.

Konflikty:

| Plik | Rozwiązanie |
|---|---|
| `rust-renderer.yml` | lista high: sceny bazy, potem `hidpi_*` na końcu; oba bloki komentarzy; nazwa kroku "107 scenes" |
| `tests/gpu_web_compare.rs` | `SCENES` = lista bazy (z `reveal_land`, `reveal_rivers`, `deferred_token`) + 3 `hidpi_*` |
| `web_compare/README.md` | sekcja bazy "Dimmed token", po niej "Display scale" |
| `web_compare/run.sh` | `ROI_SCENES` = lista bazy + 3 `hidpi_*` |

`entry.ts` scalił się bez konfliktu.

Liczniki i numery linii:
- liczba scen 104 na 107 w README (2 miejsca) i w komentarzu `rust-renderer.yml`;
- README: `gpu3d/mod.rs:912` na `:944` (obsługa `ScaleFactorChanged` po zmianach bazy);
- pozostałe odwołania sekcji (`scene.rs:415`, `:656`, `:1651`, `runtime.rs:285-306`, `stat_chips.rs:137`, `keys.rs:181`) sprawdzone, bez zmian.

`git diff --name-only 8a8d6d0ba0 HEAD` mieści się w allowliście (workflow, `renderer/tests`, `tools/web_compare`, raporty tematu). `renderer/src`, `src-tauri` i `gra/` bez zmian tematu.

## TESTY

Wszystko na `4c4c42d421` lub na drzewie o tym samym kodzie.

| Kontrola | Wynik |
|---|---|
| renderer `cargo test` bez cech, `--test-threads=1` | rc 0, 871 passed, 0 failed, 2 ignored |
| renderer `cargo test --features gpu`, `REQUIRE_GPU=1` | rc 0, 1023 passed, 0 failed, 3 ignored, 135 binariów |
| renderer clippy 1.100.1 `-D warnings`, bez cech i `gpu` | rc 0 (po poprawce `hidpi.rs`) |
| `cargo +1.88 check --all-targets`, bez cech i `gpu` | rc 0 |
| `src-tauri` clippy `--all-targets --features gpu3d` | rc 0 |
| `src-tauri` test `--lib --features gpu3d`, `REQUIRE_GPU=1` | rc 0, 426 passed, 0 failed, 14 ignored |
| `rust-port/client` `cargo test` | rc 0, 293 passed, 0 failed |
| `rust-port/client` clippy 1.100.1 | rc 0 |
| `cargo fmt --check`: renderer, `src-tauri`, client | rc 0 |
| `run.sh all` medium | rc 0, 107/107 (baza 104/104) |
| `run.sh all` high | rc 0, 107/107 (baza 104/104) |
| `actionlint` (z shellcheck 0.12.0) | rc 0 |
| `check-web-compare-high.mjs` | rc 0, 107/107, 0 wyjątków |
| `check-new-code-en.mjs --base 8a8d6d0ba0` | 0 trafień |
| `git diff --check 8a8d6d0ba0 HEAD` | rc 0 |
| `bramki-przed-push.mjs --plan` i szybkie | wszystkie sprawdzone; 1 czerwona (`shellcheck-sledzone`), w tym zielone obie bramki `frontend-v2` i `rust-testy-po-lint` |

`shellcheck-sledzone`: SC2337 w `.github/scripts/apt-install.sh:33`. Uruchomiony na czystym drzewie `8a8d6d0ba0` daje to samo (rc 1). Plik poza allowlistą.

Długich bramek przez `--pelne` nie uruchamiałem. `bridge-contract-cjs` i długie testy node `frontend-v2`: NIE SPRAWDZONE.

### Identyczność bajtowa z bazą `8a8d6d0ba0`

Baza w osobnym worktree i z osobnym `CARGO_TARGET_DIR` (po pomiarze usunięte). `cmp` dla 104 scen bazy:

| Plik | medium | high |
|---|---|---|
| `rust.png`, `web.png`, `map.json`, `scene.json` | 104/104 identyczne | 104/104 identyczne |
| `rust_lit.png`, `rust_dark.png` (sceny z warstwą) | 3/3 | 19/19 |

Po stronie HEAD dochodzą tylko `hidpi_quarter`, `hidpi_half`, `hidpi_double`.

### Sceny `hidpi_*`

| Scena | Obie klatki | medium: MAE / SSIM / najgorsze ROI | high: MAE / SSIM / najgorsze ROI |
|---|---|---|---|
| quarter (1,25) | 800x500 | 0,16 / 0,9930 / 0,9336 `line:12#1` | 0,51 / 0,9901 / 0,9337 `line:7#0` |
| half (1,5) | 960x600 | 0,18 / 0,9906 / 0,9634 `stack:101` | 0,44 / 0,9912 / 0,9329 `line:7#0` |
| double (2) | 1280x800 | 0,14 / 0,9937 / 0,9082 `line:7#0` | 0,36 / 0,9917 / 0,9372 `line:7#0` |

MAE i SSIM całości z pomiaru z maską. Po 17 ROI, wszystkie PASS. Liczby w `rust-renderer.yml` (dopisane przez temat) są nadal aktualne. Log strony: "90 buffer sizes and 18 badge tables equal", płótna 218x60/205x60, 261x72/246x72, 348x96/328x96. Obejrzałem `web.png` i `rust.png` sceny `hidpi_double` (medium): bez widocznych różnic.

### Negatywy (medium i high)

| `WEB_COMPARE_HIDPI` | `run.sh` | ręczne porównanie z dobrą klatką weba, ROI FAIL z 17 |
|---|---|---|
| `canvas` | rc 1 medium i high (rozmiar płócien) | 2 (`name@7`, `name@12`) w każdej scenie |
| `frame` | rc 1 medium i high (rozmiar bufora i płócien) | medium 16; high 14-15 |
| `no-lines` | rc 1 medium i high (ROI linii) | `run.sh` porównuje sam: 4 ROI `line:*` na scenę |

### Czas

Lokalnie, 4 rdzenie, baza i HEAD równolegle, przy obcych procesach: medium 1680 s wobec 1633 s (+47 s), high 1469 s wobec 1441 s (+28 s). README podaje około +27 s i +35 s. Na runnerze CI czas nie jest zmierzony.

## Uwagi

1. Wip przesunął się w trakcie rundy do `b8c6bb409e` (51 commitów po `8a8d6d0ba0`). Nie rusza `rust-port/renderer` ani `rust-renderer.yml`; `git merge-tree` z HEAD przechodzi bez konfliktów. Nie scalałem drugi raz.
2. `shellcheck-sledzone` czerwony z bazy: do osobnej poprawki.
3. Okno `src-tauri` nadal maluje płótna plakietek miast w skali 1 (opis w README, "Difference in the window"). Potrzebny osobny temat.

BLOKADY: brak.
RUNDY: 4/10.
NASTĘPNY KROK: Evaluator, potem Final Control i integracja przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO.
