STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-TERENY-KOMPLET-20261231
GOAL: Każdy rodzaj terenu ma w porcie ROI barwy i wysokości zgodne z webem.

# Evaluator, runda 1

Oceniany commit: 57fddb7004fb4c790b014d71ef012ab586a95ae9 (baza fde9d47a6f8ef753cdb5c066e990c4266b1dbe52).
Pomiary w świeżym worktree `eval--TERENY-KOMPLET-20261231-r1` (po pomiarach usunięty).

## Werdykt

Sceny, ROI, kompletność i bajtowa zgodność starych scen potwierdzają się. Jedna wada w zakresie tematu:
**zła barwa skały góry przechodzi scenę `terrain_relief` na zielono** (rc 0, medium i high, razem z
dokładnym porównaniem). Widoczna góra to bryła `solid:gora`, a `color@gory` mierzy tylko ciemne ściany
pryzmu pod nią.

## Ustalenia

1. `rust-port/renderer/tests/gpu_web_compare/terrain_kinds.rs:285-303` (`color_box` dla wzgórz i gór),
   `:213` (`Defect::Color` zmienia tylko pryzmy i brzeg), `:446` (`terrainPrisms` obejmuje tylko pryzmy),
   `rust-port/renderer/tools/web_compare/entry.ts:829` (bryły pominięte).
   - Pomiar: mnożnik barw wierzchołków tylko dla `solid:gora` (chwilowa mutacja `src/gpu/terrain.rs`,
     cofnięta kopią pliku), bez `ROI_ONLY`.
   - `0.5,0.5,0.5` oraz `0.3,0.6,0.2` (zielona góra): `RESULT frame=PASS roi=PASS → PASS`, rc 0, medium i high.
     `color@gory` MAE 0.03 (medium) / 0.35 (high), czyli tyle co bez mutacji. `height@gory` PASS
     (SSIM 0.962 / 0.949 medium, 0.930 / 0.918 high).
   - Obejrzane: góra ciemna i zielona przy niezmienionych ROI.
   - Dla wzgórz ten sam mnożnik na obu bryłach łapie tylko przypadkiem `height@wzgorza` (leży na bryle).
     `color@wzgorza` MAE 0.00.
   - `map_mountains` przy tej mutacji jest czerwone (cała klatka i ROI obiektów), więc CI jako całość by to
     zauważyło. Kryteria 1 i 3 wymagają jednak, żeby ROI barwy danego terenu go sprawdzało.
   - Poprawka:
     - ROI barwy na ścianie bryły dla `gory` i `wzgorza` (np. `solid@<kind>`, obok obecnego `color@`),
       wymagany przez `missing_kinds` dla tych dwóch rodzajów.
     - Negatyw psujący samą bryłę (np. mnożnik `vertex_colors` partii `solid:gora*` / `solid:wzgorze*` po
       zbudowaniu `batches`, w kodzie testu), czerwony w medium i high.
     - Zalecane: dokładne porównanie brył w `checkTerrainKinds` (barwy wierzchołków i macierz instancji).
2. `.github/workflows/rust-renderer.yml:392`: nazwa kroku mówi „87 scenes”, po zmianie krok high ma 90 scen
   (baza 87, `check-web-compare-high.mjs`: 90/90). Poprawka: 90, także w komentarzu `:303`
   („today all 87 scenes”).
3. `terrain_kinds.rs:9-13` i `:306-307` oraz `tools/web_compare/README.md:2616-2617`: opis mówi, że
   `height@<kind>` leży na tylnej lewej krawędzi powierzchni, przy morzu. Dla `wzgorza` prostokąt leży na
   szczycie bryły.
   - Przy błędzie wysokości samego pryzmu (-0.04, +0.04, -0.1) `height@wzgorza` daje RMSE 0.00 i PASS.
     Czerwony jest tylko `color@wzgorza`.
   - Poprawka: opisać to zgodnie ze stanem faktycznym albo przesunąć ROI na krawędź pryzmu.

## Kryteria końca (pomiar własny)

