# Recepta Windows: spike RR-T1 (wgpu pod przezroczystym webview Tauri)

Temat: R-CLAUDE-R3D-SPIKE-RRT1-20261221. Kod spike'a: `rust-port/spike-gpu-embed/` (bez zmian).
Uwaga z pomiaru na Linuksie: `create_surface` zawiodlo bledem `MismatchingDisplayHandle` (wgpu-core-30.0.1 `instance.rs:205-216`); Instance w spike'u jest tworzona z uchwytem (`app/mod.rs:161-163`), a przyczyna to tao-0.35.3 `event_loop.rs:131-134` (kazde `display_handle()` robi `XOpenDisplay(NULL)` i daje inny `Display*`) - patrz 10-operator-r1.md. Przypuszczenie (NIE_ZMIERZONO, brak przebiegu na Windows): na Windows porownanie uchwytow wyswietlacza moze nie zachodzic tak jak na X11, wiec ten blad moze sie nie powtorzyc.

Aktualizacja R2 (R-CLAUDE-R3D-SPIKE-RRT1-R2-20261221): na Linuksie instancja wgpu jest teraz bez display handle (`make_instance`, `src/app/mod.rs:~146`), a powierzchnia powstaje (Vulkan llvmpipe, 10477 klatek w ~66 s). Na Windows `make_instance` nadal tworzy instancje Z uchwytem okna (ten sam kod co przed poprawka) - to jest sciezka do zmierzenia.
Tryb bez klikania: `$env:SPIKE_AUTOPILOT="1"` - kreator przechodzi kroki 1-7 sam; odpowiedzi wizualne zapisuje jako `AUTOPILOT` (nigdy `TAK`), wiec punkt (1) w raporcie wyjdzie FAIL z konstrukcji; ocenia go czlowiek ze zrzutu ekranu. Raport JSON zapisuje sie po kroku 7 (przycisk Zakoncz); proces nie konczy sie sam - zamknij okno. Katalog wynikow: `$env:SPIKE_OUT_DIR`.
Uwaga build: `tauri.conf.json` odwoluje sie do `../../src-tauri/icons/icon.png` - przy sparse-checkout dodaj `src-tauri/icons`.

## 1. Wymagania
- Windows 10/11, WebView2 Runtime (zwykle wbudowany).
- Visual Studio Build Tools, skladnik "Desktop development with C++".
- Rust >= 1.87: `rustup update stable`, potem `cargo --version`.
- Git.

## 2. Pobranie kodu (PowerShell)
```powershell
git fetch origin
git checkout <GALAZ_LUB_COMMIT_PODANY_PRZEZ_ORKIESTRATORA>
cd rust-port\spike-gpu-embed
```

## 3. Build i uruchomienie
```powershell
cargo run --release --locked
```
Pierwsza kompilacja: na Linuksie 11 min 10 s (cargo build --release); na Windows nie zmierzono.
Jesli kompilacja padnie: skopiuj pelny wynik cargo od pierwszego `error` (to tez wynik).

## 4. Co robic w oknie (kreator w panelu po prawej, ok. 2-3 min)
1. Krok 1: TAK / NIE / MIGA (czy widac granatowe tlo z pomaranczowym trojkatem, nad nim panel i pasek).
2. Klik w pomaranczowy trojkat; klawisz K dwa razy (jesli kreator poprosi); klik w zielony "PRZYCISK UI".
3. Nic nie klikaj podczas pomiarow IPC, pelnego ekranu i pamieci (razem > 66 s renderowania).
4. Gdy panel pokaze "Gotowe", zamknij okno.

## 5. Warianty (osobne uruchomienia)
```powershell
$env:SPIKE_FORCE_M2="1"; cargo run --release --locked   # wymusza tez mechanizm M2
$env:WGPU_BACKEND="vulkan"; cargo run --release --locked  # lub dx12, gl
```

## 6. Co sfotografowac i przeslac
- Zrzut ekranu okna w kroku 1 (musi byc widac, czy trojkat jest pod panelem).
- Pliki z `rust-port\spike-gpu-embed\wyniki\`: `raport-windows-*.json` i `log-windows-*.txt`.
- Jesli okno sie nie otworzy: sam `log-*.txt` i tekst z konsoli.
