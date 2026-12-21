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
- **Punkt (1) FAIL:** `RENDER START BLAD: create_surface(okno Tauri): The display handle used to create this Instance does not match the one used to create a surface on it` po 2578 ms (dowody/log-spike-linux-xvfb.txt). Klatki wgpu = 0, tlo okna czarne, brak trojkata na zrzucie. Przyczyna (skorygowana w rundzie 2): to jest `MismatchingDisplayHandle` (wgpu-core-30.0.1 `instance.rs:205-216`): uchwyt wyswietlacza instancji != uchwyt przekazany w `create_surface`. Instance w aplikacji JEST tworzona Z uchwytem: `src/app/mod.rs:161-163` `new_with_display_handle_from_env(Box::new(ww.clone()))`; `headless_instance()` (`src/gpu.rs:90`) jest uzywane tylko w `src/gpu.rs:400` (samotest offscreen). Prawdziwa przyczyna: tao-0.35.3 `platform_impl/linux/event_loop.rs:131-134` przy KAZDYM `display_handle()` wykonuje `XOpenDisplay(NULL)`, wiec kazde wywolanie zwraca inny wskaznik `Display*` i porownanie uchwytow w wgpu-core zawsze zawodzi. (Pierwotna diagnoza rundy 1 - ze `app/mod.rs:165` uzywa `headless_instance()` bez uchwytu - byla BLEDNA.) Wniosek: blad spike'a/stosu okno+wgpu na Linuksie (tao/X11), NIE wynik o (nie)mozliwosci osadzenia. Osadzenie wgpu nie zostalo wykazane ani obalone na Linuksie.
- Adapter wgpu nie zostal zalogowany (blad przed Gpu::new), wiec backend (Vulkan lvp vs GL) NIE_ZMIERZONO.
- Punkty (2)-(7): NIE_ZMIERZONO. Kreator czeka na klikniecia w kroku 1 (bez timeoutu), a w kontenerze nie ma narzedzia do wstrzykiwania wejscia; IPC, pamiec i pelny ekran to kroki po wizardzie. Raport JSON nie powstal (SIGTERM; zapis dziala przy zamknieciu okna, ktorego nie dalo sie wykonac bez xdotool).
- Zakazy zachowane: jedno uruchomienie natywne, bez push/PR/merge, bez zmian kodu.

## Kierunek naprawy (HIPOTEZA do potwierdzenia w osobnym temacie)
Utworzenie Instance z uchwytem juz jest w kodzie (`app/mod.rs:161-163`) i problemu nie naprawi. Kandydaci, niezweryfikowani: (a) Instance BEZ display handle + `create_surface` z uchwytu okna (przy `Instance` bez uchwytu wgpu-core nie porownuje), (b) uchwyt wyswietlacza zapamietany RAZ i podawany stabilnie do instancji i do `create_surface`, (c) `create_surface_unsafe` z surowymi uchwytami. Wybor i weryfikacja - osobny temat + nowa zgoda na przebieg natywny (z xdotool lub auto-odpowiedzia).

BLOKADY: brak infrastruktury; wynik FAIL wynika z kodu spike'a. Brak narzedzia do wejscia (xdotool) ogranicza kroki (2)-(7).
RUNDY: 1/5 (korekta diagnozy w rundzie 2/5 - Obrona)
NASTEPNY KROK: decyzja orkiestratora: temat naprawczy spike'a (niestabilny Display* z tao, hipoteza w sekcji Kierunek naprawy) i ponowny przebieg; recepta Windows gotowa (RECEPTA-WINDOWS-RRT1.md).
DEPLOY/PUSH: NIE WYKONANO
