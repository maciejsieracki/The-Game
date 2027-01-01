# EVALUATOR r2 — R-CLAUDE-R3D-D1-TERENY-KOMPLET-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-TERENY-KOMPLET-20261231
GOAL: Każdy rodzaj terenu ma w porcie ROI barwy i wysokości zgodne z webem.

Oceniany commit: a3c1bfcf13e03c9c02e665b705d95427a4106686 (baza fde9d47a6f8ef753cdb5c066e990c4266b1dbe52).
Pomiary w świeżym worktree `eval--TERENY-KOMPLET-20261231-r2` i osobnym worktree bazy (oba po pomiarach usunięte).

## Werdykt

Wada z Final Control r1 (maska chmur wycinała błędne piksele na polarnym) jest naprawiona i potwierdzona
własnym pomiarem. Wszystkie pięć kryteriów końca spełnione. Nie znalazłem wady wymagającej Obrony.

## Kryteria końca (pomiar własny)

| nr | kryterium | wynik |
|---|---|---|
| 1 | scena i ROI dla 8 rodzajów, `run.sh all` medium i high | Spełnione: rc 0 w obu jakościach, po 90 razy RESULT PASS. 18 ROI terenu w każdej, wszystkie PASS; najwyższe MAE medium 0.22 (`height@plytkie_morze`), high 1.78 (`height@polarny`); najniższe SSIM 0.9811 i 0.9661 (`solid@wzgorza`). Progi bez zmian. |
| 2 | rodzaj bez ROI daje czerwony wynik | Spełnione: usunięty heks polarny z układu sceny, oba testy `terrain_kinds::*` FAILED ("terrain kinds without ROI: [\"polarny\"]", rc 101), `run.sh` rc 101. Plik przywrócony z kopii. `drop:polarny` (medium, high) i `drop:gory` (medium): błąd strony "kinds without a colour and a height ROI". |
| 3 | negatywy barwy i wysokości, w tym polarnego | Spełnione: macierz niżej. |
| 4 | różnice naprawione w rendererze z pomiarem | Spełnione: różnic nie ma, `src/` poza diffem; dokładne porównanie pryzmów i brył przechodzi. |
| 5 | dawne sceny bajtowo jak baza | Spełnione: klatki bazy z własnego worktree fde9d47a6, `cmp` rust.png: medium 87/87 identyczne, high 87/87 identyczne. |

## Negatywy

Macierz `WEB_COMPARE_TERRAIN_ROI_ONLY=1`, 166 przypadków na jakość: color wszystkie 56 par, swap wszystkie
56 par, height ±0.02 i ±0.04 dla 8 rodzajów, patch dla 4 płaskich lądów w skalach 0.2 / 0.25 / 0.35 / 0.45,
solid góry i wzgórza po 3 mnożniki.

- medium: 166 razy rc 1.
- high: 164 razy rc 1, 2 razy rc 0: `height:pustynia=±0.02` (opisane w README; łapie to dokładne porównanie).
- `patch:polarny` 0.2 / 0.25 / 0.35 / 0.45: `color@polarny` FAIL, px 1624 (pełny ROI), MAE 25.52 / 38.98 /
  74.52 / 111.10 (medium), 25.45 / 39.73 / 74.60 / 111.16 (high). Liczby z README dla 0.35 i 0.45 zgodne.
- Najsłabszy przypadek: `patch:laka=0.2`, MAE 8.31 (medium), 8.50 (high) przy progu 8, czyli nadal czerwony.

Pełny przebieg `run.sh` z dokładnym porównaniem (bez `ROI_ONLY`), wszystkie rc 1:

- `patch:polarny=0.45` i `0.35` (medium, high): cała klatka PASS, czerwone tylko `color@polarny`
  (dokładne porównanie łaty nie widzi, zgodnie z README).
- `height:polarny=-0.01` (medium, high), `-0.2` i `0.3` (medium): "13,7 top: web 0.46, Rust ...".
- `solid:gory=0.99,0.99,0.99`: "solid colors ... 0.4784 / 0.4736".
- `color:morze=plytkie_morze`, `color:polarny=laka`: błąd "colour".

## Zakres i zgodność z raportami

- Diff względem bazy: 8 plików (w tym dispatch), wszystkie z allowlisty; bez `src/`, `gra/`, `list_cache.rs`
  i zmian progów. Przeczytany w całości. Listy scen dopisane na końcu. `git diff --check` rc 0.
- Commit rundy a3c1bfcf1: 4 pliki, zgodnie z raportem Operatora r2.
- `cloudMask: false` ustawiają tylko ROI scen terenu; ROI bez tego pola liczone jak dotąd. Test
  `every_terrain_kind_has_a_colour_and_a_height_roi` wymaga flagi na każdym ROI terenu.
- Obejrzane klatki web, rust i rust z ramkami ROI trzech scen (high): zgodne, ROI leżą na właściwych heksach.
- Liczby Operatora r2 (866 i 1017 testów, 90/90, 87/87 identycznych klatek, MAE i SSIM) potwierdzone.

## Uwagi (bez wymaganej poprawki)

- Poza scenami terenu i w metryce całej klatki maska chmur działa jak dotąd. To stan sprzed tematu.
- ROI ma próg: `height:pustynia=±0.02` w high przechodzi przez sam ROI; łapie to dokładne porównanie,
  które w CI jest włączone.
- Zdanie w README "The whole frame PASSes every one of them" dotyczy opisanych 9 par. Przy pełnej macierzy
  kilka innych par z dużym heksem (np. `color:laka=polarny`, `swap:laka=plytkie_morze`) daje także
  FRAME FAIL (4 z 112 przypadków color/swap na jakość). Wynik jest nadal czerwony, nic to nie przepuszcza.
- CI ma inną wersję Mesa; zapas ROI mierzony tylko lokalnie (Mesa 25.2.8).

## TESTY (rust-port/renderer, a3c1bfcf1)

- `cargo test --locked --all-targets`: rc 0, 866 passed, 0 failed, 2 ignored.
- to samo z `--features gpu -- --test-threads=1`: rc 0, 1017 passed, 0 failed, 3 ignored, 0 SKIPPED.
- `cargo +1.100.1 clippy --locked --all-targets -- -D warnings` (bez cech i gpu): rc 0.
- `cargo +1.88 check --locked --all-targets` (bez cech i gpu): rc 0; `cargo fmt --check`: rc 0.
- `run.sh all` medium i high (osobne CARGO_TARGET_DIR): rc 0.
- `actionlint rust-renderer.yml`: rc 0 (bez shellcheck); `check-web-compare-high.mjs`: 90/90, rc 0.
- `node tools/bramki-przed-push.mjs` (szybkie): czerwonych brak, i18n-kod-en zielone; WYNIK: NIEPELNY
  (długie bramki w tym przebiegu nieuruchomione; renderer sprawdzony osobno wyżej).
- Pominięte: src-tauri gpu3d i rust-port/client (`src/` bez zmian), bridge-contract i testy frontend-v2,
  quality low dla nowych scen, CI.

ZMIANY/COMMIT: brak (Evaluator nie poprawia kodu i nie commituje). Zapisany tylko ten raport.
BLOKADY: brak.
RUNDY: 2/10.
NASTĘPNY KROK: Final Control.
DEPLOY/PUSH: NIE WYKONANO
