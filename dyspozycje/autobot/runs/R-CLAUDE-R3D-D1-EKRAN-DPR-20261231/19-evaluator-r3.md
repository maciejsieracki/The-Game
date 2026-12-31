STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-EKRAN-DPR-20261231 (D1 RENDERER, poz. 63 EKRAN-SKALOWANIE-DPR)
GOAL: przy skalowaniu ekranu 1,25, 1,5 i 2 obraz portu ma te same rozmiary linii, etykiet i ikon co web i pilnuje tego stała kontrola.

# Evaluator, runda 3 (po scaleniu bazy partii 2)

## Werdykt

Kryteria końca są spełnione na scalonym stanie. Nie znalazłem wady w zakresie tematu, Obrona nie jest potrzebna.

Zastrzeżenie do GOAL bez zmian: renderer i kontrola są zgodne z webem, ale okno `src-tauri` nadal maluje płótna plakietek miast w skali 1. To miejsce poza allowlistą, opisane w README, wymaga osobnego tematu.

## ZMIANY/COMMIT

- Oceniany: `efdf527260c00d5b992cb6c44f3a806f1ed8d827`. Merge-base z bazą z dispatchu: `311ac2a5c`. Po scaleniu zakres mierzyłem wobec scalonej bazy `514eb8103`.
- `git diff 514eb8103 HEAD`: 14 plików (`rust-renderer.yml`, 7 raportów `00`-`17`, `tests/gpu_web_compare.rs`, `tests/gpu_web_compare/hidpi.rs`, `web_compare/{README.md, entry.ts, render-web.mjs, run.sh}`). Wszystkie w allowliście. `src/**`, `gra/`, `src-tauri`, client i `compare.mjs` bez zmian.
- Scalenie niczego nie zgubiło: linie diffu tematu przed scaleniem i po nim różnią się tylko licznikami scen (104), numerami linii `src-tauri`, importami i obsługą `dpr` scen `zoom_*` z bazy. `hidpi.rs` bez zmian wobec `5d6d6f5c6`.
- `SCENES` wobec bazy różni się tylko `hidpi_quarter`, `hidpi_half`, `hidpi_double` na końcu. Listy: 104 scen, 101 z ROI.
- Numery linii w README potwierdzone w kodzie: `scene.rs:415`, `:656`, `:1651`, `gpu3d/mod.rs:912`, `runtime.rs:285-306`.
- Kodu nie zmieniałem i nie commitowałem.

## Kryteria końca (pomiary własne, świeże worktree)

1. **Sceny.** `run.sh all` medium i high na commicie: rc 0, 104/104 w obu (baza 101/101). Klatki web i Rust: 800x500, 960x600, 1280x800. 17 ROI na scenę, wszystkie PASS. Obejrzałem `web.png` i `rust.png` przy skali 2 (medium): zgodne. Progi bez zmian.

   | Scena | medium MAE / BAD% / SSIM, najgorszy ROI | high MAE / BAD% / SSIM, najgorszy ROI |
   |---|---|---|
   | hidpi_quarter | 0,16 / 0,15 / 0,9930, line:12#1 0,9336 | 0,51 / 0,04 / 0,9901, line:7#0 0,9337 |
   | hidpi_half | 0,18 / 0,18 / 0,9906, stack:101 0,9634 | 0,44 / 0,03 / 0,9912, line:7#0 0,9329 |
   | hidpi_double | 0,14 / 0,12 / 0,9937, line:7#0 0,9082 | 0,36 / 0,04 / 0,9917, line:7#0 0,9372 |

   Liczby zgodne z raportem Operatora r3 i komentarzem w yml.
2. **Test danych.** Każda scena i jakość: płótna 218x60/205x60, 261x72/246x72, 348x96/328x96, "90 buffer sizes and 18 badge tables equal". Mutacje kodu produkcyjnego (`hidpi_half`, medium), każda czerwona i cofnięta przez kopię pliku:
   - `quality.rs`, limit `pixelRatioMax` + 1;
   - `quality.rs`, pominięty `pixel_ratio_mul`;
   - `raster/atlas/scale.rs`, `BADGE_MAX_TOTAL_SCALE` 4 na 9;
   - `raster/atlas/scale.rs`, plakietki w skali 1.
