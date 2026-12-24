# EVALUATOR, runda 1: R-CLAUDE-R3D-D2-GPU-SKALOWANIE-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-GPU-SKALOWANIE-20261223
GOAL: Klatka mniejsza od okna oraz klatka na powierzchni Bgra8* trafia na ekran bez odczytu do RAM, rozciągnięta na GPU, z wyglądem jak w web.

Kod działa i spełnia kryteria. Jedna luka w testach do naprawy przed Final Control: nowa pamięć podręczna bind group nie jest chroniona żadnym testem, a jej zepsucie zamraża obraz w oknie (ustalenie 1).

## ZMIANY/COMMIT

Oceniany: `62ca49d9c29b231bddee3490d02721cc1789494d`. Kodu nie zmieniałem, niczego nie commitowałem. Diff od bazy `1d80974c80`: `00-dispatch.md`, `battle.rs`, `present.rs`, `runtime.rs`, czyli tylko allowlista. Przeczytany w całości. `rust-port/renderer`, `scene.rs`, `camera.rs`, `mod.rs`, frontend, engine i `gra/` bez zmian.

## USTALENIA

1. `src-tauri/src/gpu3d/present.rs:314` (`self.bind_group = None` w `WindowFrame::set_texture`): po usunięciu tej linii wszystkie 6 testów `gpu3d::present` i `window_frames` nadal przechodzi. Bez niej okno pokazuje w kółko pierwszą klatkę na każdej powierzchni Bgra8* i przy każdej klatce mniejszej od okna. Obecny kod jest poprawny, ale tę pamięć podręczną wprowadza ten commit.
   Oczekiwana poprawka: test, który na jednym `WindowFrame` pokazuje kolejno dwie różne klatki tego samego rozmiaru (co najmniej Bgra8 przy równym rozmiarze i klatka mniejsza od okna) i sprawdza piksele drugiej. Test ma czerwienieć po usunięciu linii 314.

## KRYTERIA (pomiar własny, świeży worktree)

| Nr | Wynik | Dowód |
|---|---|---|
| 1 | PRAWDA | Własny licznik w `rust-port/renderer/src/gpu/offscreen.rs:272`, jedynym `map_async` renderera. Test pętli: 41 odczytów, dokładnie tyle, ile robi sam test (20 klatek x zrzut ekranu + `last_image`, plus 1 dla jednolitego tła). `World::render` i `draw` nie dodają żadnego, dla mapy i bitwy |
| 2 | PRAWDA | Ten sam test dla czterech formatów, także przy równym rozmiarze; `equal_size_keeps_the_bytes_on_every_surface_format`: różnica 0 |
| 3 | PRAWDA | Web `07d2fbd72`: brak `image-rendering` i `imageRendering` w `gra`; style canvas w `main.ts:2114-2121`, `battleScene.ts:2860-2867`, `manualBattle.ts:552-553`; `scene.ts:1625, 1630, 3113, 3243`. Test pikseli 0,5, 2/3 i 32x20 do 53x31, najwyżej 2/255. Zmiana wyglądu Nearest na dwuliniowy opisana w raporcie Operatora. Próbę w Chromium sprawdziłem ze skryptu i logu, nie powtarzałem |
| 4 | PRAWDA | `GpuCopy` przy równym rozmiarze i Rgba8, bajty identyczne |
| 5 | PRAWDA | Dwa miejsca z raportu Operatora potwierdzone w kodzie: `WindowFrame::upload` (tło przed sesją) i `last_image` (`runtime.rs:580`, wołane w `:1034` po zakończeniu autopilota). `last_image` sprawdzone testem; autopilot w oknie NIE_ZMIERZONO |
| 6 | PRAWDA | 24 kroki: tekstury 3, bufory 1771 lub 1777, bind group 25, bez wzrostu |
| 7 | PRAWDA | Niżej |
| 8 | PRAWDA | Moje mutacje: odczyt mapy przez RAM czerwieni test pętli, Nearest czerwieni test rozciągania (różnica 96). Cztery pozostałe mutacje Operatora potwierdzone w jego logu. Wyjątek: ustalenie 1 |

## POMIAR WŁASNY

llvmpipe (Mesa 25.2.8, LLVM 20.1.2, `device_type=Cpu`), release, okno 1920x1080. To nie jest karta gracza. Mediana samego oddania klatki, ms. „Przez RAM” to kod tego commita z odczytem i wysyłką oraz filtrem Nearest, czyli przybliżenie starej drogi, a nie dokładnie stary kod.

| Powierzchnia, bufor | Przez RAM | PO |
|---|---|---|
| Rgba8UnormSrgb 960x540 | 7,09 | 7,23 |
| Bgra8UnormSrgb 960x540 | 7,71 | 7,50 |
| Bgra8Unorm 960x540 | 5,14 | 3,94 |
| Bgra8UnormSrgb 1920x1080 | 14,74 | 9,18 |

Kierunek zgodny z raportem Operatora: zysk przy Bgra8 w równym rozmiarze i przy Bgra8Unorm, brak zysku przy rozciąganiu na `*Srgb`. Liczby bezwzględne są u mnie wyższe. Całe klatki bitwy wahają się od 494 do 913 ms, więc niczego nie dowodzą. Przyczyny wolniejszego `*Srgb` (filtr według Operatora) mój pomiar nie rozstrzyga: moja wersja „przez RAM” też używa nowego dekodowania sRGB w shaderze.

## TESTY

- `cargo test --features gpu3d --lib -- --nocapture`: 135 passed, 0 failed, 2 ignored, 0 wpisów SKIPPED.
- `cargo clippy --features gpu3d --all-targets`: kod 0, bez ostrzeżeń. `cargo fmt --check`: 0. `git diff --check` od bazy: czysto.
- Próbne scalenie: `d2-klik-lewy` i `d2-klawisze-skoku` mają konflikt w `battle.rs` i `runtime.rs`, `55e340ae76` (dawne `d2-kamera-bitwy`) tylko w `battle.rs`. Zgodne z raportem Operatora.

## UWAGI (bez wymaganej poprawki)

- `window_frames_reach_the_screen_without_leaving_the_gpu` trwa około 2 minut na llvmpipe i wyznacza czas całego zestawu (136 s).
- Uwagi 1 i 6 Operatora (stare testy wycieku czytają wyłączony licznik; nieaktualny komentarz w `e2e_tests.rs`) dotyczą rzeczy spoza tego tematu. Nie sprawdzałem ich osobno.
- Pobranie i pokazanie tekstury prawdziwej powierzchni okna: NIE_ZMIERZONO (zakaz uruchamiania aplikacji).

Worktree oceny i katalog `.target` usunięte.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Obrona (ustalenie 1), potem Final Control
DEPLOY/PUSH: NIE WYKONANO
