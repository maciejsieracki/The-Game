# DISPATCH R-CLAUDE-R3D-OFFSCREEN-B-20261222 (3D: OPUS low wszystkie etapy)
GOAL: porównanie zrzutu offscreen renderera (rust-port/renderer, llvmpipe) z zrzutem webu (pin 07d2fbd72, gra/src renderer three.js uruchomiony w Chromium headless z worktree pinu poza repo, przez `git show`/`git archive` do /tmp — NIE modyfikować gra/) dla tej samej deterministycznej sceny (mała mapa seed stały, kamera domyślna). Narzędzie w repo: skrypt porównujący (metryka np. średni błąd/SSIM, maska), raport różnic + próg. Próg ustalić z pomiaru, zapisać w raporcie; jeżeli różnice duże — wypisać przyczyny (lista), nie naprawiać w tym temacie.
ALLOWLISTA: rust-port/renderer/tests/**, rust-port/renderer/tools/** (nowe), rust-port/renderer/src/** tylko eksport sceny do porównania, runs/<ID>/.
ZROBIONE: OFFSCREEN-A, teren, mapa sesji, rzeki/mgła, cienie, dachy (821202815), bitwa A–E.
CARGO_TARGET_DIR prywatny, usuwany po bramce; /tmp pinu usuwać po pracy. Nowy kod po angielsku.
BRAMKI: renderer z gpu i bez, clippy, fmt, diff --check, uruchomienie narzędzia porównania (liczby w raporcie).
