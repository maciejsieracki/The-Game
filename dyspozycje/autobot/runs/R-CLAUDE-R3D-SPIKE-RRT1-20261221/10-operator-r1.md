STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-SPIKE-RRT1-20261221
GOAL: wynik spike'a RR-T1 (osadzenie wgpu pod/obok webview Tauri) z jednego przebiegu natywnego pod Xvfb + recepta Windows.

## Pomiar PRZED
- Baza: 120478f63 (dispatch), kod spike'a bez zmian. Narzedzia w kontenerze: Rust 1.97, webkit2gtk-4.1 2.52.6, gtk+-3.0 3.24.41, Xvfb, import (ImageMagick). Brak: xdotool/xwd (brak wstrzykiwania wejscia).
- Vulkan: `vulkaninfo` bez DISPLAY nie dziala (XDG_RUNTIME_DIR); pod Xvfb: llvmpipe (LLVM 20.1.2), CPU, Vulkan 1.4.318 (lvp_icd.json obecny; apt nie byl potrzebny).

## Zmiany
Brak zmian kodu. Dodane tylko: dowody w `dowody/`, `RECEPTA-WINDOWS-RRT1.md`, ten raport.

## Pomiar PO (jedyny przebieg natywny)
- `cargo build --release --locked` (CARGO_TARGET_DIR=.../spike-target): EXIT=0, 11m10s (dowody/build-release.log).
- Uruchomienie pod Xvfb :77 1400x900, bez WM, ok. 71 s, potem SIGTERM (APPEXIT=143; dowody/kody-wyjscia.txt).
- Okno Tauri i webview (WebKitGTK) wystartowaly: panel kreatora i pasek HTML widoczne na zrzucie (dowody/xvfb-t70.png, t20 identyczny), UI rects odebrane (n=2, dpr=1), zdarzenie natywne GTK FocusIn zaobserwowane.
- **Punkt (1) FAIL:** `RENDER START BLAD: create_surface(okno Tauri): The display handle used to create this Instance does not match the one used to create a surface on it` po 2578 ms (dowody/log-spike-linux-xvfb.txt). Klatki wgpu = 0, tlo okna czarne, brak trojkata na zrzucie. Przyczyna z kodu: `src/gpu.rs:90-91` `headless_instance()` = `InstanceDescriptor::new_without_display_handle_from_env()`, a `src/app/mod.rs:165` uzywa `create_surface(okno)` na tym samym Instance; wgpu 30 na X11/Wayland wymaga instancji z uchwytem wyswietlacza. Wniosek: blad spike'a na Linuksie, NIE wynik o (nie)mozliwosci osadzenia. Osadzenie wgpu nie zostalo wykazane ani obalone na Linuksie.
- Adapter wgpu nie zostal zalogowany (blad przed Gpu::new), wiec backend (Vulkan lvp vs GL) NIE_ZMIERZONO.
- Punkty (2)-(7): NIE_ZMIERZONO. Kreator czeka na klikniecia w kroku 1 (bez timeoutu), a w kontenerze nie ma narzedzia do wstrzykiwania wejscia; IPC, pamiec i pelny ekran to kroki po wizardzie. Raport JSON nie powstal (SIGTERM; zapis dziala przy zamknieciu okna, ktorego nie dalo sie wykonac bez xdotool).
- Zakazy zachowane: jedno uruchomienie natywne, bez push/PR/merge, bez zmian kodu.

## Sugerowana naprawa (osobny temat)
Utworzyc Instance dla okna z uchwytem wyswietlacza (wgpu 30: wariant InstanceDescriptor z display handle z okna Tauri) w `app/mod.rs` przed `create_surface`; samotest offscreen moze zostac headless. Po naprawie drugi przebieg natywny (nowa zgoda) z dodaniem xdotool lub trybem auto-odpowiedzi.

BLOKADY: brak infrastruktury; wynik FAIL wynika z kodu spike'a. Brak narzedzia do wejscia (xdotool) ogranicza kroki (2)-(7).
RUNDY: 1/5
NASTEPNY KROK: decyzja orkiestratora: temat naprawczy spike'a (uchwyt wyswietlacza) i ponowny przebieg; recepta Windows gotowa (RECEPTA-WINDOWS-RRT1.md).
DEPLOY/PUSH: NIE WYKONANO