3. **Negatywy.** `canvas`, `frame`, `no-lines` x 3 skale x medium i high (high na scalonym stanie, czego Operator nie powtarzał): `run.sh` rc 1. Ręczny `compare.mjs` wobec dobrej klatki weba: FAIL 18/18. `canvas` pada na `name@7` i `name@12`, `frame` na 14-16 z 17 ROI, `no-lines` na 4 ROI linii (SSIM 0,07-0,78).
4. **Różnice.** W rendererze brak różnic zależnych od skali. Różnica w oknie opisana z miejscami.
5. **Skala 1.** 101 scen bazy `514eb8103` wobec commita: `rust.png`, `web.png`, `map.json`, `scene.json` identyczne bajtowo 101/101 w medium i high; `rust_lit.png` i `rust_dark.png` 3/3 i 19/19. Czas CI podany w README. Mój pomiar lokalny (baza i HEAD równolegle, obciążenie 13-19 na 4 rdzeniach): medium 1680 s wobec 1744 s, high 1460 s wobec 1496 s. Na runnerze CI nie zmierzony.

## TESTY

| Bramka | Wynik |
|---|---|
| renderer `cargo test --locked`, `--test-threads=1` | 869 passed, 0 failed, 2 ignored |
| renderer `cargo test --features gpu`, `REQUIRE_GPU=1` | 1020 passed, 0 failed, 3 ignored, 135 binariów, 0 SKIPPED |
| clippy 1.100.1 `-D warnings`, bez cech i `gpu` | rc 0 |
| `fmt --check`: renderer (stable i 1.100.1), src-tauri, client | rc 0 |
| `cargo +1.88 check --all-targets`, bez cech i `gpu` | rc 0 |
| `actionlint` 1.7.12 na `rust-renderer.yml` | rc 0 |
| `check-web-compare-high.mjs` | rc 0, 104/104, 0 wyjątków |
| `check-new-code-en.mjs --base 514eb8103` | 0 trafień |
| `git diff --check 514eb8103 HEAD` | rc 0 |
| `bramki-przed-push.mjs`, szybkie | niepełne, patrz uwaga 3 |

Nie uruchamiałem: testów i clippy `src-tauri` oraz testów `rust-port/client` (temat nie zmienia `src`, przyszły tylko ze scaleniem) ani natywnej aplikacji.

## Uwagi (bez Obrony)

1. Okno `src-tauri` (`gpu3d/scene.rs:415`, `:656`) maluje plakietki w skali 1. Orkiestrator powinien zarejestrować osobny temat; powinien on też objąć `render_target_size`, którego `checkHidpi` nie porównuje.
2. `rust-testy-po-lint` czerwony: 6 naruszeń, `rust-engine.yml:108` i `:239` (`always()`). Ten sam wynik daje baza `514eb8103`, temat tego pliku nie zmienia. Na obecnym wip (`9acd2c6ab`) tego kroku nie ma. Do załatwienia w bazie partii 2 przed pushem.
3. Mój przebieg bramek szybkich przerwał limit 560 s na `bridge-contract-engine` (kompilacja pod obciążeniem), więc 6 bramek od niej do końca listy nie ma wyniku; dotyczą mostu, frontendu i silnika, których temat nie zmienia. Przed przerwaniem czerwone były `rust-testy-po-lint` (uwaga 2) i `shellcheck-sledzone`: SC2337 w `.github/scripts/apt-install.sh:33` z lokalnym shellcheckiem, plik identyczny z bazą.
4. Próbne scalenie (`git merge-tree`) z obecnym wip (`9acd2c6ab`, 19 commitów przed HEAD) i z partią 2 nie ma konfliktów. Po integracji bramki trzeba powtórzyć na scalonym stanie.
5. Zakresu `gl.lineWidth` D3D11 nie dało się zmierzyć (brak Windows); trzymanie 1 px w referencji pozostaje założeniem. Sceny `hidpi_*` obejmują mapę świata, nie bitwę.

Worktree Evaluatora i katalogi budowania usunięte.

BLOKADY: brak dla tematu (czerwona bramka z bazy w uwadze 2).
RUNDY: 3/10.
NASTĘPNY KROK: Final Control, potem integracja przez orkiestratora i rejestracja tematu okna `src-tauri`.
DEPLOY/PUSH: NIE WYKONANO.
