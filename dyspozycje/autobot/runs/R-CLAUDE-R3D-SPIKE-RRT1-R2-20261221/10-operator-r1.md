STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-SPIKE-RRT1-R2-20261221
GOAL: pomiar RR-T1 (wgpu pod/obok webview Tauri) z jednego przebiegu natywnego pod Xvfb z SPIKE_AUTOPILOT=1, porownanie z r1, aktualizacja recepty Windows.

## Pomiar PRZED (r1, 20261221-RRT1, baza przed poprawka)
create_surface -> MismatchingDisplayHandle po 2578 ms, klatki wgpu = 0, adapter NIE_ZMIERZONO, punkty 2-7 NIE_ZMIERZONO, raport JSON nie powstal, zrzut: webview (panel+pasek) widoczny, tlo czarne.

## Zmiany
Kod bez zmian. Dodane: dowody/ (log, raport JSON, zrzut, build log, stderr, kody wyjscia), kopia RECEPTA-WINDOWS-RRT1.md z sekcja "Aktualizacja R2", ten raport (kopia w scratchpadzie). Srodowisko (nie kod): `git sparse-checkout add src-tauri/icons` w worktree - bez tego build padal (proc macro: brak ../../src-tauri/icons/icon.png, tauri.conf.json:25). Pierwsza proba buildu (bez ikon) = EXIT=101, bez uruchomienia aplikacji.

## Pomiar PO (jedyny przebieg natywny)
- Build: `cargo build --release --locked` (CARGO_TARGET_DIR=.../spike-target, CARGO_INCREMENTAL=0) EXIT=0, 2m06s (cache z proby 1). Dysk przed: 19 GB wolne.
- Uruchomienie: Xvfb :78 1400x900, SPIKE_AUTOPILOT=1, SPIKE_OUT_DIR=dowody/wyniki, bez WM. Aplikacja zapisala raport po ~66,7 s (powod: przycisk Zakoncz w kreatorze) i dzialala dalej do `timeout 300` (APPEXIT=124, nie awaria; proces sam sie nie konczy).
- Powierzchnia wgpu: TAK. `surface okna glownego: 1280x800 format=Bgra8UnormSrgb present_mode=Fifo alpha_mode=Auto` (log, 642 ms; r1: blad). Poprawka make_instance (src/app/mod.rs:~146-165, instancja bez display handle na Linuksie) zadzialala.
- Adapter: Vulkan, llvmpipe (LLVM 20.1.2, 256 bits), device_type=Cpu, Mesa 25.2.8; samotest offscreen ok=true (trojkat 255,140,0; tlo 13,26,76). Ostrzezenie libEGL DRI3 w stderr (bez wplywu).
- Klatki: frames_presented=10477, skipped=0 (~157 kl./s na CPU, Xvfb bez vsync - NIE jest to pomiar plynnosci na GPU). Pierwsza klatka 734 ms.
- Punkty kreatora (raport JSON, `checks`):
  - (1) P1RenderPodWebview: FAIL z konstrukcji (odpowiedz = AUTOPILOT, nie TAK; eval_render nie przyznaje PASS bez czlowieka). Frames 10477 > 0.
  - (2) P2M1RegionWejscia: NIE_ZMIERZONO (input_shape_combine_region zastosowane na 2 prostokaty i przywrocone; brak obserwacji dziura/UI).
  - (3) P3M2OdwroconeWarstwy: NIE_ZMIERZONO (M2 nie zaimplementowane na Linuksie).
  - (4a) IPC web->Rust: PASS; paced n=1000 p50 0,512 p95 4,885 max 46,2 ms; burst (informacyjnie) p95 73,2 ms > 16,7 ms.
  - (4b) IPC Rust->web: PASS; p50 0,524 p95 5,121 max 37,8 ms (prog p95 <= 16,7 ms, zalozenie Z-S1).
  - (5) Pamiec 60 s: PASS; RSS procesu 218,7 -> 236,2 MiB (+17,6 MiB, prog 32 MiB); webview (2 proc.) 325,2 -> 338,0 MiB (+12,8 MiB, informacyjnie); alokator wgpu 524568 B przydzielone, bez wzrostu; VRAM NIE_ZMIERZONO.
  - (6) P6FokusKlawiatury: NIE_ZMIERZONO (brak kliku w natywne okno; autopilot pomija).
  - (7) P7Fullscreen: PASS (is_fullscreen true/false po set; Resized=0 w obu).
- Zrzut Xvfb (dowody/xvfb-t60.png; 7 zrzutow w t=10..180 s mialo identyczne MD5; w repo zostaly xvfb-t60.png i xvfb-t180.png): okno 1280x800 w calosci granatowe (63,89,149) z zoltym trojkatem (255,196,0); obszary panelu (900,0 380x800) i paska (10,10 320x36) maja odchylenie standardowe 0 = jednolite tlo. CZYLI: warstwa wgpu jest widoczna, a HTML webview (panel kreatora, pasek) NIE jest widoczny. W r1 (bez wgpu) te same obszary byly renderowane (odchylenie 0,127). Webview zyl (IPC PASS, UI rects odebrane, kreator przeszedl kroki), wiec to nie awaria webview, tylko kolejnosc/kompozycja warstw pod Xvfb: wgpu-owa powierzchnia na X11 przykrywa webview (albo webview nie jest kompozytowany nad nia). Kolor trojkata na zrzucie (255,196,0) rozni sie od samotestu offscreen (255,140,0) - NIE_ZMIERZONO przyczyna (hipoteza: inny kolor w shaderze okna / konwersja sRGB; nie badano).

## Porownanie r1 vs r2
| | r1 | r2 |
| create_surface | BLAD MismatchingDisplayHandle (2578 ms) | OK (642 ms) |
| klatki wgpu | 0 | 10477 (skipped 0) |
| adapter/backend | NIE_ZMIERZONO | Vulkan / llvmpipe (CPU) |
| webview widoczny na zrzucie | tak | NIE (jednolite tlo wgpu) |
| punkty 2-7 | NIE_ZMIERZONO | 4a, 4b, 5, 7 PASS; 2, 3, 6 NIE_ZMIERZONO; 1 FAIL (autopilot) |
| raport JSON | brak | jest (powod: przycisk Zakoncz) |

## Wniosek dla RR-T1 (Linux/X11 pod Xvfb, llvmpipe)
Osadzenie wgpu w oknie Tauri DZIALA technicznie (powierzchnia, 10477 klatek, IPC i pamiec w normie), ale NIE zostala wykazana architektura "3D pod przezroczystym webview": na zrzucie HTML nie jest widoczny nad wgpu. Moze to byc cecha X11/Xvfb bez kompozytora (RR-T1 dotyczyl glownie Windows/WebView2) - bez dowodu. Kolejne kroki (osobne tematy, nie robione tu): (a) czy webview musi miec jawnie przezroczyste tlo/kolejnosc dziecka GDK, (b) przebieg na Windows wg recepty, (c) wizualna ocena czlowieka.

BLOKADY: brak. Ograniczenia: zakaz >1 przebiegu natywnego zachowany (1 przebieg; jedyna dodatkowa proba to nieudany build bez ikon, bez uruchomienia). Brak WM/kompozytora pod Xvfb, wiec wniosek o warstwach dotyczy tej konfiguracji.
RUNDY: 1/5
NASTEPNY KROK: Evaluator; potem decyzja orkiestratora: temat na widocznosc webview nad wgpu na X11 oraz przebieg na Windows.
DEPLOY/PUSH: NIE WYKONANO
