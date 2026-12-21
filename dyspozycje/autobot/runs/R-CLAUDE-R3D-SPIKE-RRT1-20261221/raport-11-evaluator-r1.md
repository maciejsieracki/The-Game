STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-SPIKE-RRT1-20261221
GOAL: wynik spike'a RR-T1 z jednego przebiegu natywnego pod Xvfb + recepta Windows.
ZMIANY/COMMIT: 5513da9a8 (potomek 120478f). Diff = 8 plikow, wszystkie w runs/<ID>/ (allowlista OK); rust-port/ i gra/ bez zmian; PNG 38 KB.
TESTY: zmierzone samodzielnie: zakres diffu; dowody (log, stderr, kody wyjscia, vulkaninfo llvmpipe, PNG - panel kreatora i pasek HTML na czarnym tle, t20==t70 bajt w bajt); kod spike'a i zrodla zaleznosci (wgpu-core 30.0.1, tao 0.35.3, tauri 2.11.5) w ~/.cargo/registry. Nie powtarzano przebiegu natywnego (zakaz).
USTALENIA:
1. BLEDNA DIAGNOZA PRZYCZYNY. Raport i recepta twierdza, ze create_surface pada, bo okno uzywa headless_instance() z gpu.rs:90 (bez uchwytu wyswietlacza) w app/mod.rs:165. To nieprawda: gpu.rs:90 headless_instance() jest uzyte tylko w gpu.rs:400 (samotest offscreen). app/mod.rs:161-163 tworzy Instance przez InstanceDescriptor::new_with_display_handle_from_env(Box::new(ww.clone())), czyli Z uchwytem. Blad to MismatchingDisplayHandle (wgpu-core instance.rs:205-216): instancja ma uchwyt A, create_surface(ww) dostarcza uchwyt B, a != b. Prawdziwa przyczyna: tao 0.35.3 platform_impl/linux/event_loop.rs:131-134 raw_display_handle_rwh_06 przy kazdym wywolaniu robi XOpenDisplay(NULL), wiec kazde display_handle() zwraca inny wskaznik Display* (Xlib). Sugerowana naprawa ("utworzyc Instance z uchwytem") juz jest w kodzie i niczego nie naprawi. Prawdopodobna poprawna naprawa (do potwierdzenia pomiarem w osobnym temacie): instancja bez uchwytu w instancji (None) + create_surface z uchwytu okna, albo wlasna struktura zwracajaca stabilny uchwyt zapamietany raz, albo create_surface_unsafe.
2. Wniosek "blad spike'a, NIE wynik o mozliwosci osadzenia" jest sluszny co do kategorii (FAIL z przyczyna, osadzenia nie wykazano ani nie obalono), ale uzasadnienie mylace; jednozdaniowa recepta/raport wprowadzaja w blad orkiestratora (zlecenie naprawy w zlym miejscu).
3. RECEPTA-WINDOWS-RRT1.md, akapit "Uwaga z pomiaru": zdanie "spike go nie przekazuje" jest falszywe; poprawic. Na Windows tez nie mozna zakladac braku problemu bez pomiaru - tao/wry na Win32 daje stabilny uchwyt, ale to NIE_ZMIERZONO (raport to zaznacza - OK).
4. Reszta zgodna z pomiarem: build EXIT=0 (11m10s, log build.log w scratchpadzie, w repo tylko wpis w kody-wyjscia.txt), llvmpipe Vulkan 1.4.318, jedno uruchomienie, SIGTERM=143, klatki wgpu 0, punkty 2-7 NIE_ZMIERZONO uczciwie opisane. Zaleznosc od xdotool dla kreatora - poprawnie zaznaczona.
5. Drobiazg: log-spike-linux-xvfb.txt wskazuje sciezke logu w scratchpadzie (nie w repo) - kosmetyka. Brak surowego logu build.log w runs/<ID>/dowody (tylko kod wyjscia) - dispatch wymagal "log"; log uruchomienia jest, log buildu opcjonalny.
BLOKADY: brak
RUNDY: 1/5
NASTEPNY KROK: Obrona poprawia 10-operator-r1.md i RECEPTA-WINDOWS-RRT1.md (tylko dokumenty w runs/<ID>/; zero zmian kodu, zero nowego przebiegu natywnego) - poprawna przyczyna (tao XOpenDisplay przy kazdym display_handle()) z odniesieniami plik:linia, usuniecie falszywej sugestii naprawy i zdania w recepcie.
DEPLOY/PUSH: NIE WYKONANO
