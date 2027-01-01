STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-TERENY-KOMPLET-20261231
GOAL: Każdy rodzaj terenu ma w porcie ROI barwy i wysokości zgodne z webem.

# Obrona, runda 1

Baza rundy: 57fddb7004fb4c790b014d71ef012ab586a95ae9. Pin web: 07d2fbd72f758705f8e1d59cc4968027ffbafe75.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ. Barwa bryły góry i wzgórza nie była mierzona przez ROI barwy. Naprawione (ścieżki od rust-port/renderer):
   - `tests/gpu_web_compare/terrain_kinds.rs:398` (`solid_box`): ROI `solid@gory` i `solid@wzgorza` 24x16, którego każdy piksel (z marginesem 2 px) leży na przedniej ścianie bryły; liczony z geometrii bryły.
   - `terrain_kinds.rs:512`: `missing_kinds` wymaga `solid@` dla wzgorza i gory; test w `:541` usuwa sam `solid@` i oczekuje braku.
   - `terrain_kinds.rs:299` (`break_solids`, wywołanie `tests/gpu_web_compare.rs:3968`): negatyw `solid:<rodzaj>=<r>,<g>,<b>` mnoży `vertex_colors` partii tej bryły.
   - `tools/web_compare/entry.ts:830-888`: dokładne porównanie macierzy instancji, rogów trójkątów i ich barw (tolerancja 1e-5); `:862` wymaga `solid@` dla heksa, na którym web rysuje bryłę.
   - Dowód (medium i high, `ROI_ONLY`, cała klatka zielona, rc 1): dla gory i wzgorza z mnożnikami 0.5,0.5,0.5, 0.3,0.6,0.2 i 0.85,0.85,0.85 czerwone `solid@<rodzaj>` (dla wzgorza także `height@wzgorza`).
   - Dowód bez `ROI_ONLY`: 0.99,0.99,0.99 daje "13,8 solid colors: web 1296 values, Rust 1296, first difference at 0: 0.4784 / 0.4736" i "10,8 solid colors: web 972 values ... 0.1216 / 0.1204".
   - Bez mutacji: `solid@wzgorza` MAE 0.00 / SSIM 1.0000 (medium), 0.99 / 0.9661 (high); `solid@gory` 0.00 / 1.0000, 0.76 / 0.9884. Próg bez zmian. Klatkę z prostokątami ROI obejrzano: oba leżą na bryłach.
2. PRZYJMUJĘ. `.github/workflows/rust-renderer.yml:303` i `:392` mówią teraz 90 scen. `node tools/check-web-compare-high.mjs`: "90 scenes in SCENES, 90 in the high step, 0 excepted", rc 0.
3. PRZYJMUJĘ. Wybrany wariant: opis stanu faktycznego. Krawędź pryzmu na wzgórzu zasłania bryła, więc przeniesienie `height@wzgorza` na nią nie jest proste.
   - Poprawione: `terrain_kinds.rs:14-20` (opis modułu), komentarz nad `height_box` (`:365-368`), `tools/web_compare/README.md:2622-2630`.
   - Potwierdzenie pomiarem (chwilowa mutacja: `height:` rusza tylko pryzm i brzeg, bryły nie; cofnięta kopią pliku, `cmp` zgodny). `height:wzgorza=-0.04`, `+0.04`, `-0.1` w medium i high: czerwony tylko `color@wzgorza`. `height:gory=±0.04`: czerwone `color@gory` i `height@gory`.

## Zmiany

ZMIANY/COMMIT: ce9ab004e206a6349134649fd6ace15bf45e489a (gałąź claude-wip/d1-tereny), 6 plików z allowlisty:
`.github/workflows/rust-renderer.yml`, `tests/gpu_web_compare.rs`, `tests/gpu_web_compare/terrain_kinds.rs`,
`tools/web_compare/{README.md,entry.ts,run.sh}`. `src/`, `gra/` i progi bez zmian.

## Testy

TESTY:
- renderer `cargo test --locked`: 866 passed, 0 failed, 2 ignored.
- renderer `cargo test --locked --features gpu -- --test-threads=1`: 1017 passed, 0 failed, 3 ignored, 0 SKIPPED.
- `cargo +1.100.1 clippy --all-targets -D warnings` (bez cech i gpu): czysto; `cargo fmt --check`: rc 0.
- `cargo +1.88 check --all-targets` (bez cech i gpu): rc 0.
- `run.sh all` medium i high (osobne CARGO_TARGET_DIR): rc 0, po 90 wyników, 0 FAIL, po 18 ROI terenu. Najwyższe MAE: medium 0.22 (`height@plytkie_morze`), high 1.78 (`height@polarny`). Najniższe SSIM: medium 0.9811, high 0.9661 (`solid@wzgorza`).
- 87 dawnych scen medium i 87 high: `rust.png` identyczne bajtowo z klatkami bazy fde9d47a6 (klatki bazy z katalogu Operatora).
- Negatywy `terrain_relief` medium i high, wszystkie rc 1: `solid:` (wyżej), `color:gory=wzgorza`, `color:wzgorza=laka`, `swap:gory=wzgorza`, `swap:wzgorza=gory` (czerwone także `solid@`), `height:gory` i `height:wzgorza` ±0.02 i ±0.04 (czerwone `height@`), `drop:gory`, `drop:wzgorza`.
- `actionlint rust-renderer.yml`: rc 0; `git diff --check`: rc 0.
- `bramki-przed-push.mjs` (szybkie, po commicie końcowym): czerwonych brak, w tym i18n-kod-en zielone. NIE SPRAWDZONO dwóch bramek frontend-v2 (brak node_modules; temat nie dotyka frontendu), więc WYNIK: NIEPELNY. `actionlint` w bramce zielony w przebiegu przed poprawką komentarza (z shellcheck w PATH).
- Po pełnych bramkach zmienił się tylko komentarz nad `height_box` (commit poprawiony przez amend). Po nim powtórzone: fmt, clippy gpu, dwa testy `terrain_kinds`, szybkie bramki.
- Pominięte: src-tauri gpu3d i rust-port/client (`src/` bez zmian); quality low; CI.

## Uwagi

- `solid@` mierzy prostokąt 24x16 jednej bryły. Błąd barwy tylko części palety poza tym prostokątem ROI nie zobaczy; złapie go dokładne porównanie wszystkich rogów w `entry.ts`, o ile nie jest włączone `ROI_ONLY`.
- Mnożniki między 0.85 a 0.99 nie były mierzone samym ROI.
- `height@wzgorza` sprawdza wysokość bryły, nie pryzmu pod nią (opisane; pryzm pilnują `color@wzgorza` i dokładne porównanie).
- CI ma inną Mesę; zapas ROI mierzony tylko lokalnie.

BLOKADY: brak.
RUNDY: 1/10.
NASTĘPNY KROK: Final Control.
DEPLOY/PUSH: NIE WYKONANO.
