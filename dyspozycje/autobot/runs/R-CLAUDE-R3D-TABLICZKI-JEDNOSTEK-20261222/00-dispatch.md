# DISPATCH R-CLAUDE-R3D-TABLICZKI-JEDNOSTEK-20261222 (3D: OPUS low wszystkie etapy)
KONTEKST: web_compare scena units (WEB-COMPARE-SCENY 8f8be6819; ROI r1 35411fd5e): w Rust 3 z 4 tabliczek jednostek to ciemne tło bez pasków ruchu/HP; web (pin 07d2fbd72, unitStatPlate.ts:94) pokazuje niebieski/żółty pasek RÓWNIEŻ w jakości medium BEZ antyaliasingu — więc to nie tylko brak MSAA, a różnica geometrii/tekstury/rozmiaru tabliczki. ROI SSIM 0.8588 i 0.7280 (próg 0.9).
GOAL: NAJPIERW przeczytaj web unitStatPlate.ts (cały), sposób rysowania (canvas tekstura sprite'a? wymiary px, skalowanie, filtrowanie), potem Rust src/gpu/plates.rs i ścieżkę rysowania. Doprowadź do parytetu tak, by paski były widoczne jak w webie przy medium. Nie luzuj progów.
DOWÓD: web_compare sceny units: pełna klatka PASS i (jeśli masz kod ROI z ref rust-port-wip/claude-r3d-roi-r1 — możesz go tylko URUCHOMIĆ lokalnie przez git show/worktree tymczasowy, nie commituj go) ROI jednostek w progu; zrzuty przed/po w runs/<ID>/. Pozostałe sceny nadal PASS.
ALLOWLISTA: rust-port/renderer/src/** (tabliczki/sprite'y), rust-port/renderer/tests/**, runs/<ID>/.
BRAMKI: renderer z gpu i bez, clippy -D warnings, fmt, diff --check, run.sh 6 scen rc=0. CARGO_TARGET_DIR prywatny, usuwany. Natywnie nie uruchamiać.

## RUNDA 2 — decyzja orkiestratora po r1 (DECISION_REQUIRED, techniczna): wariant C
BAZA: claude-wip/r3d-tabl @ 243c318d1 (ref rust-port-wip/claude-r3d-tabl-r1): kamera WebInitialCamera, tabliczki bez zmian (parytet geometrii potwierdzony), 6 scen PASS, ROI units 2/4 FAIL przez rasteryzację SwiftShader przy paskach < 1 px.
GOAL r2: przybliż kamerę w scenie units (i cities, jeśli dotyczy) po OBU stronach (web i Rust, ta sama kamera), tak by paski miały > 1 px; ROI liczone lokalnie z kodu 35411fd5e (jak w r1, nie commituj ROI) — wszystkie ROI units i cities w progu, 6 scen rc=0. Progi bez zmian, bez emulacji 1/16 px.
ALLOWLISTA r2 (rozszerzona): + rust-port/renderer/tools/web_compare/** (tylko kamera/fikstura sceny units/cities).
UWAGA: równolegle R-CLAUDE-R3D-ANTYALIASING r2 zmienia tools/web_compare i gpu_web_compare.rs — trzymaj zmiany minimalne i lokalne.