| nr | kryterium | wynik |
|---|---|---|
| 1 | scena i ROI dla 8 rodzajów, `run.sh all` medium i high | Spełnione formalnie: rc 0 w obu jakościach, po 90 wyników, 16 ROI terenu w każdej, 0 FAIL, progi bez zmian. Zastrzeżenie: ustalenie 1. |
| 2 | rodzaj bez ROI daje czerwony wynik | Spełnione. Usunięcie polarnego z układu: oba testy `terrain_kinds::*` FAILED, `run.sh` rc 101. `drop:polarny` i `drop:gory`: błąd strony „kinds without a colour and a height ROI”. |
| 3 | negatywy barwy i wysokości, w tym polarnego | Częściowo. Barwa pryzmu, zamiana terenu i wysokość czerwone (lista niżej). Barwa bryły góry zielona (ustalenie 1). |
| 4 | różnice w rendererze | Nie znaleziono; `src/` bez zmian. |
| 5 | stare sceny bajtowo jak baza | Spełnione: 87 medium i 87 high, 0 różnic, 0 braków (klatki bazy z własnego worktree fde9d47a6). |

Negatywy sprawdzone (z `ROI_ONLY`; wszystkie z rc 1 i zieloną całą klatką):

- `color:polarny=gory`, `color:polarny=laka`, `swap:polarny=laka` (medium i high).
- `height:polarny=±0.04` (medium i high); w medium także -0.1 do -0.4, 0.15 i 0.3. Maska chmur wycina
  jasne piksele polarnego, ale ROI nadal jest czerwone.
- `swap:plytkie_morze=morze`, `height:plytkie_morze=-0.04`, `height:morze=0.04`,
  `color:morze=plytkie_morze` (medium i high).
- `color:gory=wzgorza`, `swap:gory=wzgorza` (high).
- Bez `ROI_ONLY`: `height:polarny=-0.01` i `color:morze=plytkie_morze` czerwone w dokładnym porównaniu.
- `height:pustynia=±0.02` w high przechodzi przez ROI, zgodnie z opisem Operatora.

## Zakres i zgodność z raportem Operatora

- Diff względem bazy to 7 plików, wszystkie z allowlisty; bez `src/`, `gra/` i zmian progów.
  Przeczytany w całości.
- `git diff --check` rc 0.
- Liczby z raportu Operatora (866 i 1017 testów, 90/90, identyczność starych klatek, negatywy) potwierdzone.
- Tabela Operatora nie obejmuje barwy brył wzgórz i gór (`scene.ts:1854-1870`, `TEREN_MATERIAL` z barwami
  wierzchołków). Operator zaznaczył w uwagach, że dokładne porównanie brył nie obejmuje, ale nie zmierzył
  skutku dla ROI barwy.
- Klatki web i rust trzech scen obejrzane, zgodne.

## Bramki

TESTY:
- renderer `cargo test --locked`: 866 passed, 0 failed, 2 ignored.
- renderer `cargo test --locked --features gpu -- --test-threads=1`: 1017 passed, 0 failed, 3 ignored, 0 SKIPPED.
- `cargo +1.100.1 clippy --all-targets -D warnings` (bez cech i gpu): czysto; `fmt --check`: rc 0.
- `cargo +1.88 check --all-targets` (bez cech i gpu): OK.
- `run.sh all` medium i high: rc 0.
- `actionlint rust-renderer.yml`: rc 0; `check-web-compare-high.mjs`: rc 0.
- `bramki-przed-push.mjs` (szybkie): zielone, w tym i18n-kod-en. NIE SPRAWDZONO: actionlint w bramce
  (sprawdzony osobno) i dwie bramki frontend-v2 (brak node_modules; temat nie dotyka frontendu).
  WYNIK bramki: NIEPEŁNY.
- Pominięte: src-tauri gpu3d i rust-port/client (`src/` bez zmian); CI.

ZMIANY/COMMIT: brak (Evaluator nie poprawia kodu). Zapisany tylko ten raport.
BLOKADY: brak.
RUNDY: 1/10.
NASTĘPNY KROK: Obrona (ustalenia 1-3), potem Final Control.
DEPLOY/PUSH: NIE WYKONANO.
