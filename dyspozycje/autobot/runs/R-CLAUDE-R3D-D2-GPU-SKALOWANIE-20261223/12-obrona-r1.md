# OBRONA, runda 1: R-CLAUDE-R3D-D2-GPU-SKALOWANIE-20261223

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-GPU-SKALOWANIE-20261223
GOAL: Klatka mniejsza od okna oraz klatka na powierzchni Bgra8* trafia na ekran bez odczytu do RAM, rozciągnięta na GPU, z wyglądem jak w web.

## ODPOWIEDZI NA ZARZUTY

1. PRZYJMUJĘ. Dodany test `next_frame_replaces_the_shown_one` (`src-tauri/src/gpu3d/present.rs:707`). Na jednym `WindowFrame` pokazuje kolejno dwie różne klatki tego samego rozmiaru (druga to negatyw pierwszej) i sprawdza piksele obu. Obejmuje klatkę równą oknu (64x40, różnica 0) i mniejszą (32x20 na 64x40, najwyżej 2/255 od wzoru dwuliniowego), każdą na czterech formatach. Każda klatka jest rysowana dwa razy, więc drugi raz idzie z pamięci podręcznej.
   Po usunięciu linii 314 test jest czerwony, sprawdzony osobno dla obu przypadków:
   - równy rozmiar: `Bgra8Unorm (64, 40) second frame: max difference 255`;
   - klatka mniejsza (test zawężony na czas próby do 32x20): `Rgba8Unorm (32, 20) second frame: max difference 255`.

## ZMIANY/COMMIT

Commit `264e7117354b2657c30ca1d54bc759b8e5a4a9cc`, rodzic `62ca49d9c2`. Jeden plik z allowlisty: `src-tauri/src/gpu3d/present.rs`, +45 linii, tylko test. Kod produkcyjny bez zmian. Raporty 10, 11 i 12 nie są w commicie.

## TESTY

- `cargo test --features gpu3d --lib -- --nocapture`, bez filtra: PRZED (raporty Operatora i Evaluatora) 135 passed; PO 136 passed, 0 failed, 2 ignored, 0 wpisów SKIPPED, więc testy GPU się wykonały.
- Mutacja bez linii 314, filtr `gpu3d::`: 111 passed, 1 failed. Pada tylko nowy test, co potwierdza lukę z zarzutu.
- `cargo clippy --features gpu3d --all-targets`: kod 0. `cargo fmt --check`: 0. `git diff --check`: czysto.
- Mutacje cofnięte przez kopię pliku; `.target` usunięty.

## UWAGI

- Nowy test nie obejmuje powierzchni prawdziwego okna (`Presenter::present`): NIE_ZMIERZONO, zakaz uruchamiania aplikacji.
- Pozostałe uwagi z raportów Operatora i Evaluatora bez zmian.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
