STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-EKRAN-DPR-20261231
GOAL: Przy skalowaniu ekranu 1,25, 1,5 i 2 obraz portu ma te same rozmiary linii, etykiet i ikon co web i pilnuje tego stała kontrola.

# Evaluator, runda 2

Oceniany commit: `5d6d6f5c666d1040298b2a57d15b066568512f87`, baza `311ac2a5ce2e6240a85ed876df369a7ec3831a3d`. Mierzone we własnych świeżych worktree (commit i baza), usuniętych po pracy. Kodu nie poprawiałem i nie commitowałem.

## Werdykt

Kryteria końca są spełnione. Trzy ustalenia Final Control z rundy 1 są poprawione i zgadzają się z kodem. Nie znalazłem wady wymagającej Obrony.

GOAL jest spełniony w rendererze i jego kontroli. Aplikacja z oknem nadal ma rozmyte plakietki miast przy skali ekranu większej niż 1. To różnica w `src-tauri`, poza allowlistą, teraz opisana. Potrzebuje osobnego tematu.

## ZMIANY/COMMIT

- Diff wobec bazy: 8 plików, wszystkie w allowliście (`rust-renderer.yml`, `00-dispatch.md`, `tests/gpu_web_compare.rs`, `tests/gpu_web_compare/hidpi.rs`, `tools/web_compare/{README.md, entry.ts, render-web.mjs, run.sh}`). `src/**`, `gra/`, `src-tauri`, `client` i `compare.mjs` bez zmian.
- Runda 2 (`bb8e98296..5d6d6f5c6`): tylko `README.md` i komentarz w `run.sh`.
- Nowe sceny dopisane na końcu `SCENES`, `ROI_SCENES` i listy high.

## Ustalenia FC z rundy 1

| Ustalenie | Sprawdzenie | Wynik |
|---|---|---|
| 1. Różnica w oknie | `scene.rs:408`, `:649`, `:1547` (test-only `exported_labels`), `mod.rs:893`, `stat_chips.rs:137` (brak settera), `keys.rs:181` (klucz bez skali), `scale.rs` (`None` = 1) potwierdzone w kodzie. Web `cityMapStatChip.ts:149-152`, `:183-185`, klucz bez skali; w `gra/src` brak nasłuchu zmiany DPR. Rozmiary z tabeli zgodne z negatywem `canvas` przy trzech skalach. To samo wpisane w raporcie Operatora r2. | poprawione |
| 2. Czas CI w repo | README, "CI time". Mój pomiar 3 scen: 29 s medium i 40 s high przy obciążeniu 6-8 na 4 rdzeniach (README: 27 s i 35 s). Na runnerze CI nie zmierzony i README to mówi. | poprawione |
| 3. Komentarz `run.sh` | Zgodny z zachowaniem: `canvas` i `frame` kończą się błędem renderu weba (3/3), `compare.mjs` nie startuje; uruchomiony ręcznie pada na ROI. | poprawione |

## Kryteria końca (pomiary własne)

1. **Sceny.** `run.sh all` medium i high na commicie: rc 0, 77/77 w obu, 0 SKIPPED. `web.png` i `rust.png`: 800x500, 960x600, 1280x800. 17 ROI na scenę. Obejrzane: web i Rust przy 2 (medium), Rust przy 1,25 (high); zgodne. Progi bez zmian.

   | Scena | medium MAE / BAD% / SSIM, najgorszy ROI | high MAE / BAD% / SSIM, najgorszy ROI |
   |---|---|---|
   | hidpi_quarter | 0,16 / 0,15 / 0,9930, line:12#1 0,9336 | 0,51 / 0,04 / 0,9901, line:7#0 0,9337 |
   | hidpi_half | 0,18 / 0,18 / 0,9906, stack:101 0,9634 | 0,44 / 0,03 / 0,9912, line:7#0 0,9329 |
   | hidpi_double | 0,14 / 0,12 / 0,9937, line:7#0 0,9082 | 0,36 / 0,04 / 0,9917, line:7#0 0,9372 |

   Liczby zgadzają się z raportem Operatora r1 i komentarzem w yml.
