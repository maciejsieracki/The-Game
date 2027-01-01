# OPERATOR r2 — R-CLAUDE-R3D-D1-TERENY-KOMPLET-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-TERENY-KOMPLET-20261231
GOAL: Każdy rodzaj terenu ma w porcie ROI barwy i wysokości zgodne z webem.

## Ustalenie Final Control r1 — naprawione

Maska chmur w `compare.mjs` uznawała polarny (0xeef2f8) za chmurę i wycinała z pomiaru ciemne błędne
piksele Rusta. Poprawka:

- `tools/web_compare/compare.mjs`: ROI z `cloudMask: false` jest mierzone na wszystkich pikselach
  (inna wartość niż boolean = błąd, rc 2). ROI bez tego pola działają jak dotąd.
- `tests/gpu_web_compare/terrain_kinds.rs`: flagę ustawia tylko `roi()` scen terenu; test
  `every_terrain_kind_has_a_colour_and_a_height_roi` wymaga jej na każdym ROI. `scene()` nadal
  sprawdza, że żadna chmura nie zasłania ROI.
- Nowy negatyw `WEB_COMPARE_TERRAIN=patch:<teren>=<skala>` (tylko płaski ląd): ciemny sześciokąt
  morza, `<skala>` razy heks, 0.02 nad powierzchnią. Kopia zachowuje heks źródła, więc dokładne
  porównanie jej nie widzi i sądzi samo ROI.
- `tools/web_compare/README.md` i nagłówek `run.sh`: opis flagi i negatywu.
- Progi, cała klatka i pozostałe sceny bez zmian.

## Pomiar przed i po (`patch:`, te same klatki, compare.mjs z ce9ab004e i nowy)

MAE `color@<teren>`; "przed" = stary compare.mjs.

| negatyw | medium przed | medium po | high przed | high po |
|---|---|---|---|---|
| `patch:polarny=0.45` | 0.00 PASS (px 373) | 111.10 FAIL (px 1624) | 0.27 PASS (px 338) | 111.16 FAIL |
| `patch:polarny=0.35` | 0.00 PASS (px 788) | 74.52 FAIL | 0.62 PASS (px 751) | 74.60 FAIL |
| `patch:pustynia=0.45` | 62.36 FAIL | 62.36 FAIL | 62.44 FAIL | 62.44 FAIL |
| `patch:laka=0.45` | 37.97 FAIL | 37.97 FAIL | 38.09 FAIL | 38.09 FAIL |
| `patch:rownina=0.45` | 52.35 FAIL | 52.35 FAIL | 52.52 FAIL | 52.52 FAIL |

Cała klatka PASS w każdym z nich. Klatki polarnego (web, patch 0.45, patch 0.35; medium i high)
obejrzane: ciemna dziura w środku heksa jest wyraźnie widoczna.

## Macierz negatywów po zmianie (ROI_ONLY=1, medium i high)

66 przypadków na jakość (color 9, swap 9, solid 6, height ±0.02 i ±0.04, drop 8, patch 2):
medium 66 razy rc 1; high 64 razy rc 1 i 2 razy rc 0, czyli `height:pustynia=±0.02` (jak w r1,
opisane w README; dokładne porównanie to łapie). Cała klatka w żadnym przypadku nie jest FAIL.

Polarny mierzony teraz na pełnych ROI: `swap:polarny=pustynia` (wskazany przez FC) daje czerwone
`color@polarny` i `height@polarny` w obu jakościach, `height@polarny` MAE 42.51 (medium) i 42.74 (high).

## ZMIANY/COMMIT

a3c1bfcf13e03c9c02e665b705d95427a4106686 (baza rundy ce9ab004e). 4 pliki, wszystkie na allowliście:
`rust-port/renderer/tests/gpu_web_compare/terrain_kinds.rs`,
`rust-port/renderer/tools/web_compare/{compare.mjs,README.md,run.sh}`. Bez `src/` i `gra/`.

## TESTY (rust-port/renderer)

- `cargo test --locked --all-targets`: 866 passed, 0 failed, 2 ignored.
- to samo z `--features gpu -- --test-threads=1`: 1017 passed, 0 failed, 3 ignored, 0 SKIP.
- `cargo +1.100.1 clippy --all-targets -D warnings` (bez cech i gpu): rc 0; `cargo fmt --check`: rc 0.
- `cargo +1.88 check --locked --all-targets --features gpu`: rc 0.
- `run.sh all` medium i high: rc 0, po 90 razy RESULT PASS. 18 ROI terenu w każdej jakości, 0 FAIL;
  najwyższe MAE medium 0.22 (`height@plytkie_morze`), high 1.78 (`height@polarny`); najniższe SSIM
  medium 0.9811, high 0.9661 (`solid@wzgorza`).
- 87 dawnych scen medium i 87 high: `rust.png` identyczne bajtowo z klatkami bazy fde9d47a6 (0 różnic).
- `node tools/check-web-compare-high.mjs`: 90/90, rc 0; `actionlint rust-renderer.yml`: rc 0;
  `git diff --check`: rc 0.
- `node tools/bramki-przed-push.mjs` (szybkie, po commicie): czerwonych brak, w tym i18n-kod-en.
  WYNIK: NIEPELNY — NIE SPRAWDZONO dwóch bramek frontend-v2 (brak node_modules; temat nie dotyka
  frontendu) i actionlint w bramce (brak shellcheck).
- Pominięte: src-tauri gpu3d i rust-port/client (`src/` bez zmian), CI.

## Uwagi

- Poza scenami terenu maska chmur działa jak dotąd: ciemny błąd Rusta na jasnoszarej plamie weba
  (np. polarny w innej scenie albo w metryce całej klatki) nadal może być wycięty z pomiaru. Nie
  zmieniałem tego (ustalenie FC: pozostałe sceny bez zmian).
- CI ma inną wersję Mesa; zapas ROI mierzony tylko lokalnie.

BLOKADY: brak.
RUNDY: 2/10.
NASTĘPNY KROK: Evaluator, potem Final Control.
DEPLOY/PUSH: NIE WYKONANO
