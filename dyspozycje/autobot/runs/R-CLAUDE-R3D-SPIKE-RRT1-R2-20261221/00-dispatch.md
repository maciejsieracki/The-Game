# DISPATCH R-CLAUDE-R3D-SPIKE-RRT1-R2-20261221 (pomiar; ZGODA ECHO H2: 1 przebieg natywny pod Xvfb)
BAZA: spike po R3D-SPIKE-FIX (67f553ac2): instancja bez display handle na Linuksie, SPIKE_AUTOPILOT=1.
GOAL: zbuduj (--release --locked) i uruchom `rust-port/spike-gpu-embed` RAZ pod Xvfb z SPIKE_AUTOPILOT=1 (Vulkan llvmpipe — mesa-vulkan-drivers jest w kontenerze). Zmierz: czy powstała powierzchnia wgpu, liczba klatek, backend i adapter, punkty kreatora 2–7 (bez wizualnego „TAK” — to człowiek), raport JSON spike'a, zrzut Xvfb PNG (czy widać 3D pod/obok webview). Porównaj z przebiegiem r1 (runs/R-CLAUDE-R3D-SPIKE-RRT1-20261221). Zaktualizuj RECEPTA-WINDOWS-RRT1.md o autopilot, jeśli potrzeba (kopia w tym runie).
ALLOWLISTA: tylko dyspozycje/autobot/runs/R-CLAUDE-R3D-SPIKE-RRT1-R2-20261221/** (dowody ≤ 2 MB, logi git add -f). Kod BEZ zmian; błąd → FAIL/BLOCK z przyczyną plik:linia.
CARGO_TARGET_DIR=/tmp/claude-0/s/652261097068/spike-target (usuń po pomiarze). Dysk ciasny — sprawdź df przed buildem (≥ 6 GB).
ZAKAZY: więcej niż 1 uruchomienie natywne, zmiany kodu, push, PR, merge, deploy.