2. **Test danych.** Każda scena i jakość: 90 rozmiarów bufora i 18 tabel płócien równe. Mutacje kodu produkcyjnego (`hidpi_half`, medium), cofnięte przez kopię pliku:
   - `quality.rs`, skala zignorowana: czerwone (rc 101, asercja `hidpi.rs:469`);
   - `quality.rs`, limit `pixelRatioMax` + 1: czerwone, np. `buffer dpr 1 low level 1 web 544x340 rust 640x400`;
   - `raster/atlas/scale.rs`, plakietki w skali 1: czerwone, płótna klatki i tabela.
3. **Negatywy.** `canvas`, `frame`, `no-lines` x 3 skale x 2 jakości: czerwone 18/18. Ręczny `compare.mjs` wobec dobrej klatki weba: `canvas` pada na `name@7` i `name@12` (6/6), `frame` na 14-16 ROI (6/6). `no-lines` pada na ROI linii (SSIM 0,07-0,78).
4. **Różnice.** W rendererze brak (diff `src/**` pusty, sceny przechodzą). Różnica w oknie opisana z miejscami (tabela wyżej).
5. **Skala 1.** Baza wobec commita, 74 sceny, medium i high: `rust.png`, `web.png`, `scene.json`, `map.json` identyczne bajtowo 74/74 każde. Czas CI w README.

Deklaracje README sprawdzone mutacjami harnessu:
- bez trzymania szerokości linii high przy skali 2 pada na 3 z 4 ROI linii (SSIM 0,7799-0,8692);
- z `TARGET_DZ = 0` medium pada na tabliczkach (plate:101 SSIM 0,6237 przy 1,5).

## TESTY

| Bramka | Wynik |
|---|---|
| run.sh all medium / high (77 scen) | rc 0 / rc 0 (510 s / 667 s, przebiegi równoległe) |
| cargo test bez cech, `--test-threads=1` | 856 passed, 0 failed, 2 ignored |
| cargo test `--features gpu`, `REQUIRE_GPU=1` | 1003 passed, 0 failed, 3 ignored, 0 SKIPPED |
| clippy 1.100.1 `-D warnings` (bez cech i gpu) | rc 0 |
| fmt --check (stable i 1.100.1) | rc 0 |
| cargo +1.88 check `--all-targets --features gpu` | rc 0 |
| actionlint z shellcheck | rc 0 |
| check-web-compare-high | rc 0, 77 / 77 |
| check-new-code-en `--base 311ac2a5c` | 0 trafień |
| git diff --check, `bash -n run.sh` | rc 0 |
| bramki-przed-push, szybkie (po `npm ci` w frontend-v2) | wszystkie zielone; długie i tylko-CI nie uruchomione przez to narzędzie |

Nie uruchamiałem testów `src-tauri` i `rust-port/client` (`src` renderera bez zmian) ani natywnej aplikacji.

## Uwagi (nieblokujące, bez Obrony)

1. `tests/gpu_web_compare/hidpi.rs:469`: gdy kod produkcyjny ignoruje skalę, test jest czerwony, ale komunikat mówi o krawędzi tabliczki, a nie o rozmiarach. Bez zmian od rundy 1.
2. Do tematu o oknie (wniosek z kodu, niezmierzony): po zmianie DPR w trakcie gry port bierze nową skalę bufora od następnej klatki (`runtime.rs`, `frame_size`), a web woła `setPixelRatio` tylko przy starcie i zmianie poziomu zoomu (`scene.ts:1630`, `:3243`). Rozmiary w stanie ustalonym, których dotyczy GOAL, są zgodne.
3. `render_target_size` w `src-tauri` nadal nie jest porównywane z webem; README to mówi.
4. Zakresu `gl.lineWidth` D3D11 nie dało się zmierzyć (brak Windows); trzymanie 1 px w referencji pozostaje założeniem.

BLOKADY: brak.
RUNDY: 2/10.
NASTĘPNY KROK: Final Control; osobny temat na dwie różnice w oknie `src-tauri`.
DEPLOY/PUSH: NIE WYKONANO.
